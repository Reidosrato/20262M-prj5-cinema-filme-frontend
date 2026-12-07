// Lógica do carrinho/pagamento, executada só no servidor. É chamada pela rota
// POST /ingresso-api (src/app/ingresso-api/route.ts) em vez de Server Actions,
// porque atrás do proxy do servidor (/cinema) o Next recusava as actions
// ("Invalid Server Actions request") por causa da checagem de origem.
import "server-only";

import {
  PEDIDO_STATUS,
  createPedido,
  updatePedidoStatus,
  type PedidoItemInput,
} from "@/lib/alimentacao-api";
import {
  RESERVA_STATUS,
  cancelarReserva,
  confirmarReserva,
  getAssentosDaSala,
  getAssentosOcupados,
  getPrecosVigentes,
  getReservaById,
  reservarAssentos,
} from "@/lib/ingresso-api";

type Failure = { ok: false; message: string };

const MAX_ASSENTOS = 10;

function positiveInt(value: unknown, label: string) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1) {
    throw new Error(`${label} inválido.`);
  }
  return value;
}

function failure(error: unknown, fallback: string): Failure {
  console.error(`[ingresso] ${fallback}`, error);
  return {
    ok: false,
    message: error instanceof Error && error.message ? error.message : fallback,
  };
}

export async function reservarIngressosAction(input: {
  sessaoId: number;
  salaId: number;
  assentos: Array<{ assentoId: number; precoId: number }>;
}): Promise<
  | {
      ok: true;
      reservaId: number;
      bloqueadoAte: string;
      vinculos: Array<{ assentoReservaId: number; assentoId: number }>;
    }
  | Failure
> {
  try {
    const sessaoId = positiveInt(input.sessaoId, "Sessão");
    const salaId = positiveInt(input.salaId, "Sala");
    if (!Array.isArray(input.assentos) || input.assentos.length === 0) {
      throw new Error("Selecione pelo menos um assento.");
    }
    if (input.assentos.length > MAX_ASSENTOS) {
      throw new Error(`É possível reservar no máximo ${MAX_ASSENTOS} assentos por pedido.`);
    }
    const assentos = input.assentos.map((item) => ({
      assentoId: positiveInt(item.assentoId, "Assento"),
      precoId: positiveInt(item.precoId, "Tipo de ingresso"),
    }));
    if (new Set(assentos.map((item) => item.assentoId)).size !== assentos.length) {
      throw new Error("Há assentos repetidos no carrinho.");
    }

    const [assentosDaSala, ocupados, precos] = await Promise.all([
      getAssentosDaSala(salaId),
      getAssentosOcupados(sessaoId),
      getPrecosVigentes(),
    ]);

    const idsDaSala = new Set(assentosDaSala.map((item) => item.assento_id));
    const precoIds = new Set(precos.map((item) => item.preco_id));
    for (const item of assentos) {
      if (!idsDaSala.has(item.assentoId)) {
        throw new Error("Um dos assentos não pertence à sala desta sessão.");
      }
      if (!precoIds.has(item.precoId)) {
        throw new Error("Um dos tipos de ingresso não está mais disponível. Escolha novamente.");
      }
    }
    if (assentos.some((item) => ocupados.has(item.assentoId))) {
      throw new Error(
        "Um ou mais assentos acabaram de ser reservados por outra pessoa. Volte e escolha outros assentos.",
      );
    }

    const result = await reservarAssentos(
      sessaoId,
      assentos.map((item) => item.assentoId),
    );
    return { ok: true, ...result };
  } catch (error) {
    return failure(error, "Não foi possível gerar a reserva.");
  }
}

export async function confirmarPagamentoAction(input: {
  reservaId: number;
  itens: Array<{ assentoReservaId: number; precoId: number }>;
}): Promise<
  | {
      ok: true;
      tickets: Array<{ ticketId: number; codigo: string; assentoReservaId: number }>;
    }
  | Failure
> {
  try {
    const reservaId = positiveInt(input.reservaId, "Reserva");
    if (!Array.isArray(input.itens) || input.itens.length === 0) {
      throw new Error("A reserva não possui ingressos.");
    }
    const itens = input.itens.map((item) => ({
      assentoReservaId: positiveInt(item.assentoReservaId, "Assento reservado"),
      precoId: positiveInt(item.precoId, "Tipo de ingresso"),
    }));

    const [reserva, precos] = await Promise.all([
      getReservaById(reservaId),
      getPrecosVigentes(),
    ]);

    if (reserva.reserva_status === RESERVA_STATUS.confirmada) {
      throw new Error("Esta reserva já foi paga.");
    }
    if (reserva.reserva_status !== RESERVA_STATUS.pendente) {
      throw new Error("Esta reserva foi cancelada. Escolha os assentos novamente.");
    }
    if (
      reserva.reserva_bloqueado_at &&
      new Date(reserva.reserva_bloqueado_at).getTime() <= Date.now()
    ) {
      await cancelarReserva(reservaId).catch(() => undefined);
      throw new Error(
        "O tempo para pagamento expirou e os assentos foram liberados. Escolha os assentos novamente.",
      );
    }

    const vinculosDaReserva = new Set(
      (reserva.assento_reserva ?? []).map((item) => item.assento_reserva_id),
    );
    const precoIds = new Set(precos.map((item) => item.preco_id));
    for (const item of itens) {
      if (!vinculosDaReserva.has(item.assentoReservaId)) {
        throw new Error("Os assentos do pagamento não correspondem à reserva.");
      }
      if (!precoIds.has(item.precoId)) {
        throw new Error("Um dos tipos de ingresso não está mais disponível.");
      }
    }

    const tickets = await confirmarReserva(reservaId, itens);
    return { ok: true, tickets };
  } catch (error) {
    return failure(error, "Não foi possível concluir o pagamento.");
  }
}

export async function cancelarReservaAction(
  reservaId: number,
): Promise<{ ok: true } | Failure> {
  try {
    const id = positiveInt(reservaId, "Reserva");
    const reserva = await getReservaById(id);
    if (reserva.reserva_status === RESERVA_STATUS.pendente) {
      await cancelarReserva(id);
    }
    return { ok: true };
  } catch (error) {
    return failure(error, "Não foi possível cancelar a reserva.");
  }
}

/**
 * Pagamento do carrinho inteiro. Ingressos e alimentação são opcionais, mas
 * pelo menos um deve existir. Ordem: cria o pedido de alimentação (pendente),
 * confirma os ingressos e só então marca o pedido como pago. Se os ingressos
 * falharem, o pedido de alimentação é cancelado.
 */
export async function pagarPedidoAction(input: {
  ingresso?: {
    reservaId: number;
    sessaoId: number;
    itens: Array<{ assentoReservaId: number; precoId: number }>;
  };
  alimentacao?: Array<{ kind: "produto" | "combo"; id: number; quantity: number }>;
}): Promise<
  | {
      ok: true;
      tickets: Array<{ ticketId: number; codigo: string; assentoReservaId: number }>;
      pedidoAlimentacaoId: number | null;
    }
  | Failure
> {
  const comida = input.alimentacao ?? [];
  if (!input.ingresso && comida.length === 0) {
    return { ok: false, message: "O carrinho está vazio." };
  }

  let pedidoId: number | null = null;
  try {
    if (comida.length > 0) {
      const itens: PedidoItemInput[] = comida.map((item) => {
        const quantidade = positiveInt(item.quantity, "Quantidade");
        const id = positiveInt(item.id, "Item");
        return item.kind === "combo"
          ? { comboId: id, quantidade }
          : { produtoId: id, quantidade };
      });
      const pedido = await createPedido({
        itens,
        ...(input.ingresso
          ? {
              sessaoId: positiveInt(input.ingresso.sessaoId, "Sessão"),
              reservaId: positiveInt(input.ingresso.reservaId, "Reserva"),
            }
          : {}),
      });
      pedidoId = pedido.id;
    }
  } catch (error) {
    return failure(error, "Não foi possível registrar o pedido de alimentação.");
  }

  let tickets: Array<{ ticketId: number; codigo: string; assentoReservaId: number }> = [];
  if (input.ingresso) {
    const result = await confirmarPagamentoAction({
      reservaId: input.ingresso.reservaId,
      itens: input.ingresso.itens,
    });
    if (!result.ok) {
      if (pedidoId !== null) {
        await updatePedidoStatus(pedidoId, PEDIDO_STATUS.cancelado).catch(() => undefined);
      }
      return result;
    }
    tickets = result.tickets;
  }

  if (pedidoId !== null) {
    try {
      await updatePedidoStatus(pedidoId, PEDIDO_STATUS.pago);
    } catch (error) {
      return failure(
        error,
        `Os ingressos foram confirmados, mas não foi possível marcar o pedido de alimentação #${pedidoId} como pago.`,
      );
    }
  }

  return { ok: true, tickets, pedidoAlimentacaoId: pedidoId };
}

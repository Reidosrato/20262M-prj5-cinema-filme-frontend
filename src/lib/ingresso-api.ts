import "server-only";

// Tipos espelham o schema.prisma do microsserviço de ingresso.
// Campos Decimal (preços) chegam como string no JSON do Prisma.

export type ApiAssento = {
  assento_id: number;
  sala_id: number;
};

export type ApiPreco = {
  preco_id: number;
  preco_descricao: string;
  preco_valor: string | number;
  preco_valor_final: string | number;
  preco_data_inicio: string | null;
  preco_data_fim: string | null;
  preco_status: number;
};

export type ApiAssentoReserva = {
  assento_reserva_id: number;
  reserva_id: number;
  assento_id: number;
};

export type ApiReserva = {
  reserva_id: number;
  sessao_id: number;
  reserva_status: number;
  reserva_bloqueado_at: string | null;
  assento_reserva?: ApiAssentoReserva[];
};

export type ApiTicket = {
  ticket_id: number;
  preco_id: number;
  assento_reserva_id: number;
  ticket_codigo: string;
  ticket_data_emissao: string;
  ticket_data_cancelamento?: string | null;
  ticket_status: number;
};

/**
 * Status usados pelo frontend. O backend guarda apenas o número; estes são
 * os valores que o fluxo de ingresso grava e interpreta.
 */
export const RESERVA_STATUS = {
  cancelada: 0,
  pendente: 1,
  confirmada: 2,
} as const;

export const TICKET_STATUS_EMITIDO = 1;

/** Tempo que os assentos ficam bloqueados enquanto o pagamento não é feito. */
export const BLOQUEIO_MINUTOS = 15;

function apiErrorMessage(data: unknown, status: number, path: string) {
  if (typeof data === "object" && data !== null && "message" in data) {
    const message = data.message;
    if (typeof message === "string") return message;
    if (Array.isArray(message)) {
      return message
        .filter((item): item is string => typeof item === "string")
        .join("; ");
    }
  }
  return `A API de ingressos respondeu com HTTP ${status} em ${path}`;
}

async function fetchIngressoApi<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  // INGRESSO_API_URL (opcional) aponta direto para o microsserviço de ingresso,
  // útil para testes locais sem gateway. Sem ela, usa o gateway (CINEMA_API_URL),
  // que repassa /assentos, /assentos-reservas, /precos, /reservas e /tickets.
  const baseUrl =
    process.env.INGRESSO_API_URL ||
    process.env.CINEMA_API_URL ||
    "http://localhost:3000";
  const normalizedBaseUrl = `${baseUrl.replace(/\/+$/, "")}/`;
  const normalizedPath = path.replace(/^\/+/, "");

  const response = await fetch(new URL(normalizedPath, normalizedBaseUrl), {
    ...options,
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });

  const responseText = await response.text();
  let responseData: unknown;
  if (responseText) {
    try {
      responseData = JSON.parse(responseText);
    } catch {
      if (response.ok) {
        throw new Error(`A API de ingressos retornou uma resposta inválida em ${path}`);
      }
      responseData = responseText;
    }
  }

  if (!response.ok) {
    throw new Error(apiErrorMessage(responseData, response.status, path));
  }

  return responseData as T;
}

function jsonBody(method: "POST" | "PATCH", body: unknown): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

function isPrecoVigente(preco: ApiPreco, now: Date) {
  if (preco.preco_status !== 1) return false;
  const today = now.toISOString().slice(0, 10);
  if (preco.preco_data_inicio && preco.preco_data_inicio.slice(0, 10) > today) {
    return false;
  }
  if (preco.preco_data_fim && preco.preco_data_fim.slice(0, 10) < today) {
    return false;
  }
  return true;
}

/** Uma reserva ocupa assentos se não foi cancelada e o bloqueio não expirou. */
export function reservaOcupaAssentos(reserva: ApiReserva, now = new Date()) {
  if (reserva.reserva_status === RESERVA_STATUS.cancelada) return false;
  if (reserva.reserva_status === RESERVA_STATUS.pendente) {
    if (!reserva.reserva_bloqueado_at) return true;
    return new Date(reserva.reserva_bloqueado_at).getTime() > now.getTime();
  }
  return true;
}

export function getAssentosDaSala(salaId: number) {
  return fetchIngressoApi<ApiAssento[]>(`/assentos?sala_id=${salaId}`);
}

export async function getPrecosVigentes() {
  const precos = await fetchIngressoApi<ApiPreco[]>("/precos");
  const now = new Date();
  return precos.filter((preco) => isPrecoVigente(preco, now));
}

export async function getAssentosOcupados(sessaoId: number) {
  const [reservas, tickets] = await Promise.all([
    fetchIngressoApi<ApiReserva[]>("/reservas"),
    fetchIngressoApi<ApiTicket[]>("/tickets"),
  ]);
  // Assentos cujo ticket foi cancelado no admin ficam livres de novo, mesmo
  // que a reserva continue confirmada (a menos que exista outro ticket ativo).
  const ativos = new Set(
    tickets.filter((t) => t.ticket_status !== 0).map((t) => t.assento_reserva_id),
  );
  const cancelados = new Set(
    tickets
      .filter((t) => t.ticket_status === 0 && !ativos.has(t.assento_reserva_id))
      .map((t) => t.assento_reserva_id),
  );
  const now = new Date();
  const ocupados = new Set<number>();
  for (const reserva of reservas) {
    if (reserva.sessao_id !== sessaoId || !reservaOcupaAssentos(reserva, now)) {
      continue;
    }
    for (const vinculo of reserva.assento_reserva ?? []) {
      if (cancelados.has(vinculo.assento_reserva_id)) continue;
      ocupados.add(vinculo.assento_id);
    }
  }
  return ocupados;
}

export async function getSeatSelectionData(sessaoId: number, salaId: number) {
  const [assentos, ocupados, precos] = await Promise.all([
    getAssentosDaSala(salaId),
    getAssentosOcupados(sessaoId),
    getPrecosVigentes(),
  ]);

  return {
    assentos: assentos
      .filter((item) => item.sala_id === salaId)
      .sort((a, b) => a.assento_id - b.assento_id)
      .map((item) => ({
        assentoId: item.assento_id,
        occupied: ocupados.has(item.assento_id),
      })),
    precos: precos.map((preco) => ({
      precoId: preco.preco_id,
      descricao: preco.preco_descricao,
      valor: Number(preco.preco_valor_final),
    })),
  };
}

export function getReservaById(reservaId: number) {
  return fetchIngressoApi<ApiReserva>(`/reservas/${reservaId}`);
}

function createReserva(sessaoId: number, bloqueadoAte: Date) {
  return fetchIngressoApi<ApiReserva>(
    "/reservas",
    jsonBody("POST", {
      sessao_id: sessaoId,
      reserva_status: RESERVA_STATUS.pendente,
      reserva_bloqueado_at: bloqueadoAte.toISOString(),
    }),
  );
}

function updateReservaStatus(reservaId: number, status: number) {
  return fetchIngressoApi<ApiReserva>(
    `/reservas/${reservaId}`,
    jsonBody("PATCH", { reserva_status: status }),
  );
}

function createAssentoReserva(reservaId: number, assentoId: number) {
  return fetchIngressoApi<ApiAssentoReserva>(
    "/assentos-reservas",
    jsonBody("POST", { reserva_id: reservaId, assento_id: assentoId }),
  );
}

function createTicket(precoId: number, assentoReservaId: number, codigo: string) {
  return fetchIngressoApi<ApiTicket>(
    "/tickets",
    jsonBody("POST", {
      preco_id: precoId,
      assento_reserva_id: assentoReservaId,
      ticket_codigo: codigo,
      ticket_status: TICKET_STATUS_EMITIDO,
    }),
  );
}

function ticketCodigo(reservaId: number, assentoReservaId: number) {
  const sufixo = crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase();
  return `TKT-${reservaId}-${assentoReservaId}-${sufixo}`;
}

/**
 * Cria a reserva pendente e vincula os assentos. Se algum vínculo falhar,
 * a reserva é marcada como cancelada para liberar os assentos.
 */
export async function reservarAssentos(
  sessaoId: number,
  assentoIds: number[],
) {
  const bloqueadoAte = new Date(Date.now() + BLOQUEIO_MINUTOS * 60 * 1000);
  const reserva = await createReserva(sessaoId, bloqueadoAte);

  try {
    const vinculos = [];
    for (const assentoId of assentoIds) {
      const criado = await createAssentoReserva(reserva.reserva_id, assentoId);
      vinculos.push({
        assentoReservaId: criado.assento_reserva_id,
        assentoId: criado.assento_id,
      });
    }
    return {
      reservaId: reserva.reserva_id,
      bloqueadoAte: bloqueadoAte.toISOString(),
      vinculos,
    };
  } catch (error) {
    await updateReservaStatus(reserva.reserva_id, RESERVA_STATUS.cancelada).catch(
      () => undefined,
    );
    throw error;
  }
}

/** Confirma a reserva e emite um ticket por assento. */
export async function confirmarReserva(
  reservaId: number,
  itens: Array<{ assentoReservaId: number; precoId: number }>,
) {
  await updateReservaStatus(reservaId, RESERVA_STATUS.confirmada);

  const tickets = [];
  for (const item of itens) {
    const ticket = await createTicket(
      item.precoId,
      item.assentoReservaId,
      ticketCodigo(reservaId, item.assentoReservaId),
    );
    tickets.push({
      ticketId: ticket.ticket_id,
      codigo: ticket.ticket_codigo,
      assentoReservaId: ticket.assento_reserva_id,
      emitidoEm: ticket.ticket_data_emissao,
    });
  }
  return tickets;
}

export function cancelarReserva(reservaId: number) {
  return updateReservaStatus(reservaId, RESERVA_STATUS.cancelada);
}

// Consultas somente leitura usadas pela administração.
export const getAdminAssentos = () => fetchIngressoApi<ApiAssento[]>("/assentos");
export const getAdminPrecos = () => fetchIngressoApi<ApiPreco[]>("/precos");
export const getAdminReservas = () => fetchIngressoApi<ApiReserva[]>("/reservas");
export const getAdminTickets = () => fetchIngressoApi<ApiTicket[]>("/tickets");

// ---------------------------------------------------------------------------
// Escrita usada pela administração de ingressos (preços, reservas e tickets).
// ---------------------------------------------------------------------------

/** Status gravado em ticket_status quando o ticket é cancelado pelo admin. */
export const TICKET_STATUS_CANCELADO = 0;

/** Campos de preço aceitos pelo POST/PATCH /precos (nomes do schema.prisma). */
export type PrecoWriteData = {
  preco_descricao: string;
  preco_valor: number;
  preco_valor_final: number;
  preco_data_inicio: string | null;
  preco_data_fim: string | null;
  preco_status: number;
};

/** POST /precos — cadastra um novo preço. */
export function createPreco(data: PrecoWriteData) {
  return fetchIngressoApi<ApiPreco>("/precos", jsonBody("POST", data));
}

/** PATCH /precos/:id — edita um preço (também usado para ativar/desativar). */
export function updatePreco(precoId: number, data: Partial<PrecoWriteData>) {
  return fetchIngressoApi<ApiPreco>(`/precos/${precoId}`, jsonBody("PATCH", data));
}

/**
 * PATCH /reservas/:id — muda o status da reserva. Ao voltar para "pendente",
 * renova o bloqueio por BLOQUEIO_MINUTOS para que os assentos fiquem ocupados.
 */
export function setReservaStatus(reservaId: number, status: number) {
  return fetchIngressoApi<ApiReserva>(
    `/reservas/${reservaId}`,
    jsonBody("PATCH", {
      reserva_status: status,
      ...(status === RESERVA_STATUS.pendente
        ? {
            reserva_bloqueado_at: new Date(
              Date.now() + BLOQUEIO_MINUTOS * 60 * 1000,
            ).toISOString(),
          }
        : {}),
    }),
  );
}

/**
 * PATCH /tickets/:id — cancela o ticket: status 0 e data de cancelamento.
 * O assento desse ticket volta a aparecer livre no mapa (ver getAssentosOcupados).
 */
export function cancelarTicket(ticketId: number) {
  return fetchIngressoApi<ApiTicket>(
    `/tickets/${ticketId}`,
    jsonBody("PATCH", {
      ticket_status: TICKET_STATUS_CANCELADO,
      ticket_data_cancelamento: new Date().toISOString(),
    }),
  );
}

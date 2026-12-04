import "server-only";

export type ApiAssento = {
  assento_id: number;
  sala_id: number;
};

export type ApiPreco = {
  preco_id: number;
  preco_descricao: string;
  preco_valor: string | number;
  preco_valor_final: string | number;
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
  ticket_status: number;
  preco?: ApiPreco;
  assento_reserva?: ApiAssentoReserva;
};

export type CartItemInput = {
  assentoId: number;
  precoId: number;
};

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
  const baseUrl =
    process.env.INGRESSO_API_URL ??
    process.env.NEXT_PUBLIC_INGRESSO_API_URL ??
    "http://localhost:3001";
  const normalizedBaseUrl = `${baseUrl.replace(/\/+$/, "")}/`;
  const normalizedPath = path.replace(/^\/+/, "");

  const response = await fetch(new URL(normalizedPath, normalizedBaseUrl), {
    ...options,
    cache: "no-store",
    signal: AbortSignal.timeout(4000),
  });

  const responseText = await response.text();
  const responseData = responseText ? JSON.parse(responseText) : undefined;

  if (!response.ok) {
    throw new Error(apiErrorMessage(responseData, response.status, path));
  }

  return responseData as T;
}

export async function getSeatSelectionData(sessaoId: number, salaId: number) {
  const [assentos, reservas, precos] = await Promise.all([
    fetchIngressoApi<ApiAssento[]>("/assentos"),
    fetchIngressoApi<ApiReserva[]>("/reservas"),
    fetchIngressoApi<ApiPreco[]>("/precos"),
  ]);

  const assentosDaSala = assentos.filter((item) => item.sala_id === salaId);
  const occupiedSeatIds = new Set<number>();

  for (const reserva of reservas) {
    if (reserva.sessao_id !== sessaoId || reserva.reserva_status === 0) continue;
    for (const vinculo of reserva.assento_reserva ?? []) {
      occupiedSeatIds.add(vinculo.assento_id);
    }
  }

  return {
    assentos: assentosDaSala.map((item) => ({
      ...item,
      occupied: occupiedSeatIds.has(item.assento_id),
    })),
    precos: precos.filter((item) => item.preco_status === 1),
  };
}

export function createReserva(sessaoId: number) {
  const bloqueadoAte = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  return fetchIngressoApi<ApiReserva>("/reservas", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sessao_id: sessaoId,
      reserva_status: 1,
      reserva_bloqueado_at: bloqueadoAte,
    }),
  });
}

export function createAssentoReserva(reservaId: number, assentoId: number) {
  return fetchIngressoApi<ApiAssentoReserva>("/assentos-reservas", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      reserva_id: reservaId,
      assento_id: assentoId,
    }),
  });
}

export function getReservaById(reservaId: number) {
  return fetchIngressoApi<ApiReserva>(`/reservas/${reservaId}`);
}

export function confirmReservaStatus(reservaId: number) {
  return fetchIngressoApi<ApiReserva>(`/reservas/${reservaId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reserva_status: 2 }),
  });
}

export function createTicket(precoId: number, assentoReservaId: number) {
  const codigo = `TKT-${Date.now().toString(36).toUpperCase()}-${assentoReservaId}`;
  return fetchIngressoApi<ApiTicket>("/tickets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      preco_id: precoId,
      assento_reserva_id: assentoReservaId,
      ticket_codigo: codigo,
      ticket_status: 1,
    }),
  });
}

export function getTickets() {
  return fetchIngressoApi<ApiTicket[]>("/tickets");
}

export async function reservarAssentos(
  sessaoId: number,
  items: CartItemInput[],
) {
  const reserva = await createReserva(sessaoId);

  const vinculos = await Promise.all(
    items.map(async (item) => {
      const criado = await createAssentoReserva(
        reserva.reserva_id,
        item.assentoId,
      );
      return {
        assentoReservaId: criado.assento_reserva_id,
        assentoId: item.assentoId,
        precoId: item.precoId,
      };
    }),
  );

  return {
    reservaId: reserva.reserva_id,
    vinculos,
  };
}

export async function finalizarPagamento(
  reservaId: number,
  vinculos: Array<{ assentoReservaId: number; precoId: number }>,
) {
  await confirmReservaStatus(reservaId);

  const tickets = await Promise.all(
    vinculos.map((item) => createTicket(item.precoId, item.assentoReservaId)),
  );

  return {
    reservaId,
    tickets,
  };
}
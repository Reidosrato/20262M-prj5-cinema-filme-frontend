import "server-only";

// Pedido do microsserviço de alimentação (campos em camelCase).
export type ApiPedido = {
  id: number;
  sessaoId: number | null;
  reservaId: number | null;
  precoId: number | null;
  valorTotal: string | number;
  status: number;
};

export type PedidoItemInput =
  | { produtoId: number; quantidade: number }
  | { comboId: number; quantidade: number };

/** Status definidos em PedidoStatus no serviço de alimentação. */
export const PEDIDO_STATUS = {
  pendente: 1,
  pago: 2,
  cancelado: 6,
} as const;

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
  return `A API de alimentação respondeu com HTTP ${status} em ${path}`;
}

async function fetchAlimentacaoApi<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  // ALIMENTACAO_API_URL (opcional) aponta direto para o microsserviço de
  // alimentação. Sem ela, usa o gateway (CINEMA_API_URL), que repassa /pedido.
  const baseUrl =
  process.env.ALIMENTACAO_API_URL ||
  process.env.CINEMA_API_URL ||
  "http://localhost:7511/cinema/gateway";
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
        throw new Error(`A API de alimentação retornou uma resposta inválida em ${path}`);
      }
      responseData = responseText;
    }
  }

  if (!response.ok) {
    throw new Error(apiErrorMessage(responseData, response.status, path));
  }

  return responseData as T;
}

export function createPedido(input: {
  itens: PedidoItemInput[];
  sessaoId?: number;
  reservaId?: number;
}) {
  return fetchAlimentacaoApi<ApiPedido>("/pedido", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export function updatePedidoStatus(pedidoId: number, status: number) {
  return fetchAlimentacaoApi<ApiPedido>(`/pedido/${pedidoId}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
}

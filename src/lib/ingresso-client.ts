import type {
  cancelarReservaAction as CancelarReserva,
  pagarPedidoAction as PagarPedido,
  reservarIngressosAction as ReservarIngressos,
} from "@/app/ingresso-actions";
import type { IngressoAcao } from "@/app/ingresso-api/route";
import { APP_BASE } from "@/lib/ingresso-shared";

type Resultado<F extends (...args: never[]) => unknown> = Awaited<ReturnType<F>>;

// No servidor o site fica em /cinema (o proxy remove o prefixo); localmente
// fica na raiz. Usa o prefixo só quando a página atual está nele.
function comPrefixo(rota: string) {
  const path = window.location.pathname;
  const base = path === APP_BASE || path.startsWith(`${APP_BASE}/`) ? APP_BASE : "";
  return `${base}${rota}`;
}

// POST em JSON para uma rota do próprio front-end; devolve { ok, ... }.
export async function postRota<T>(rota: string, acao: string, dados: unknown): Promise<T> {
  try {
    const response = await fetch(comPrefixo(rota), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ acao, dados }),
      cache: "no-store",
    });
    const resultado = await response.json().catch(() => null);
    if (resultado && typeof resultado === "object" && "ok" in resultado) {
      return resultado as T;
    }
    throw new Error(`HTTP ${response.status}`);
  } catch (error) {
    console.error("[ingresso]", error);
    return {
      ok: false,
      message: "Não foi possível falar com o servidor. Tente novamente.",
    } as T;
  }
}

function chamar<T>(acao: IngressoAcao, dados: unknown) {
  return postRota<T>("/ingresso-api", acao, dados);
}

export function reservarIngressosAction(dados: Parameters<typeof ReservarIngressos>[0]) {
  return chamar<Resultado<typeof ReservarIngressos>>("reservar", dados);
}

export function cancelarReservaAction(reservaId: number) {
  return chamar<Resultado<typeof CancelarReserva>>("cancelar", reservaId);
}

export function pagarPedidoAction(dados: Parameters<typeof PagarPedido>[0]) {
  return chamar<Resultado<typeof PagarPedido>>("pagar", dados);
}

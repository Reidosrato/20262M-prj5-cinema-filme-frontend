import {
  cancelTicket,
  changeReservaStatus,
  savePreco,
  setPrecoStatus,
} from "@/app/admin/ingressos/actions";

// Novo: rota usada pelos controles do admin de ingressos.
// POST /admin/ingressos/api  { acao, dados }  →  { ok, message? }
const acoes = {
  salvarPreco: (dados: unknown) => {
    const { id, values } = dados as { id: number | null; values: Parameters<typeof savePreco>[1] };
    return savePreco(id, values);
  },
  statusPreco: (dados: unknown) => {
    const { id, status } = dados as { id: number; status: 0 | 1 };
    return setPrecoStatus(id, status);
  },
  statusReserva: (dados: unknown) => {
    const { id, status } = dados as { id: number; status: number };
    return changeReservaStatus(id, status);
  },
  cancelarTicket: (dados: unknown) => cancelTicket(dados as number),
};

export type AdminIngressoAcao = keyof typeof acoes;

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return Response.json({ ok: false, message: "Requisição inválida." }, { status: 415 });
  }

  let body: { acao?: unknown; dados?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, message: "Requisição inválida." }, { status: 400 });
  }

  const acao = body.acao;
  if (typeof acao !== "string" || !Object.hasOwn(acoes, acao)) {
    return Response.json({ ok: false, message: "Ação desconhecida." }, { status: 400 });
  }

  return Response.json(await acoes[acao as AdminIngressoAcao](body.dados));
}

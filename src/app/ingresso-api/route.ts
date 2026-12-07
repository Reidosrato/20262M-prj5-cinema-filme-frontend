import {
  cancelarReservaAction,
  pagarPedidoAction,
  reservarIngressosAction,
} from "@/app/ingresso-actions";

// Rota usada pelo carrinho e pelo pagamento: POST /ingresso-api
// Corpo: { acao: "reservar" | "cancelar" | "pagar", dados: ... }
// Resposta: o mesmo { ok, ... } que as funções de ingresso-actions.ts devolvem.
const acoes = {
  reservar: (dados: unknown) =>
    reservarIngressosAction(dados as Parameters<typeof reservarIngressosAction>[0]),
  cancelar: (dados: unknown) => cancelarReservaAction(dados as number),
  pagar: (dados: unknown) =>
    pagarPedidoAction(dados as Parameters<typeof pagarPedidoAction>[0]),
};

export type IngressoAcao = keyof typeof acoes;

export async function POST(request: Request) {
  // Só aceita JSON: um formulário de outro site não consegue enviar esse tipo
  // sem passar pela checagem de CORS do navegador.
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

  // As funções já tratam os próprios erros e devolvem { ok: false, message }.
  const resultado = await acoes[acao as IngressoAcao](body.dados);
  return Response.json(resultado);
}

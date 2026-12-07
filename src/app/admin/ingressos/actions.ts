// Ações da administração de ingressos: validam a entrada, chamam a API de
// ingresso e atualizam a página com revalidatePath. São chamadas pela rota
// POST /admin/ingressos/api (./api/route.ts) em vez de Server Actions, porque
// atrás do proxy do servidor (/cinema) o Next recusava as actions.
import "server-only";

import { revalidatePath } from "next/cache";
import {
  RESERVA_STATUS,
  cancelarTicket,
  createPreco,
  setReservaStatus,
  updatePreco,
  type PrecoWriteData,
} from "@/lib/ingresso-api";

type ActionResult = { ok: true } | { ok: false; message: string };

function errorResult(error: unknown): ActionResult {
  return {
    ok: false,
    message:
      error instanceof Error ? error.message : "Não foi possível concluir a operação.",
  };
}

function validId(id: number) {
  if (!Number.isSafeInteger(id) || id < 1) throw new Error("Identificador inválido.");
}

function refresh() {
  revalidatePath("/admin/ingressos");
  revalidatePath("/assentos");
}

function money(value: string | undefined, label: string) {
  const parsed = Number(String(value ?? "").replace(",", "."));
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 999.99) {
    throw new Error(`${label} deve ser um valor entre 0 e 999,99.`);
  }
  return Math.round(parsed * 100) / 100;
}

/** "AAAA-MM-DD" do formulário → ISO aceito pelo Prisma (ou null se vazio). */
function optionalDate(value: string | undefined, label: string) {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error(`${label} inválida.`);
  return new Date(`${value}T00:00:00.000Z`).toISOString();
}

/** Cria (id = null) ou edita um preço. */
export async function savePreco(
  id: number | null,
  values: Record<string, string>,
): Promise<ActionResult> {
  try {
    if (id !== null) validId(id);
    const descricao = values.preco_descricao?.trim();
    if (!descricao) throw new Error("A descrição é obrigatória.");
    if (descricao.length > 150) throw new Error("A descrição deve ter no máximo 150 caracteres.");

    const data: PrecoWriteData = {
      preco_descricao: descricao,
      preco_valor: money(values.preco_valor, "Valor"),
      preco_valor_final: money(values.preco_valor_final, "Valor final"),
      preco_data_inicio: optionalDate(values.preco_data_inicio, "Data de início"),
      preco_data_fim: optionalDate(values.preco_data_fim, "Data de fim"),
      preco_status: values.preco_status === "0" ? 0 : 1,
    };
    if (data.preco_data_inicio && data.preco_data_fim && data.preco_data_fim < data.preco_data_inicio) {
      throw new Error("A data de fim deve ser igual ou posterior à data de início.");
    }

    if (id === null) await createPreco(data);
    else await updatePreco(id, data);
    refresh();
    return { ok: true };
  } catch (error) {
    return errorResult(error);
  }
}

/** Ativa (1) ou desativa (0) um preço sem apagar o registro. */
export async function setPrecoStatus(id: number, status: 0 | 1): Promise<ActionResult> {
  try {
    validId(id);
    await updatePreco(id, { preco_status: status });
    refresh();
    return { ok: true };
  } catch (error) {
    return errorResult(error);
  }
}

/** Muda o status da reserva (0 cancelada, 1 pendente, 2 confirmada). */
export async function changeReservaStatus(id: number, status: number): Promise<ActionResult> {
  try {
    validId(id);
    if (!Object.values(RESERVA_STATUS).includes(status as 0 | 1 | 2)) {
      throw new Error("Status de reserva inválido.");
    }
    await setReservaStatus(id, status);
    refresh();
    return { ok: true };
  } catch (error) {
    return errorResult(error);
  }
}

/** Cancela um ticket (status 0 + data de cancelamento). */
export async function cancelTicket(id: number): Promise<ActionResult> {
  try {
    validId(id);
    await cancelarTicket(id);
    refresh();
    return { ok: true };
  } catch (error) {
    return errorResult(error);
  }
}

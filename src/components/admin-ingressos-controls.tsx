"use client";

// Controles de escrita da administração de ingressos. Seguem o padrão do
// admin-manager: chamam a rota POST /admin/ingressos/api e depois
// router.refresh().

import { Pencil, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import type { AdminIngressoAcao } from "@/app/admin/ingressos/api/route";
import { postRota } from "@/lib/ingresso-client";

type ActionResult = { ok: true } | { ok: false; message: string };

function chamarAdmin(acao: AdminIngressoAcao, dados: unknown) {
  return postRota<ActionResult>("/admin/ingressos/api", acao, dados);
}

const savePreco = (id: number | null, values: Record<string, string>) =>
  chamarAdmin("salvarPreco", { id, values });
const setPrecoStatus = (id: number, status: 0 | 1) => chamarAdmin("statusPreco", { id, status });
const changeReservaStatus = (id: number, status: number) =>
  chamarAdmin("statusReserva", { id, status });
const cancelTicket = (id: number) => chamarAdmin("cancelarTicket", id);

type Notice = { kind: "success" | "error"; text: string } | null;

export type AdminPreco = {
  preco_id: number;
  preco_descricao: string;
  preco_valor: string | number;
  preco_valor_final: string | number;
  preco_data_inicio: string | null;
  preco_data_fim: string | null;
  preco_status: number;
};

const brl = (value: string | number) =>
  Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const dateOnly = (value: string | null) => (value ? value.slice(0, 10) : "");

const showDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString("pt-BR", { timeZone: "UTC" }) : "—";

const EMPTY_FORM = {
  preco_descricao: "",
  preco_valor: "",
  preco_valor_final: "",
  preco_data_inicio: "",
  preco_data_fim: "",
  preco_status: "1",
};

/**
 * Aba Preços: lista + cadastro, edição e ativar/desativar.
 * Desativar grava preco_status = 0; o preço some da escolha de assentos,
 * mas continua no banco (tickets antigos apontam para ele).
 */
export function PrecosManager({ precos }: { precos: AdminPreco[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [notice, setNotice] = useState<Notice>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<Record<string, string>>(EMPTY_FORM);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
    setNotice(null);
  }

  function openEdit(preco: AdminPreco) {
    setEditingId(preco.preco_id);
    setForm({
      preco_descricao: preco.preco_descricao,
      preco_valor: String(Number(preco.preco_valor)),
      preco_valor_final: String(Number(preco.preco_valor_final)),
      preco_data_inicio: dateOnly(preco.preco_data_inicio),
      preco_data_fim: dateOnly(preco.preco_data_fim),
      preco_status: String(preco.preco_status === 0 ? 0 : 1),
    });
    setFormOpen(true);
    setNotice(null);
  }

  function setField(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      const result = await savePreco(editingId, form);
      if (!result.ok) {
        setNotice({ kind: "error", text: result.message });
        return;
      }
      setNotice({
        kind: "success",
        text: editingId === null ? "Preço cadastrado com sucesso." : "Preço atualizado com sucesso.",
      });
      setFormOpen(false);
      router.refresh();
    });
  }

  function toggle(preco: AdminPreco) {
    const next = preco.preco_status === 1 ? 0 : 1;
    startTransition(async () => {
      const result = await setPrecoStatus(preco.preco_id, next);
      setNotice(
        result.ok
          ? { kind: "success", text: next === 1 ? "Preço ativado." : "Preço desativado." }
          : { kind: "error", text: result.message },
      );
      if (result.ok) router.refresh();
    });
  }

  return (
    <>
      <div className="admin-toolbar">
        <button className="admin-primary-button" disabled={isPending} onClick={openCreate} type="button">
          <Plus aria-hidden="true" size={16} />
          Novo preço
        </button>
      </div>

      {notice && (
        <div className={`admin-notice ${notice.kind === "error" ? "is-error" : "is-success"}`} role="status">
          {notice.text}
        </div>
      )}

      {formOpen && (
        <section aria-labelledby="preco-form-title" className="admin-form-panel">
          <div className="admin-form-heading">
            <div>
              <p className="eyebrow">{editingId === null ? "Novo registro" : `Editando ID ${editingId}`}</p>
              <h2 id="preco-form-title">{editingId === null ? "Cadastrar" : "Editar"} preço</h2>
            </div>
            <button aria-label="Fechar formulário" className="admin-icon-button" onClick={() => setFormOpen(false)} type="button">
              ×
            </button>
          </div>
          <form className="admin-form-grid" onSubmit={submit}>
            <label className="admin-field admin-field-wide">
              <span>Descrição *</span>
              <input maxLength={150} required value={form.preco_descricao} onChange={(e) => setField("preco_descricao", e.target.value)} />
            </label>
            <label className="admin-field">
              <span>Valor (R$) *</span>
              <input min="0" max="999.99" required step="0.01" type="number" value={form.preco_valor} onChange={(e) => setField("preco_valor", e.target.value)} />
            </label>
            <label className="admin-field">
              <span>Valor final (R$) *</span>
              <input min="0" max="999.99" required step="0.01" type="number" value={form.preco_valor_final} onChange={(e) => setField("preco_valor_final", e.target.value)} />
            </label>
            <label className="admin-field">
              <span>Início da vigência</span>
              <input type="date" value={form.preco_data_inicio} onChange={(e) => setField("preco_data_inicio", e.target.value)} />
            </label>
            <label className="admin-field">
              <span>Fim da vigência</span>
              <input type="date" value={form.preco_data_fim} onChange={(e) => setField("preco_data_fim", e.target.value)} />
            </label>
            <label className="admin-field">
              <span>Status</span>
              <select value={form.preco_status} onChange={(e) => setField("preco_status", e.target.value)}>
                <option value="1">Ativo</option>
                <option value="0">Inativo</option>
              </select>
            </label>
            <div className="admin-form-actions">
              <button className="admin-secondary-button" onClick={() => setFormOpen(false)} type="button">
                Cancelar
              </button>
              <button className="admin-primary-button" disabled={isPending} type="submit">
                {isPending ? "Salvando..." : "Salvar"}
              </button>
            </div>
          </form>
        </section>
      )}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>ID</th><th>Descrição</th><th>Valor</th><th>Valor final</th>
              <th>Início</th><th>Fim</th><th>Status</th><th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {precos.map((p) => (
              <tr key={p.preco_id}>
                <td>{p.preco_id}</td>
                <td className="admin-cell-strong">{p.preco_descricao}</td>
                <td>{brl(p.preco_valor)}</td>
                <td>{brl(p.preco_valor_final)}</td>
                <td>{showDate(p.preco_data_inicio)}</td>
                <td>{showDate(p.preco_data_fim)}</td>
                <td>
                  <span className="admin-status-chip">{p.preco_status === 1 ? "Ativo" : "Inativo"}</span>
                </td>
                <td>
                  <div className="admin-row-actions">
                    <button aria-label={`Editar preço ${p.preco_descricao}`} className="admin-icon-button" disabled={isPending} onClick={() => openEdit(p)} type="button">
                      <Pencil aria-hidden="true" size={15} />
                    </button>
                    <button className="admin-secondary-button" disabled={isPending} onClick={() => toggle(p)} type="button">
                      {p.preco_status === 1 ? "Desativar" : "Ativar"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/**
 * Aba Reservas: troca o status da reserva. "Cancelada" (0) libera os assentos
 * no mapa; "Pendente" (1) renova o bloqueio por 15 minutos; "Confirmada" (2)
 * mantém os assentos ocupados.
 */
export function ReservaStatusControl({ reservaId, status }: { reservaId: number; status: number }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [value, setValue] = useState(String(status));
  const [error, setError] = useState("");

  function save() {
    const next = Number(value);
    if (next === 0 && !window.confirm(`Cancelar a reserva #${reservaId}? Os assentos voltarão a ficar livres.`)) {
      return;
    }
    setError("");
    startTransition(async () => {
      const result = await changeReservaStatus(reservaId, next);
      if (!result.ok) setError(result.message);
      else router.refresh();
    });
  }

  return (
    <div className="admin-row-actions">
      <select aria-label={`Status da reserva ${reservaId}`} className="ticket-type-select" disabled={isPending} onChange={(e) => setValue(e.target.value)} value={value}>
        <option value="2">Confirmada</option>
        <option value="1">Pendente</option>
        <option value="0">Cancelada</option>
      </select>
      <button className="admin-secondary-button" disabled={isPending || Number(value) === status} onClick={save} type="button">
        {isPending ? "Salvando..." : "Salvar"}
      </button>
      {error && <small className="admin-inline-error" role="alert">{error}</small>}
    </div>
  );
}

/**
 * Aba Tickets: cancela o ticket (ticket_status 0 + ticket_data_cancelamento).
 * O assento desse ticket passa a aparecer livre na escolha de assentos.
 */
export function TicketCancelButton({ ticketId, codigo, cancelled }: { ticketId: number; codigo: string; cancelled: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  if (cancelled) return <span className="admin-status-chip">Cancelado</span>;

  function cancel() {
    if (!window.confirm(`Cancelar o ticket ${codigo}? O assento voltará a ficar livre.`)) return;
    setError("");
    startTransition(async () => {
      const result = await cancelTicket(ticketId);
      if (!result.ok) setError(result.message);
      else router.refresh();
    });
  }

  return (
    <div className="admin-row-actions">
      <button className="admin-secondary-button" disabled={isPending} onClick={cancel} type="button">
        {isPending ? "Cancelando..." : "Cancelar"}
      </button>
      {error && <small className="admin-inline-error" role="alert">{error}</small>}
    </div>
  );
}

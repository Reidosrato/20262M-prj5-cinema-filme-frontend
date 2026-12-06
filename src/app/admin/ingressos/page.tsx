import { Armchair, BadgeDollarSign, ReceiptText, Ticket } from "lucide-react";
import Link from "next/link";
import {
  PrecosManager,
  ReservaStatusControl,
  TicketCancelButton,
} from "@/components/admin-ingressos-controls";
import { ApiRetryButton } from "@/components/api-retry-button";
import { getAdminRooms, getAdminSessions } from "@/lib/cinema-api";
import { loadAdminRecords } from "@/lib/admin-data";
import {
  RESERVA_STATUS,
  TICKET_STATUS_CANCELADO,
  getAdminAssentos,
  getAdminPrecos,
  getAdminReservas,
  getAdminTickets,
  reservaOcupaAssentos,
} from "@/lib/ingresso-api";
import { formatBRL, seatCode, seatColumns } from "@/lib/ingresso-shared";

export const dynamic = "force-dynamic";

const TABS = [
  { key: "reservas", label: "Reservas", icon: ReceiptText },
  { key: "tickets", label: "Tickets", icon: Ticket },
  { key: "precos", label: "Preços", icon: BadgeDollarSign },
  { key: "assentos", label: "Assentos por sala", icon: Armchair },
] as const;

type TabKey = (typeof TABS)[number]["key"];

function formatDateTime(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function reservaStatusLabel(status: number, ocupando: boolean) {
  if (status === RESERVA_STATUS.confirmada) return "Confirmada";
  if (status === RESERVA_STATUS.cancelada) return "Cancelada";
  if (status === RESERVA_STATUS.pendente) return ocupando ? "Pendente" : "Expirada";
  return `Status ${status}`;
}

export default async function AdminIngressosPage({
  searchParams,
}: {
  searchParams: Promise<{ aba?: string }>;
}) {
  const { aba } = await searchParams;
  const tab: TabKey = TABS.some((t) => t.key === aba) ? (aba as TabKey) : "reservas";

  const [assentos, precos, reservas, tickets, sessions, rooms] = await Promise.all([
    loadAdminRecords(getAdminAssentos, "assentos"),
    loadAdminRecords(getAdminPrecos, "preços"),
    loadAdminRecords(getAdminReservas, "reservas"),
    loadAdminRecords(getAdminTickets, "tickets"),
    loadAdminRecords(getAdminSessions, "sessões"),
    loadAdminRecords(getAdminRooms, "salas"),
  ]);

  const errors = [assentos, precos, reservas, tickets]
    .map((r) => r.error)
    .filter((e): e is string => Boolean(e));

  // Mesmo código de assento exibido ao cliente (ordem por id dentro da sala).
  const seatCodes = new Map<number, string>();
  const seatsByRoom = new Map<number, number[]>();
  for (const seat of assentos.records) {
    const list = seatsByRoom.get(seat.sala_id) ?? [];
    list.push(seat.assento_id);
    seatsByRoom.set(seat.sala_id, list);
  }
  for (const ids of seatsByRoom.values()) {
    ids.sort((a, b) => a - b);
    const columns = seatColumns(ids.length);
    ids.forEach((id, index) => seatCodes.set(id, seatCode(index, columns).code));
  }

  const sessionById = new Map(sessions.records.map((s) => [s.idSessao, s]));
  const roomById = new Map(rooms.records.map((r) => [r.idSala, r]));
  const precoById = new Map(precos.records.map((p) => [p.preco_id, p]));
  const vinculoById = new Map(
    reservas.records.flatMap((r) =>
      (r.assento_reserva ?? []).map((v) => [v.assento_reserva_id, { ...v, reserva: r }] as const),
    ),
  );

  const now = new Date();
  const reservasOrdenadas = [...reservas.records].sort((a, b) => b.reserva_id - a.reserva_id);
  const ticketsOrdenados = [...tickets.records].sort((a, b) => b.ticket_id - a.ticket_id);
  const confirmadas = reservas.records.filter(
    (r) => r.reserva_status === RESERVA_STATUS.confirmada,
  ).length;
  const receita = ticketsOrdenados
    .filter((t) => t.ticket_status !== TICKET_STATUS_CANCELADO)
    .reduce(
    (sum, t) => sum + Number(precoById.get(t.preco_id)?.preco_valor_final ?? 0),
    0,
  );

  const metrics = [
    { label: "Assentos cadastrados", value: assentos.error ? "—" : assentos.records.length },
    { label: "Reservas confirmadas", value: reservas.error ? "—" : `${confirmadas} de ${reservas.records.length}` },
    { label: "Tickets emitidos", value: tickets.error ? "—" : tickets.records.length },
    { label: "Valor dos tickets", value: tickets.error || precos.error ? "—" : formatBRL(receita) },
  ];

  return (
    <section className="admin-content">
      <div className="admin-page-heading">
        <div>
          <p className="eyebrow">Cinema · Administração</p>
          <h1>Ingressos</h1>
          <p>Consulta dos assentos, preços, reservas e tickets do serviço de ingresso.</p>
        </div>
      </div>

      {errors.length > 0 && (
        <div className="admin-notice is-error" role="alert">
          <span>Não foi possível carregar todos os dados de ingresso: {errors[0]}</span>
          <ApiRetryButton />
        </div>
      )}

      <div className="ingresso-metrics">
        {metrics.map((metric) => (
          <div className="ingresso-metric" key={metric.label}>
            <span>{metric.label}</span>
            <strong>{metric.value}</strong>
          </div>
        ))}
      </div>

      <nav aria-label="Dados de ingresso" className="date-tabs" style={{ marginTop: 24 }}>
        {TABS.map(({ key, label, icon: Icon }) => (
          <Link
            aria-current={tab === key ? "page" : undefined}
            className={`date-tab ${tab === key ? "active" : ""}`}
            href={`/cinema/admin/ingressos?aba=${key}`}
            key={key}
            style={{ display: "inline-flex", alignItems: "center", gap: 6, textDecoration: "none" }}
          >
            <Icon aria-hidden="true" size={14} />
            {label}
          </Link>
        ))}
      </nav>

      {tab === "reservas" && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th><th>Sessão</th><th>Filme</th><th>Assentos</th>
                <th>Status</th><th>Bloqueado até</th><th>Alterar status</th>
              </tr>
            </thead>
            <tbody>
              {reservasOrdenadas.map((r) => {
                const session = sessionById.get(r.sessao_id);
                return (
                  <tr key={r.reserva_id}>
                    <td>{r.reserva_id}</td>
                    <td>
                      #{r.sessao_id}
                      {session ? ` · ${formatDateTime(session.dataHoraInicio)}` : ""}
                    </td>
                    <td className="admin-cell-strong">{session?.filme?.titulo ?? "—"}</td>
                    <td className="mono">
                      {(r.assento_reserva ?? [])
                        .map((v) => seatCodes.get(v.assento_id) ?? `#${v.assento_id}`)
                        .join(", ") || "—"}
                    </td>
                    <td>
                      <span className="admin-status-chip">
                        {reservaStatusLabel(r.reserva_status, reservaOcupaAssentos(r, now))}
                      </span>
                    </td>
                    <td>{formatDateTime(r.reserva_bloqueado_at)}</td>
                    {/* Novo: altera o status da reserva (PATCH /reservas/:id). */}
                    <td>
                      <ReservaStatusControl reservaId={r.reserva_id} status={r.reserva_status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {reservasOrdenadas.length === 0 && !reservas.error && (
            <p className="admin-record-count">Nenhuma reserva cadastrada.</p>
          )}
        </div>
      )}

      {tab === "tickets" && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th><th>Código</th><th>Reserva</th><th>Assento</th>
                <th>Preço</th><th>Emissão</th><th>Cancelamento</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              {ticketsOrdenados.map((t) => {
                const vinculo = vinculoById.get(t.assento_reserva_id);
                const preco = precoById.get(t.preco_id);
                return (
                  <tr key={t.ticket_id}>
                    <td>{t.ticket_id}</td>
                    <td className="admin-cell-strong mono">{t.ticket_codigo}</td>
                    <td>{vinculo ? `#${vinculo.reserva_id}` : "—"}</td>
                    <td className="mono">
                      {vinculo ? seatCodes.get(vinculo.assento_id) ?? `#${vinculo.assento_id}` : "—"}
                    </td>
                    <td>
                      {preco
                        ? `${preco.preco_descricao} · ${formatBRL(Number(preco.preco_valor_final))}`
                        : `#${t.preco_id}`}
                    </td>
                    <td>{formatDateTime(t.ticket_data_emissao)}</td>
                    <td>{formatDateTime(t.ticket_data_cancelamento)}</td>
                    {/* Novo: cancela o ticket (PATCH /tickets/:id). */}
                    <td>
                      <TicketCancelButton
                        cancelled={t.ticket_status === TICKET_STATUS_CANCELADO}
                        codigo={t.ticket_codigo}
                        ticketId={t.ticket_id}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {ticketsOrdenados.length === 0 && !tickets.error && (
            <p className="admin-record-count">Nenhum ticket emitido.</p>
          )}
        </div>
      )}

      {/* Novo: cadastro, edição e ativar/desativar preços (POST/PATCH /precos). */}
      {tab === "precos" && !precos.error && <PrecosManager precos={precos.records} />}

      {tab === "assentos" && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Sala</th><th>Nome</th><th>Capacidade cadastrada</th>
                <th>Assentos cadastrados</th><th>IDs</th>
              </tr>
            </thead>
            <tbody>
              {[...seatsByRoom.entries()]
                .sort(([a], [b]) => a - b)
                .map(([salaId, ids]) => {
                  const room = roomById.get(salaId);
                  return (
                    <tr key={salaId}>
                      <td>{salaId}</td>
                      <td className="admin-cell-strong">{room?.nome ?? "Sala não encontrada"}</td>
                      <td>{room?.capacidade ?? "—"}</td>
                      <td>{ids.length}</td>
                      <td className="mono">
                        {ids[0]}–{ids[ids.length - 1]}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
          {seatsByRoom.size === 0 && !assentos.error && (
            <p className="admin-record-count">Nenhum assento cadastrado.</p>
          )}
        </div>
      )}
    </section>
  );
}

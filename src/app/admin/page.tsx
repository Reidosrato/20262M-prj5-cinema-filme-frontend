import {
  CalendarClock,
  ChevronRight,
  DoorOpen,
  Film,
} from "lucide-react";
import Link from "next/link";
import { ApiRetryButton } from "@/components/api-retry-button";
import {
  getAdminFilms,
  getAdminRooms,
  getAdminSessions,
  type AdminSession,
} from "@/lib/cinema-api";
import { getCurrentTimestamp, loadAdminRecords } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

function formatUpcomingDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Data inválida";
  return `${date.toLocaleDateString("pt-BR")} · ${date.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

export default async function AdminDashboard() {
  const [films, rooms, sessions] = await Promise.all([
    loadAdminRecords(getAdminFilms, "filmes"),
    loadAdminRecords(getAdminRooms, "salas"),
    loadAdminRecords(getAdminSessions, "sessões"),
  ]);
  const now = getCurrentTimestamp();
  const upcomingSessions = sessions.records
    .filter((session) => new Date(session.dataHoraInicio).getTime() >= now)
    .sort(
      (a, b) =>
        new Date(a.dataHoraInicio).getTime() -
        new Date(b.dataHoraInicio).getTime(),
    )
    .slice(0, 5);

  const metrics = [
    { label: "Filmes cadastrados", value: films, href: "/cinema/admin/filmes", icon: Film },
    { label: "Salas cadastradas", value: rooms, href: "/cinema/admin/salas", icon: DoorOpen },
    { label: "Sessões cadastradas", value: sessions, href: "/cinema/admin/sessoes", icon: CalendarClock },
  ];

  return (
    <section className="admin-content">
      <div className="admin-page-heading">
        <div>
          <p className="eyebrow">Cinema · Administração</p>
          <h1>Visão geral</h1>
          <p>Resumo dos registros e atalhos para gerenciar o cinema.</p>
        </div>
      </div>
      {(films.error || rooms.error || sessions.error) && (
        <div className="admin-notice is-error" role="alert">
          <span>
            Não foi possível carregar todos os dados da administração. Confira a
            conexão com o servidor e tente novamente.
          </span>
          <ApiRetryButton />
        </div>
      )}
      <div className="admin-metric-grid">
        {metrics.map(({ label, value, href, icon: Icon }) => (
          <Link className="admin-metric-card" href={href} key={href}>
            <span className="admin-metric-icon"><Icon aria-hidden="true" size={20} /></span>
            <span className="admin-metric-label">{label}</span>
            <strong>{value.error ? "—" : value.records.length}</strong>
            {value.error && <small role="alert">{value.error}</small>}
            <span className="admin-metric-link">Gerenciar <ChevronRight aria-hidden="true" size={15} /></span>
          </Link>
        ))}
      </div>

      <section aria-labelledby="upcoming-title" className="admin-upcoming-panel">
        <div className="admin-section-heading">
          <div>
            <p className="eyebrow">Programação</p>
            <h2 id="upcoming-title">Próximas sessões</h2>
          </div>
          <Link className="admin-text-link" href="/cinema/admin/sessoes">Ver todas</Link>
        </div>
        {sessions.error ? (
          <div className="admin-notice is-error" role="alert">
            Não foi possível consultar as próximas sessões: {sessions.error}
          </div>
        ) : upcomingSessions.length > 0 ? (
          <div className="admin-upcoming-list">
            {upcomingSessions.map((session: AdminSession) => (
              <div className="admin-upcoming-row" key={session.idSessao}>
                <span className="admin-upcoming-date">
                  {formatUpcomingDate(session.dataHoraInicio)}
                </span>
                <span className="admin-cell-strong">
                  {session.filme?.titulo ?? `Filme ${session.filmeId}`}
                </span>
                <span>
                  {session.sala?.nome ?? `Sala ${session.salaId}`}
                  {session.sala?.tipoSala ? ` · ${session.sala.tipoSala}` : ""}
                </span>
                <span className="admin-status-chip">Status {session.status}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="admin-empty-state compact">
            <CalendarClock aria-hidden="true" size={25} />
            <h2>Nenhuma próxima sessão</h2>
            <p>Não há sessões futuras cadastradas na API.</p>
          </div>
        )}
      </section>

      <section aria-label="Atalhos administrativos" className="admin-shortcuts">
        <Link href="/cinema/admin/filmes"><Film aria-hidden="true" size={18} />Gerenciar filmes<ChevronRight aria-hidden="true" size={16} /></Link>
        <Link href="/cinema/admin/salas"><DoorOpen aria-hidden="true" size={18} />Gerenciar salas<ChevronRight aria-hidden="true" size={16} /></Link>
        <Link href="/cinema/admin/sessoes"><CalendarClock aria-hidden="true" size={18} />Gerenciar sessões<ChevronRight aria-hidden="true" size={16} /></Link>
      </section>
    </section>
  );
}

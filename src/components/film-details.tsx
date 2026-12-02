"use client";

import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  MapPin,
  Play,
  Ticket,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { Film, FilmSession } from "@/lib/cinema-api";
import { ApiRetryButton } from "./api-retry-button";
import { CinemaHeader } from "./cinema-header";

type FilmDetailsProps = {
  film: Film;
  sessions: FilmSession[];
  notice: string | null;
  sessionsUnavailable: boolean;
};

const cinemaTimeZone = "America/Sao_Paulo";

function getDateKey(value: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: cinemaTimeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(value));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "";

  return `${part("year")}-${part("month")}-${part("day")}`;
}

function formatSessionTime(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: cinemaTimeZone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatSessionDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: cinemaTimeZone,
    weekday: "short",
    day: "2-digit",
    month: "short",
  }).format(new Date(value));
}

function formatReleaseDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: cinemaTimeZone,
    dateStyle: "long",
  }).format(new Date(value));
}

export function FilmDetails({
  film,
  sessions,
  notice,
  sessionsUnavailable,
}: FilmDetailsProps) {
  const [selectedDate, setSelectedDate] = useState("all");
  const [toast, setToast] = useState("");

  const dates = useMemo(() => {
    const byDate = new Map<string, string>();
    for (const session of sessions) {
      const key = getDateKey(session.startsAt);
      if (!byDate.has(key)) byDate.set(key, session.startsAt);
    }
    return [...byDate.entries()].sort(([first], [second]) =>
      first.localeCompare(second),
    );
  }, [sessions]);

  const visibleSessions = useMemo(
    () =>
      sessions
        .filter(
          (session) =>
            selectedDate === "all" ||
            getDateKey(session.startsAt) === selectedDate,
        )
        .sort(
          (first, second) =>
            new Date(first.startsAt).getTime() -
            new Date(second.startsAt).getTime(),
        ),
    [selectedDate, sessions],
  );

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3200);
  }

  function watchTrailer() {
    if (!film.trailer) {
      showToast("O trailer deste filme ainda não foi cadastrado.");
      return;
    }

    try {
      const trailerUrl = new URL(film.trailer);
      if (!["http:", "https:"].includes(trailerUrl.protocol)) {
        throw new Error("Protocolo não permitido");
      }
      window.open(trailerUrl.toString(), "_blank", "noopener,noreferrer");
    } catch {
      showToast("O link do trailer não é válido.");
    }
  }

  return (
    <main className="cinema-page min-h-screen film-detail-page">
      <CinemaHeader
        onCartClick={() =>
          showToast("O carrinho será desenvolvido em uma próxima página.")
        }
      />

      <div className="film-detail-content">
        <Link className="back-link" href="/cinema#filmes">
          <ArrowLeft aria-hidden="true" size={16} />
          Voltar aos filmes
        </Link>

        <section aria-labelledby="film-title" className="film-overview">
          <div
            aria-label={`Pôster de ${film.title}`}
            className="detail-poster"
            role="img"
            style={{ backgroundImage: `url("${film.image}")` }}
          />

          <div className="film-overview-copy">
            <p className="eyebrow">Em cartaz</p>
            <h1 id="film-title">{film.title}</h1>
            <div className="detail-meta">
              <span
                className={`age-badge ${film.classification === "Livre" ? "age-free" : ""}`}
              >
                {film.classification}
              </span>
              <span>
                <Clock3 aria-hidden="true" size={15} />
                {film.durationMinutes} min
              </span>
              <span>
                <Ticket aria-hidden="true" size={15} />
                {film.genre}
              </span>
            </div>

            <p className="film-synopsis">{film.synopsis}</p>

            <dl className="film-facts">
              <div>
                <dt>Idioma</dt>
                <dd>{film.language}</dd>
              </div>
              {film.releaseDate && (
                <div>
                  <dt>Lançamento</dt>
                  <dd>
                    <CalendarDays aria-hidden="true" size={14} />
                    {formatReleaseDate(film.releaseDate)}
                  </dd>
                </div>
              )}
            </dl>

            <button
              className="button button-primary trailer-button"
              onClick={watchTrailer}
              type="button"
            >
              <Play aria-hidden="true" size={16} />
              Assistir trailer
            </button>
          </div>
        </section>

        <section aria-labelledby="sessions-title" className="sessions-section">
          <div className="sessions-heading">
            <div>
              <p className="eyebrow">Escolha quando assistir</p>
              <h2 id="sessions-title">Sessões do filme</h2>
            </div>
            <span className="session-total">
              {sessions.length} {sessions.length === 1 ? "sessão" : "sessões"}
            </span>
          </div>

          {notice && (
            <div className="connection-notice api-connection-notice" role="status">
              <span>{notice}</span>
              <ApiRetryButton />
            </div>
          )}

          {dates.length > 0 && (
            <div aria-label="Filtrar sessões por data" className="date-tabs">
              <button
                aria-pressed={selectedDate === "all"}
                className={`date-tab ${selectedDate === "all" ? "active" : ""}`}
                onClick={() => setSelectedDate("all")}
                type="button"
              >
                Todas as datas
              </button>
              {dates.map(([date, firstSession]) => (
                <button
                  aria-pressed={selectedDate === date}
                  className={`date-tab ${selectedDate === date ? "active" : ""}`}
                  key={date}
                  onClick={() => setSelectedDate(date)}
                  type="button"
                >
                  {formatSessionDate(firstSession)}
                </button>
              ))}
            </div>
          )}

          {visibleSessions.length > 0 ? (
            <div className="session-grid">
              {visibleSessions.map((session) => (
                <button
                  className="session-card"
                  key={session.id}
                  onClick={() =>
                    showToast(
                      "A escolha de assentos será disponibilizada em uma próxima etapa.",
                    )
                  }
                  type="button"
                >
                  <span className="session-card-top">
                    <span className="session-time">
                      {formatSessionTime(session.startsAt)}
                    </span>
                    <span className="room-type">{session.roomType}</span>
                  </span>
                  <span className="session-room">
                    <MapPin aria-hidden="true" size={15} />
                    {session.roomName}
                  </span>
                  <span className="session-card-bottom">
                    Capacidade total: {session.roomCapacity} lugares
                  </span>
                  <span className="session-status">
                    Status informado: {session.status}
                  </span>
                  <span className="session-price">Preço não informado</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="sessions-empty">
              <CalendarDays aria-hidden="true" size={25} />
              <h3>
                {sessionsUnavailable
                  ? "Sessões indisponíveis"
                  : sessions.length === 0
                  ? "Nenhuma sessão cadastrada"
                  : "Nenhuma sessão nesta data"}
              </h3>
              <p>
                {sessionsUnavailable
                  ? "Não foi possível carregar as sessões neste momento."
                  : sessions.length === 0
                  ? "As próximas sessões aparecerão aqui quando forem cadastradas."
                  : "Escolha outra data para ver os horários disponíveis."}
              </p>
            </div>
          )}

          {sessions.length > 0 && (
            <p className="sessions-disclaimer">
              A capacidade é total da sala. A API ainda não informa a quantidade
              de assentos disponíveis nem os preços; o status é exibido conforme
              cadastrado.
            </p>
          )}
        </section>
      </div>

      <footer className="page-footer">
        <span>20262M-prj5-cinema</span>
        <span>Uma boa história merece a tela grande.</span>
      </footer>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </main>
  );
}

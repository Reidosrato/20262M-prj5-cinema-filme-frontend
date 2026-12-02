"use client";

import { Check, QrCode } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { ApiReserva, ApiTicket } from "@/lib/ingresso-api";
import { CinemaHeader } from "./cinema-header";

type ConfirmedSummary = {
  filmeTitulo?: string;
  salaNome?: string;
  salaTipo?: string;
  startsAt?: string;
  total?: number;
  vinculos?: Array<{
    assentoId: number;
    code: string;
    precoDescricao: string;
  }>;
};

export function OrderConfirmed({
  reserva,
  tickets,
}: {
  reserva: ApiReserva;
  tickets: ApiTicket[];
}) {
  const [summary, setSummary] = useState<ConfirmedSummary | null>(null);

  useEffect(() => {
    const raw = window.sessionStorage.getItem("cinema_ingresso_confirmed");
    if (raw) {
      setSummary(JSON.parse(raw) as ConfirmedSummary);
    }
  }, []);

  const seatBadges =
    summary?.vinculos?.map((v) => v.code) ??
    tickets.map((t) => `#${t.assento_reserva?.assento_id ?? t.ticket_id}`);

  const firstTicket = tickets[0];
  const pedidoCodigo = firstTicket?.ticket_codigo ?? `PED-${reserva.reserva_id}`;
  const precoLabel =
    firstTicket?.preco?.preco_descricao ??
    summary?.vinculos?.[0]?.precoDescricao ??
    `PRC-${firstTicket?.preco_id ?? 1}`;

  return (
    <main className="cinema-page min-h-screen">
      <CinemaHeader />

      <div className="film-detail-content" style={{ textAlign: "center" }}>
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: "999px",
            background: "#dce5e1",
            color: "#123c36",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: "0.75rem",
          }}
        >
          <Check aria-hidden="true" size={24} />
        </div>

        <h1 style={{ marginBottom: "0.35rem" }}>Pedido confirmado</h1>
        <p className="film-synopsis" style={{ marginTop: 0 }}>
          Seu ingresso foi reservado com sucesso. Apresente o QR code na entrada.
        </p>

        <div className="ticket-confirmed-card" style={{ textAlign: "left" }}>
          <div className="ticket-confirmed-top">
            <div>
              <strong style={{ fontSize: "1.1rem", display: "block" }}>
                {summary?.filmeTitulo ?? `Sessão #${reserva.sessao_id}`}
              </strong>
              <span style={{ fontSize: "0.82rem", color: "#b8cdc9" }}>
                {summary?.salaNome ?? "Sala"} — {summary?.salaTipo ?? "2D"}
              </span>
            </div>
            <span
              style={{
                background: "#dce5e1",
                color: "#123c36",
                fontSize: "0.75rem",
                fontWeight: 700,
                padding: "0.25rem 0.65rem",
                borderRadius: 6,
              }}
            >
              Confirmado
            </span>
          </div>

          <div className="ticket-confirmed-body">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: "1rem",
                flexWrap: "wrap",
              }}
            >
              <div>
                <span
                  style={{
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    letterSpacing: "0.08em",
                    color: "#8c918d",
                    display: "block",
                  }}
                >
                  DATA &amp; HORA
                </span>
                <strong style={{ fontSize: "1.05rem" }}>
                  {summary?.startsAt
                    ? new Intl.DateTimeFormat("pt-BR", {
                        timeZone: "America/Sao_Paulo",
                        weekday: "short",
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      }).format(new Date(summary.startsAt))
                    : `Sessão #${reserva.sessao_id}`}
                </strong>
              </div>

              <div>
                <span
                  style={{
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    letterSpacing: "0.08em",
                    color: "#8c918d",
                    display: "block",
                    marginBottom: "0.35rem",
                  }}
                >
                  ASSENTOS
                </span>
                <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                  {seatBadges.map((code) => (
                    <span className="seat-code-badge soft" key={code}>
                      {code}
                    </span>
                  ))}
                </div>
              </div>

              <div style={{ textAlign: "center" }}>
                <div
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: 10,
                    background: "#dce5e1",
                    color: "#123c36",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <QrCode aria-hidden="true" size={40} />
                </div>
                <span
                  style={{
                    fontSize: "0.68rem",
                    color: "#7c827e",
                    display: "block",
                    marginTop: "0.25rem",
                  }}
                >
                  QR Ingresso
                </span>
              </div>
            </div>

            <div className="ticket-meta-grid">
              <div>
                <span style={{ color: "#8c918d", display: "block" }}>pedido_id</span>
                <strong>{pedidoCodigo}</strong>
              </div>
              <div>
                <span style={{ color: "#8c918d", display: "block" }}>reserva_id</span>
                <strong>RSV-{reserva.reserva_id}</strong>
              </div>
              <div>
                <span style={{ color: "#8c918d", display: "block" }}>sessao_id</span>
                <strong>sc{reserva.sessao_id}</strong>
              </div>
              <div>
                <span style={{ color: "#8c918d", display: "block" }}>preco_id</span>
                <strong>{precoLabel}</strong>
              </div>
              <div>
                <span style={{ color: "#8c918d", display: "block" }}>total_pago</span>
                <strong>
                  R$ {(summary?.total ?? 0).toFixed(2).replace(".", ",")}
                </strong>
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            maxWidth: 640,
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "1rem",
          }}
        >
          <Link
            className="button"
            href="/#filmes"
            style={{
              justifyContent: "center",
              border: "1px solid #d96b43",
              color: "#d96b43",
              background: "#ffffff",
            }}
          >
            Ver Meus Pedidos
          </Link>
          <Link
            className="button button-primary"
            href="/"
            style={{ justifyContent: "center" }}
          >
            Voltar ao Início
          </Link>
        </div>
      </div>
    </main>
  );
}
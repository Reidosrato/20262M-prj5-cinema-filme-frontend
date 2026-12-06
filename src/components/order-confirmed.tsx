"use client";

import { CheckCircle2, QrCode, Ticket } from "lucide-react";
import { useEffect, useState } from "react";
import {
  foodKey,
  formatBRL,
  formatSessionDate,
  formatSessionTime,
  ingressoRoutes,
  ingressoStorage,
  type PedidoState,
} from "@/lib/ingresso-shared";
import { CheckoutStepper } from "./checkout-stepper";
import { CinemaHeader } from "./cinema-header";

export function OrderConfirmed() {
  const [pedido, setPedido] = useState<PedidoState | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- leitura única do sessionStorage
    setPedido(ingressoStorage.getPedido());
    setLoaded(true);
  }, []);

  const ingresso = pedido?.ingresso ?? null;
  const alimentacao = pedido?.alimentacao ?? [];

  const seatByVinculo = new Map(
    (ingresso?.vinculos ?? []).map((v) => [
      v.assentoReservaId,
      ingresso?.items.find((i) => i.assentoId === v.assentoId),
    ]),
  );

  return (
    <main className="cinema-page ingresso-page min-h-screen">
      <CinemaHeader />
      {ingresso && <CheckoutStepper currentStep={6} />}

      <div className="checkout-content narrow">
        {!loaded ? null : !pedido ? (
          <div className="checkout-empty">
            <Ticket aria-hidden="true" size={26} />
            <h2>Nenhum pedido recente</h2>
            <p>Os dados do último pedido não estão mais disponíveis nesta aba.</p>
            <a className="button button-primary" href={ingressoRoutes.catalogo}>
              Ver filmes
            </a>
          </div>
        ) : (
          <>
            <div className="confirm-hero">
              <span className="confirm-icon">
                <CheckCircle2 aria-hidden="true" size={40} />
              </span>
              <h1>Pedido confirmado</h1>
              <p>
                {ingresso
                  ? "Seu ingresso foi reservado com sucesso. Apresente o código na entrada."
                  : "Seu pedido foi enviado para a bomboniere. Apresente-o no balcão."}
              </p>
            </div>

            <article className="ticket-card" aria-labelledby="ticket-title">
              <header className="ticket-card-header">
                <div>
                  <h2 id="ticket-title">
                    {ingresso ? ingresso.filmeTitulo : "Retirada de alimentação"}
                  </h2>
                  <p>
                    {ingresso
                      ? `${ingresso.salaNome} · ${ingresso.salaTipo}`
                      : "Balcão da bomboniere"}
                  </p>
                </div>
                <span className="status-chip">Confirmado</span>
              </header>

              {ingresso && (
                <div className="ticket-card-body">
                  <div>
                    <p className="ticket-label">Data &amp; Hora</p>
                    <p className="ticket-value">{formatSessionDate(ingresso.startsAt)}</p>
                    <p className="ticket-value big mono">{formatSessionTime(ingresso.startsAt)}</p>
                  </div>
                  <div>
                    <p className="ticket-label">Assentos</p>
                    <div className="seat-chips">
                      {ingresso.items.map((item) => (
                        <span className="seat-code-badge soft" key={item.assentoId}>
                          {item.code}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div
                    aria-hidden="true"
                    className="qr-placeholder"
                    style={{ width: 96, height: 96 }}
                  >
                    <QrCode size={56} />
                  </div>
                </div>
              )}

              <div className="ticket-codes">
                {ingresso && (
                  <div>
                    <p className="ticket-label">Reserva</p>
                    <p className="ticket-value mono">#{ingresso.reservaId}</p>
                  </div>
                )}
                {pedido.pedidoAlimentacaoId && (
                  <div>
                    <p className="ticket-label">Pedido alimentação</p>
                    <p className="ticket-value mono">#{pedido.pedidoAlimentacaoId}</p>
                  </div>
                )}
                <div>
                  <p className="ticket-label">Pagamento</p>
                  <p className="ticket-value">{pedido.formaPagamento}</p>
                </div>
                <div>
                  <p className="ticket-label">Total pago</p>
                  <p className="ticket-value mono">{formatBRL(pedido.total)}</p>
                </div>
              </div>

              {ingresso && (
                <div className="ticket-list">
                  <p className="ticket-label">Tickets emitidos</p>
                  {ingresso.tickets.map((ticket) => {
                    const item = seatByVinculo.get(ticket.assentoReservaId);
                    return (
                      <div className="ticket-line" key={ticket.ticketId}>
                        <div>
                          <span className="seat-code-badge soft">{item?.code ?? "—"}</span>
                          <span>{item?.precoDescricao}</span>
                        </div>
                        <strong className="mono">{ticket.codigo}</strong>
                      </div>
                    );
                  })}
                </div>
              )}

              {alimentacao.length > 0 && (
                <div className="ticket-list">
                  <p className="ticket-label">Alimentação</p>
                  {alimentacao.map((item) => (
                    <div className="ticket-line" key={foodKey(item)}>
                      <span>
                        {item.quantity}× {item.name}
                      </span>
                      <strong className="mono">{formatBRL(item.price * item.quantity)}</strong>
                    </div>
                  ))}
                </div>
              )}
            </article>

            <div className="confirm-actions">
              {ingresso ? (
                <a className="button button-secondary" href={ingressoRoutes.filme(ingresso.filmeId)}>
                  Ver outras sessões
                </a>
              ) : (
                <a className="button button-secondary" href={ingressoRoutes.alimentacao}>
                  Comprar mais itens
                </a>
              )}
              <a className="button button-primary" href={ingressoRoutes.catalogo}>
                Voltar ao Início
              </a>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

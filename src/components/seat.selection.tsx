"use client";

import { ArrowLeft, Armchair } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  cartTotal,
  formatBRL,
  formatSessionDate,
  formatSessionTime,
  ingressoRoutes,
  ingressoStorage,
  seatCode,
  seatColumns,
  type CartItem,
  type PrecoOption,
  type SessionInfo,
} from "@/lib/ingresso-shared";
import { CheckoutStepper } from "./checkout-stepper";
import { CinemaHeader } from "./cinema-header";

const MAX_ASSENTOS = 10;

type SeatSelectionProps = {
  session: SessionInfo;
  assentos: Array<{ assentoId: number; occupied: boolean }>;
  precos: PrecoOption[];
};

export function SeatSelection({ session, assentos, precos }: SeatSelectionProps) {
  const [selected, setSelected] = useState<Record<number, number>>({});
  const [toast, setToast] = useState("");

  const columns = seatColumns(assentos.length);
  const seats = useMemo(
    () =>
      assentos.map((seat, index) => ({
        ...seat,
        ...seatCode(index, columns),
      })),
    [assentos, columns],
  );

  const rows = useMemo(() => {
    const grouped = new Map<string, typeof seats>();
    for (const seat of seats) {
      const row = grouped.get(seat.row) ?? [];
      row.push(seat);
      grouped.set(seat.row, row);
    }
    return [...grouped.entries()];
  }, [seats]);

  const defaultPreco = precos[0];

  // Ao voltar do carrinho, recupera a seleção feita para a mesma sessão.
  useEffect(() => {
    const cart = ingressoStorage.getCart();
    if (!cart || cart.sessaoId !== session.sessaoId) return;
    const livres = new Set(seats.filter((s) => !s.occupied).map((s) => s.assentoId));
    const precoIds = new Set(precos.map((p) => p.precoId));
    const restored: Record<number, number> = {};
    for (const item of cart.items) {
      if (livres.has(item.assentoId) && precoIds.has(item.precoId)) {
        restored[item.assentoId] = item.precoId;
      }
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- leitura única do sessionStorage
    setSelected(restored);
  }, [precos, seats, session.sessaoId]);

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3200);
  }

  function toggleSeat(assentoId: number) {
    if (!defaultPreco) return;
    setSelected((prev) => {
      const next = { ...prev };
      if (next[assentoId]) {
        delete next[assentoId];
        return next;
      }
      if (Object.keys(next).length >= MAX_ASSENTOS) {
        showToast(`É possível selecionar no máximo ${MAX_ASSENTOS} assentos por pedido.`);
        return prev;
      }
      next[assentoId] = defaultPreco.precoId;
      return next;
    });
  }

  function changePreco(assentoId: number, precoId: number) {
    setSelected((prev) => ({ ...prev, [assentoId]: precoId }));
  }

  const items: CartItem[] = useMemo(
    () =>
      seats
        .filter((seat) => selected[seat.assentoId])
        .map((seat) => {
          const preco =
            precos.find((p) => p.precoId === selected[seat.assentoId]) ?? defaultPreco;
          return {
            assentoId: seat.assentoId,
            code: seat.code,
            precoId: preco.precoId,
            precoDescricao: preco.descricao,
            valor: preco.valor,
          };
        }),
    [defaultPreco, precos, seats, selected],
  );

  const total = cartTotal(items);

  function continueTo(destination: string) {
    if (items.length === 0) return;
    ingressoStorage.setCart({ ...session, items });
    ingressoStorage.clearReserva();
    window.location.assign(destination);
  }

  const freeCount = seats.filter((seat) => !seat.occupied).length;

  return (
    <main className="cinema-page ingresso-page min-h-screen">
      <CinemaHeader />
      <CheckoutStepper currentStep={2} />

      <div className="seats-layout">
        <div className="seats-main">
          <a className="back-link" href={ingressoRoutes.filme(session.filmeId)}>
            <ArrowLeft aria-hidden="true" size={16} />
            Voltar às sessões
          </a>

          <div className="ingresso-heading">
            <h1>Selecionar Assentos</h1>
            <p>
              {session.filmeTitulo} · {session.salaNome} ·{" "}
              {formatSessionDate(session.startsAt)} às{" "}
              {formatSessionTime(session.startsAt)}
            </p>
          </div>

          {seats.length === 0 ? (
            <div className="checkout-empty">
              <Armchair aria-hidden="true" size={26} />
              <h2>Nenhum assento cadastrado</h2>
              <p>Esta sala ainda não possui assentos cadastrados no sistema.</p>
            </div>
          ) : (
            <>
              <div className="screen-bar-wrap">
                <div className="screen-bar" />
                <span className="screen-label">TELA</span>
              </div>

              <div aria-label="Mapa de assentos" className="seat-matrix" role="group">
                {rows.map(([row, rowSeats]) => (
                  <div className="seat-row" key={row}>
                    <span className="seat-row-label">{row}</span>
                    {rowSeats.map((seat) => {
                      const isSelected = Boolean(selected[seat.assentoId]);
                      return (
                        <button
                          aria-label={`Assento ${seat.code}${seat.occupied ? ", ocupado" : ""}`}
                          aria-pressed={isSelected}
                          className={`seat-cell ${isSelected ? "selected" : ""} ${seat.occupied ? "occupied" : ""}`}
                          disabled={seat.occupied || !defaultPreco}
                          key={seat.assentoId}
                          onClick={() => toggleSeat(seat.assentoId)}
                          title={seat.code}
                          type="button"
                        />
                      );
                    })}
                  </div>
                ))}
              </div>

              <div className="seat-legend">
                <span className="seat-legend-item">
                  <span className="seat-cell" />
                  Disponível ({freeCount})
                </span>
                <span className="seat-legend-item">
                  <span className="seat-cell selected" />
                  Selecionado
                </span>
                <span className="seat-legend-item">
                  <span className="seat-cell occupied" />
                  Ocupado
                </span>
              </div>
            </>
          )}
        </div>

        <aside aria-labelledby="seats-summary-title" className="seats-sidebar">
          <div className="seats-sidebar-header">
            <h2 id="seats-summary-title">Resumo da Reserva</h2>
            <p>
              {session.salaTipo} · {seats.length} assentos
            </p>
          </div>

          <div className="seats-sidebar-body">
            <p className="sidebar-label">Preços por tipo</p>
            {precos.length === 0 ? (
              <p className="sidebar-empty">
                Nenhum preço vigente cadastrado. A compra fica indisponível até que
                um preço seja cadastrado.
              </p>
            ) : (
              <div className="price-box">
                {precos.map((preco) => (
                  <div className="price-box-row" key={preco.precoId}>
                    <span>{preco.descricao}</span>
                    <strong className="mono">{formatBRL(preco.valor)}</strong>
                  </div>
                ))}
              </div>
            )}

            {items.length === 0 ? (
              <p className="sidebar-empty">Clique nos assentos para selecioná-los</p>
            ) : (
              items.map((item) => (
                <div className="selected-seat-card" key={item.assentoId}>
                  <div>
                    <span className="seat-code-badge">{item.code}</span>
                    {precos.length > 1 ? (
                      <select
                        aria-label={`Tipo de ingresso do assento ${item.code}`}
                        className="ticket-type-select"
                        onChange={(event) =>
                          changePreco(item.assentoId, Number(event.target.value))
                        }
                        value={item.precoId}
                      >
                        {precos.map((preco) => (
                          <option key={preco.precoId} value={preco.precoId}>
                            {preco.descricao}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span>{item.precoDescricao}</span>
                    )}
                  </div>
                  <strong className="mono">{formatBRL(item.valor)}</strong>
                </div>
              ))
            )}
          </div>

          <div className="seats-sidebar-footer">
            <div className="summary-row">
              <strong>Total Ingressos</strong>
              <strong className="mono">{formatBRL(total)}</strong>
            </div>
            <button
              className="button button-primary button-block"
              disabled={items.length === 0}
              onClick={() => continueTo(ingressoRoutes.alimentacao)}
              type="button"
            >
              Continuar para Alimentação →
            </button>
            {items.length > 0 && (
              <button
                className="text-button"
                onClick={() => continueTo(ingressoRoutes.carrinho)}
                type="button"
              >
                Ir direto para o Carrinho →
              </button>
            )}
          </div>
        </aside>
      </div>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </main>
  );
}

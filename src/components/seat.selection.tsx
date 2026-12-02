"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { ApiAssento, ApiPreco } from "@/lib/ingresso-api";
import { CheckoutStepper } from "./checkout-stepper";
import { CinemaHeader } from "./cinema-header";

type SeatItem = ApiAssento & { occupied: boolean };

type SeatSelectionProps = {
  sessaoId: number;
  salaId: number;
  filmeTitulo: string;
  salaNome: string;
  salaTipo: string;
  startsAt: string;
  posterUrl: string;
  assentos: SeatItem[];
  precos: ApiPreco[];
};

const ROWS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];
const COLS = Array.from({ length: 20 }, (_, i) => i + 1);

function formatSeatCode(index: number) {
  const row = ROWS[Math.floor(index / 20)] ?? "A";
  const col = (index % 20) + 1;
  return `${row}${col}`;
}

function isAccessiblePosition(row: string, col: number) {
  return row === "A" && (col === 1 || col === 2 || col === 19 || col === 20);
}

export function SeatSelection({
  sessaoId,
  salaId,
  filmeTitulo,
  salaNome,
  salaTipo,
  startsAt,
  posterUrl,
  assentos,
  precos,
}: SeatSelectionProps) {
  const router = useRouter();
  const [selectedMap, setSelectedMap] = useState<Record<number, number>>({});

  const fallbackPrecos: ApiPreco[] = useMemo(
    () =>
      precos.length > 0
        ? precos
        : [
            {
              preco_id: 1,
              preco_descricao: "Inteira",
              preco_valor: 55,
              preco_valor_final: 55,
              preco_status: 1,
            },
            {
              preco_id: 2,
              preco_descricao: "Meia-entrada",
              preco_valor: 27.5,
              preco_valor_final: 27.5,
              preco_status: 1,
            },
          ],
    [precos],
  );

  const defaultPreco = fallbackPrecos[0];

  const mappedSeats = useMemo(() => {
    const source =
      assentos.length > 0
        ? assentos
        : Array.from({ length: 200 }, (_, i) => ({
            assento_id: i + 1,
            sala_id: salaId,
            occupied: false,
          }));

    return source.slice(0, 200).map((seat, idx) => ({
      ...seat,
      code: formatSeatCode(idx),
      row: ROWS[Math.floor(idx / 20)] ?? "A",
      col: (idx % 20) + 1,
    }));
  }, [assentos, salaId]);

  function toggleSeat(seatId: number, occupied: boolean) {
    if (occupied) return;
    setSelectedMap((prev) => {
      const next = { ...prev };
      if (next[seatId]) {
        delete next[seatId];
      } else {
        next[seatId] = defaultPreco.preco_id;
      }
      return next;
    });
  }

  function toggleTicketType(seatId: number) {
    if (fallbackPrecos.length < 2) return;
    setSelectedMap((prev) => {
      const currentPrecoId = prev[seatId];
      const nextPreco =
        fallbackPrecos.find((p) => p.preco_id !== currentPrecoId) ??
        fallbackPrecos[0];
      return { ...prev, [seatId]: nextPreco.preco_id };
    });
  }

  const selectedList = useMemo(() => {
    return Object.entries(selectedMap).map(([idStr, precoId]) => {
      const assentoId = Number(idStr);
      const seat = mappedSeats.find((s) => s.assento_id === assentoId);
      const preco =
        fallbackPrecos.find((p) => p.preco_id === precoId) ?? defaultPreco;
      return {
        assentoId,
        code: seat?.code ?? `#${assentoId}`,
        precoId: preco.preco_id,
        precoDescricao: preco.preco_descricao,
        valor: Number(preco.preco_valor_final),
      };
    });
  }, [selectedMap, mappedSeats, fallbackPrecos, defaultPreco]);

  const total = selectedList.reduce((acc, item) => acc + item.valor, 0);

  function persistAndNavigate(destination: "/alimentacao" | "/carrinho") {
    if (selectedList.length === 0) {
      if (destination === "/carrinho") router.push("/carrinho");
      return;
    }

    window.sessionStorage.setItem(
      "cinema_ingresso_cart",
      JSON.stringify({
        sessaoId,
        salaId,
        filmeTitulo,
        salaNome,
        salaTipo,
        startsAt,
        posterUrl,
        precos: fallbackPrecos,
        items: selectedList,
      }),
    );
    router.push(destination);
  }

  const formattedSessionLabel = startsAt
    ? new Intl.DateTimeFormat("pt-BR", {
        timeZone: "America/Sao_Paulo",
        weekday: "short",
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(startsAt))
    : "";

  return (
    <main className="cinema-page min-h-screen">
      <CinemaHeader onCartClick={() => persistAndNavigate("/carrinho")} />
      <CheckoutStepper currentStep={2} />

      <div className="seats-layout">
        <div className="seats-main">
          <Link className="back-link" href="/#filmes">
            <ArrowLeft aria-hidden="true" size={16} />
            Voltar
          </Link>

          <h1 style={{ marginBottom: "0.25rem" }}>Selecionar Assentos</h1>
          <p className="film-synopsis" style={{ marginTop: 0 }}>
            {filmeTitulo} · {salaNome} — {salaTipo}
            {formattedSessionLabel ? ` · ${formattedSessionLabel}` : ""}
          </p>

          <div className="screen-bar-wrap">
            <div className="screen-bar" />
            <span className="screen-label">TELA</span>
          </div>

          <div aria-label="Mapa de assentos" className="seat-matrix">
            {ROWS.map((row, rowIndex) => (
              <div className="seat-row" key={row}>
                <span className="seat-row-label">{row}</span>
                {COLS.map((col) => {
                  const seat = mappedSeats[rowIndex * 20 + (col - 1)];
                  if (!seat) return null;
                  const isSelected = Boolean(selectedMap[seat.assento_id]);
                  const accessible = isAccessiblePosition(row, col);

                  return (
                    <button
                      aria-label={`Assento ${seat.code}`}
                      aria-pressed={isSelected}
                      className={`seat-cell ${accessible ? "accessible" : ""} ${
                        isSelected ? "selected" : ""
                      } ${seat.occupied ? "occupied" : ""}`}
                      disabled={seat.occupied}
                      key={seat.assento_id}
                      onClick={() => toggleSeat(seat.assento_id, seat.occupied)}
                      type="button"
                    >
                      {accessible && !seat.occupied && !isSelected ? "A" : ""}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="seat-legend">
            <span className="seat-legend-item">
              <span className="seat-cell" style={{ width: 16, height: 16 }} />
              Disponível
            </span>
            <span className="seat-legend-item">
              <span
                className="seat-cell selected"
                style={{ width: 16, height: 16 }}
              />
              Selecionado
            </span>
            <span className="seat-legend-item">
              <span
                className="seat-cell occupied"
                style={{ width: 16, height: 16 }}
              />
              Ocupado
            </span>
            <span className="seat-legend-item">
              <span
                className="seat-cell accessible"
                style={{ width: 16, height: 16 }}
              />
              Acessível
            </span>
          </div>
        </div>

        <aside className="seats-sidebar">
          <div>
            <div className="seats-sidebar-header">
              <h2>Resumo da Reserva</h2>
              <p>
                {salaTipo} · Cap. {mappedSeats.length}
              </p>
            </div>

            <div className="seats-sidebar-body">
              <p
                style={{
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  color: "#7c827e",
                  margin: 0,
                }}
              >
                PREÇOS POR TIPO
              </p>

              <div className="price-box">
                {fallbackPrecos.map((preco) => (
                  <div className="price-box-row" key={preco.preco_id}>
                    <span>{preco.preco_descricao}</span>
                    <strong>
                      R$ {Number(preco.preco_valor_final).toFixed(2).replace(".", ",")}
                    </strong>
                  </div>
                ))}
              </div>

              {selectedList.length === 0 ? (
                <p
                  style={{
                    textAlign: "center",
                    color: "#8c918d",
                    fontSize: "0.86rem",
                    marginTop: "2.5rem",
                  }}
                >
                  Clique nos assentos para selecioná-los
                </p>
              ) : (
                <div>
                  {selectedList.map((item) => (
                    <div className="selected-seat-card" key={item.assentoId}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.5rem",
                        }}
                      >
                        <span className="seat-code-badge">{item.code}</span>
                        <button
                          className="date-tab"
                          onClick={() => toggleTicketType(item.assentoId)}
                          style={{ padding: "0.2rem 0.55rem", fontSize: "0.76rem" }}
                          title="Clique para alternar Inteira / Meia-entrada"
                          type="button"
                        >
                          {item.precoDescricao}
                        </button>
                      </div>
                      <strong>
                        R$ {item.valor.toFixed(2).replace(".", ",")}
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="seats-sidebar-footer">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "1rem",
              }}
            >
              <span style={{ fontWeight: 600 }}>Total Ingressos</span>
              <strong style={{ fontSize: "1.15rem" }}>
                R$ {total.toFixed(2).replace(".", ",")}
              </strong>
            </div>

            <button
              className="button button-primary"
              disabled={selectedList.length === 0}
              onClick={() => persistAndNavigate("/alimentacao")}
              style={{
                width: "100%",
                justifyContent: "center",
                opacity: selectedList.length === 0 ? 0.5 : 1,
              }}
              type="button"
            >
              Continuar para Alimentação →
            </button>

            {selectedList.length > 0 && (
              <button
                className="back-link"
                onClick={() => persistAndNavigate("/carrinho")}
                style={{
                  width: "100%",
                  justifyContent: "center",
                  marginTop: "0.65rem",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                }}
                type="button"
              >
                Ir direto para o Carrinho →
              </button>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
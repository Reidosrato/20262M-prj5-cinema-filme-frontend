"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { reservarAssentos, type ApiPreco } from "@/lib/ingresso-api";
import { CheckoutStepper } from "./checkout-stepper";
import { CinemaHeader } from "./cinema-header";

type CartItem = {
  assentoId: number;
  code: string;
  precoId: number;
  precoDescricao: string;
  valor: number;
};

type CartState = {
  sessaoId: number;
  salaId: number;
  filmeTitulo: string;
  salaNome: string;
  salaTipo: string;
  startsAt: string;
  posterUrl: string;
  precos: ApiPreco[];
  items: CartItem[];
};

export function CartPage() {
  const router = useRouter();
  const [cart, setCart] = useState<CartState | null>(null);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const raw = window.sessionStorage.getItem("cinema_ingresso_cart");
    if (raw) {
      setCart(JSON.parse(raw) as CartState);
    }
  }, []);

  const total =
    cart?.items.reduce((acc, item) => acc + Number(item.valor ?? 0), 0) ?? 0;

  function handleCheckout() {
    if (!cart || cart.items.length === 0) return;
    setError("");

    startTransition(async () => {
      try {
        const result = await reservarAssentos(
          cart.sessaoId,
          cart.items.map((item) => ({
            assentoId: item.assentoId,
            precoId: item.precoId,
          })),
        );

        const vinculosComDetalhes = result.vinculos.map((v) => {
          const original = cart.items.find((i) => i.assentoId === v.assentoId);
          return {
            ...v,
            code: original?.code ?? `#${v.assentoId}`,
            precoDescricao: original?.precoDescricao ?? "Inteira",
            valor: original?.valor ?? 0,
          };
        });

        window.sessionStorage.setItem(
          "cinema_ingresso_reserva",
          JSON.stringify({
            ...cart,
            reservaId: result.reservaId,
            vinculos: vinculosComDetalhes,
          }),
        );

        router.push(`/pagamento?reservaId=${result.reservaId}`);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Não foi possível gerar a reserva.",
        );
      }
    });
  }

  return (
    <main className="cinema-page min-h-screen">
      <CinemaHeader onCartClick={() => router.push("/carrinho")} />
      <CheckoutStepper currentStep={4} />

      <div className="film-detail-content">
        <Link className="back-link" href="/#filmes">
          <ArrowLeft aria-hidden="true" size={16} />
          Voltar
        </Link>

        <h1>Resumo do Pedido</h1>

        {!cart || cart.items.length === 0 ? (
          <div className="checkout-card" style={{ marginTop: "1.5rem" }}>
            <h3>Nenhum ingresso selecionado</h3>
            <p>Escolha uma sessão e selecione seus assentos para continuar.</p>
          </div>
        ) : (
          <div className="checkout-grid">
            <div style={{ display: "grid", gap: "1.25rem" }}>
              <div className="checkout-card">
                <h3>Sessão</h3>
                <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                  {cart.posterUrl && (
                    <img
                      alt={cart.filmeTitulo}
                      src={cart.posterUrl}
                      style={{
                        width: 68,
                        height: 94,
                        objectFit: "cover",
                        borderRadius: 8,
                      }}
                    />
                  )}
                  <div>
                    <strong style={{ fontSize: "1.08rem", display: "block" }}>
                      {cart.filmeTitulo}
                    </strong>
                    <span
                      style={{
                        fontSize: "0.85rem",
                        color: "#686e6a",
                        display: "block",
                        margin: "0.2rem 0 0.5rem",
                      }}
                    >
                      {cart.salaNome} — {cart.salaTipo}
                    </span>
                    <span className="room-type">{cart.salaTipo}</span>
                  </div>
                </div>
              </div>

              <div className="checkout-card">
                <h3>Ingressos</h3>
                <div style={{ display: "grid", gap: "0.75rem" }}>
                  {cart.items.map((item) => (
                    <div
                      key={item.assentoId}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        paddingBottom: "0.65rem",
                        borderBottom: "1px solid #f0ece3",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.75rem",
                        }}
                      >
                        <span className="seat-code-badge soft">{item.code}</span>
                        <span>{item.precoDescricao}</span>
                      </div>
                      <strong>
                        R$ {item.valor.toFixed(2).replace(".", ",")}
                      </strong>
                    </div>
                  ))}
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginTop: "1rem",
                    fontWeight: 700,
                  }}
                >
                  <span>Subtotal ingressos</span>
                  <span>R$ {total.toFixed(2).replace(".", ",")}</span>
                </div>
              </div>
            </div>

            <aside className="checkout-card">
              <h3>Total do Pedido</h3>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  color: "#686e6a",
                  fontSize: "0.9rem",
                  paddingBottom: "0.85rem",
                  borderBottom: "1px solid #ece7dc",
                }}
              >
                <span>Ingressos ({cart.items.length})</span>
                <span>R$ {total.toFixed(2).replace(".", ",")}</span>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  margin: "1.1rem 0 1.25rem",
                }}
              >
                <strong style={{ fontSize: "1.05rem" }}>Total</strong>
                <strong style={{ fontSize: "1.25rem", color: "#d96b43" }}>
                  R$ {total.toFixed(2).replace(".", ",")}
                </strong>
              </div>

              {error && (
                <p
                  className="field-error"
                  role="alert"
                  style={{ marginBottom: "0.75rem" }}
                >
                  {error}
                </p>
              )}

              <button
                className="button button-primary"
                disabled={isPending}
                onClick={handleCheckout}
                style={{ width: "100%", justifyContent: "center" }}
                type="button"
              >
                {isPending ? "Gerando reserva..." : "Finalizar Pedido →"}
              </button>

              <p
                style={{
                  textAlign: "center",
                  fontSize: "0.76rem",
                  color: "#8c918d",
                  margin: "0.65rem 0 0",
                }}
              >
                Reserva ID será gerada no checkout
              </p>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
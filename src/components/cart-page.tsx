"use client";

import { ArrowLeft, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { cancelarReservaAction, reservarIngressosAction } from "@/app/ingresso-actions";
import {
  cartTotal,
  foodKey,
  foodTotal,
  formatBRL,
  formatSessionDate,
  formatSessionTime,
  ingressoRoutes,
  ingressoStorage,
  updateFoodItem,
  type CartState,
  type FoodCartItem,
} from "@/lib/ingresso-shared";
import { CheckoutStepper } from "./checkout-stepper";
import { CinemaHeader } from "./cinema-header";

export function CartPage() {
  const [cart, setCart] = useState<CartState | null>(null);
  const [food, setFood] = useState<FoodCartItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- leitura única do sessionStorage
    setCart(ingressoStorage.getCart());
    setFood(ingressoStorage.getFood());
    setLoaded(true);
  }, []);

  function removeTicket(assentoId: number) {
    if (!cart) return;
    const next = { ...cart, items: cart.items.filter((i) => i.assentoId !== assentoId) };
    if (next.items.length === 0) {
      setCart(null);
      ingressoStorage.clearCart();
    } else {
      setCart(next);
      ingressoStorage.setCart(next);
    }
  }

  function adjustFood(item: FoodCartItem, delta: number) {
    const next = updateFoodItem(food, item, delta);
    setFood(next);
    ingressoStorage.setFood(next);
  }

  const hasTickets = Boolean(cart && cart.items.length > 0);
  const hasFood = food.length > 0;
  const ticketsSubtotal = cart ? cartTotal(cart.items) : 0;
  const foodSubtotal = foodTotal(food);
  const total = ticketsSubtotal + foodSubtotal;

  function handleCheckout() {
    if (!hasTickets && !hasFood) return;
    setError("");

    startTransition(async () => {
      // Libera uma reserva pendente anterior (ex.: usuário voltou do pagamento).
      const anterior = ingressoStorage.getReserva();
      if (anterior) {
        await cancelarReservaAction(anterior.reservaId);
        ingressoStorage.clearReserva();
      }

      if (cart && hasTickets) {
        const result = await reservarIngressosAction({
          sessaoId: cart.sessaoId,
          salaId: cart.salaId,
          assentos: cart.items.map((item) => ({
            assentoId: item.assentoId,
            precoId: item.precoId,
          })),
        });

        if (!result.ok) {
          setError(result.message);
          return;
        }

        ingressoStorage.setReserva({
          ...cart,
          reservaId: result.reservaId,
          bloqueadoAte: result.bloqueadoAte,
          vinculos: result.vinculos,
        });
      }

      window.location.assign(ingressoRoutes.pagamento);
    });
  }

  return (
    <main className="cinema-page ingresso-page min-h-screen">
      <CinemaHeader />
      {hasTickets && <CheckoutStepper currentStep={4} />}

      <div className="checkout-content">
        <a
          className="back-link"
          href={hasTickets || hasFood ? ingressoRoutes.alimentacao : ingressoRoutes.catalogo}
        >
          <ArrowLeft aria-hidden="true" size={16} />
          {hasTickets || hasFood ? "Voltar à alimentação" : "Voltar aos filmes"}
        </a>

        <div className="ingresso-heading">
          <h1>Resumo do Pedido</h1>
        </div>

        {!loaded ? null : !hasTickets && !hasFood ? (
          <div className="checkout-empty">
            <ShoppingCart aria-hidden="true" size={26} />
            <h2>Carrinho vazio</h2>
            <p>Escolha uma sessão para comprar ingressos ou adicione itens de alimentação.</p>
            <div style={{ display: "flex", gap: 10 }}>
              <a className="button button-primary" href={ingressoRoutes.catalogo}>
                Ver filmes
              </a>
              <a className="button button-secondary" href={ingressoRoutes.alimentacao}>
                Comprar alimentação
              </a>
            </div>
          </div>
        ) : (
          <div className="checkout-grid">
            <div className="checkout-stack">
              {cart && hasTickets && (
                <>
                  <section className="checkout-card" aria-labelledby="cart-session-title">
                    <h2 id="cart-session-title">Sessão</h2>
                    <div className="session-summary">
                      <div
                        aria-hidden="true"
                        className="session-summary-poster"
                        style={{ backgroundImage: `url("${cart.posterUrl}")` }}
                      />
                      <div>
                        <h3>{cart.filmeTitulo}</h3>
                        <p>{cart.salaNome}</p>
                        <p>
                          {formatSessionDate(cart.startsAt)} · {formatSessionTime(cart.startsAt)}
                        </p>
                        <span className="room-type">{cart.salaTipo}</span>
                      </div>
                    </div>
                  </section>

                  <section className="checkout-card" aria-labelledby="cart-tickets-title">
                    <h2 id="cart-tickets-title">Ingressos</h2>
                    {cart.items.map((item) => (
                      <div className="ticket-line" key={item.assentoId}>
                        <div>
                          <span className="seat-code-badge soft">{item.code}</span>
                          <span>{item.precoDescricao}</span>
                        </div>
                        <div>
                          <strong className="mono">{formatBRL(item.valor)}</strong>
                          <button
                            aria-label={`Remover assento ${item.code}`}
                            className="text-button"
                            disabled={isPending}
                            onClick={() => removeTicket(item.assentoId)}
                            type="button"
                          >
                            <Trash2 aria-hidden="true" size={15} />
                          </button>
                        </div>
                      </div>
                    ))}
                    <div className="summary-row" style={{ paddingTop: 12 }}>
                      <strong>Subtotal ingressos</strong>
                      <strong className="mono">{formatBRL(ticketsSubtotal)}</strong>
                    </div>
                  </section>
                </>
              )}

              {hasFood && (
                <section className="checkout-card" aria-labelledby="cart-food-title">
                  <h2 id="cart-food-title">Alimentação</h2>
                  {food.map((item) => (
                    <div className="ticket-line" key={foodKey(item)}>
                      <div>
                        <div className="qty-control">
                          <button
                            aria-label={`Remover uma unidade de ${item.name}`}
                            disabled={isPending}
                            onClick={() => adjustFood(item, -1)}
                            type="button"
                          >
                            <Minus aria-hidden="true" size={14} />
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            aria-label={`Adicionar uma unidade de ${item.name}`}
                            disabled={isPending}
                            onClick={() => adjustFood(item, 1)}
                            type="button"
                          >
                            <Plus aria-hidden="true" size={14} />
                          </button>
                        </div>
                        <span>{item.name}</span>
                      </div>
                      <strong className="mono">{formatBRL(item.price * item.quantity)}</strong>
                    </div>
                  ))}
                  <div className="summary-row" style={{ paddingTop: 12 }}>
                    <strong>Subtotal alimentação</strong>
                    <strong className="mono">{formatBRL(foodSubtotal)}</strong>
                  </div>
                </section>
              )}
            </div>

            <aside className="checkout-card sticky" aria-labelledby="cart-total-title">
              <h2 id="cart-total-title">Total do Pedido</h2>
              {cart && hasTickets && (
                <div className="summary-row muted">
                  <span>Ingressos ({cart.items.length})</span>
                  <span className="mono">{formatBRL(ticketsSubtotal)}</span>
                </div>
              )}
              {hasFood && (
                <div className="summary-row muted">
                  <span>Alimentação</span>
                  <span className="mono">{formatBRL(foodSubtotal)}</span>
                </div>
              )}
              <div className="summary-row total">
                <strong>Total</strong>
                <strong className="mono">{formatBRL(total)}</strong>
              </div>

              {error && (
                <p className="checkout-alert" role="alert">
                  {error}
                </p>
              )}

              <button
                className="button button-primary button-block"
                disabled={isPending}
                onClick={handleCheckout}
                type="button"
              >
                {isPending ? "Reservando assentos..." : "Finalizar Pedido →"}
              </button>
              <p className="checkout-note">
                {hasTickets
                  ? "Os assentos ficam reservados por 15 minutos para o pagamento."
                  : "Retire seus itens no balcão da bomboniere."}
              </p>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

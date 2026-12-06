"use client";

import { ArrowLeft, Minus, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import type { FoodCategory, FoodItem } from "@/lib/food-api";
import {
  cartTotal,
  formatBRL,
  formatSessionDate,
  formatSessionTime,
  foodKey,
  foodTotal,
  ingressoRoutes,
  ingressoStorage,
  updateFoodItem,
  type CartState,
  type FoodCartItem,
} from "@/lib/ingresso-shared";
import { CheckoutStepper } from "./checkout-stepper";
import { CinemaHeader } from "./cinema-header";

type FoodPageProps = {
  categories: FoodCategory[];
};

export function FoodPage({ categories }: FoodPageProps) {
  const [tickets, setTickets] = useState<CartState | null>(null);
  const [food, setFood] = useState<FoodCartItem[]>([]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- leitura única do sessionStorage
    setTickets(ingressoStorage.getCart());
    setFood(ingressoStorage.getFood());
  }, []);

  function adjust(item: FoodItem, kind: FoodCartItem["kind"], delta: number) {
    const next = updateFoodItem(
      food,
      { kind, id: item.id, name: item.name, price: item.price },
      delta,
    );
    setFood(next);
    ingressoStorage.setFood(next);
  }

  function quantityOf(kind: FoodCartItem["kind"], id: number) {
    return food.find((item) => foodKey(item) === foodKey({ kind, id }))?.quantity ?? 0;
  }

  const hasTickets = Boolean(tickets && tickets.items.length > 0);
  const ticketsSubtotal = tickets ? cartTotal(tickets.items) : 0;
  const foodSubtotal = foodTotal(food);
  const canContinue = hasTickets || food.length > 0;

  return (
    <main className="cinema-page min-h-screen food-page">
      <CinemaHeader activePage="food" />
      {hasTickets && <CheckoutStepper currentStep={3} />}

      <div className="food-layout">
        <div className="food-menu-content">
          <a
            className="food-back-link"
            href={
              hasTickets && tickets
                ? ingressoRoutes.assentos(tickets.filmeId, tickets.sessaoId)
                : ingressoRoutes.catalogo
            }
          >
            <ArrowLeft aria-hidden="true" size={15} />
            {hasTickets ? "Voltar aos assentos" : "Voltar"}
          </a>

          <div className="food-page-heading">
            <h1>{hasTickets ? "Alimentação" : "Comprar alimentação"}</h1>
            <p>
              {hasTickets
                ? "Adicione itens ao seu pedido ou continue sem alimentação"
                : "Escolha seus itens e retire no balcão da bomboniere"}
            </p>
          </div>

          <div className="food-category-list">
            {categories.map((category) => (
              <section
                aria-labelledby={`food-category-${category.id}`}
                className="food-category"
                key={category.id}
              >
                <h2 id={`food-category-${category.id}`}>{category.name}</h2>
                {category.items.length === 0 ? (
                  <p className="food-category-empty">
                    Nenhum item disponível nesta categoria.
                  </p>
                ) : (
                  <div className="food-items">
                    {category.items.map((item) => {
                      // A categoria "Combos" lista combos; as demais, produtos.
                      const kind = category.id === "combos" ? "combo" : "produto";
                      const quantity = quantityOf(kind, item.id);
                      return (
                        <article className="food-item-card" key={item.id}>
                          <div>
                            <h3>{item.name}</h3>
                            <p>{item.description}</p>
                            <strong>{formatBRL(item.price)}</strong>
                          </div>
                          <div className="qty-control">
                            <button
                              aria-label={`Remover ${item.name}`}
                              disabled={quantity === 0}
                              onClick={() => adjust(item, kind, -1)}
                              type="button"
                            >
                              <Minus aria-hidden="true" size={14} />
                            </button>
                            <span aria-live="polite">{quantity}</span>
                            <button
                              aria-label={`Adicionar ${item.name}`}
                              onClick={() => adjust(item, kind, 1)}
                              type="button"
                            >
                              <Plus aria-hidden="true" size={14} />
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            ))}
          </div>
        </div>

        <aside aria-labelledby="food-cart-title" className="food-cart" id="food-cart">
          <h2 id="food-cart-title">Resumo do Pedido</h2>

          <div className="food-cart-body">
            {hasTickets && tickets && (
              <section className="food-cart-section" aria-label="Ingressos">
                <p className="sidebar-label">Ingressos</p>
                <strong className="food-cart-film">{tickets.filmeTitulo}</strong>
                <span className="food-cart-meta">
                  {tickets.salaNome} · {formatSessionDate(tickets.startsAt)} ·{" "}
                  {formatSessionTime(tickets.startsAt)}
                </span>
                <div className="seat-chips">
                  {tickets.items.map((item) => (
                    <span className="seat-code-badge soft" key={item.assentoId}>
                      {item.code}
                    </span>
                  ))}
                </div>
                <div className="summary-row">
                  <span>{tickets.items.length} ingresso(s)</span>
                  <strong className="mono">{formatBRL(ticketsSubtotal)}</strong>
                </div>
              </section>
            )}

            <section className="food-cart-section" aria-label="Alimentação">
              <p className="sidebar-label">Alimentação</p>
              {food.length === 0 ? (
                <p className="food-cart-empty">Nenhum item adicionado</p>
              ) : (
                food.map((item) => (
                  <div className="summary-row" key={foodKey(item)}>
                    <span>
                      {item.quantity}× {item.name}
                    </span>
                    <span className="mono">{formatBRL(item.price * item.quantity)}</span>
                  </div>
                ))
              )}
            </section>
          </div>

          <div className="food-cart-footer">
            {canContinue && (
              <div className="summary-row total" style={{ marginBottom: 12, paddingTop: 0, borderTop: 0 }}>
                <strong>Total</strong>
                <strong className="mono">{formatBRL(ticketsSubtotal + foodSubtotal)}</strong>
              </div>
            )}
            <button
              disabled={!canContinue}
              onClick={() => window.location.assign(ingressoRoutes.carrinho)}
              type="button"
            >
              {food.length > 0
                ? "Ir para o Carrinho →"
                : hasTickets
                  ? "Continuar sem alimentação →"
                  : "Adicione itens para continuar"}
            </button>
          </div>
        </aside>
      </div>
    </main>
  );
}

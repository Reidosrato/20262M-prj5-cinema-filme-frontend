"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { FoodCategory } from "@/lib/food-api";
import { CinemaHeader } from "./cinema-header";

type FoodPageProps = {
  categories: FoodCategory[];
};

export function FoodPage({ categories }: FoodPageProps) {
  const [toast, setToast] = useState("");

  function showEmptyCartMessage() {
    setToast("Seu carrinho está vazio.");
    window.setTimeout(() => setToast(""), 3200);
  }

  return (
    <main className="cinema-page min-h-screen food-page">
      <CinemaHeader
        activePage="food"
        onCartClick={showEmptyCartMessage}
      />

      <div className="food-layout">
        <div className="food-menu-content">
          <Link className="food-back-link" href="/cinema#filmes">
            <ArrowLeft aria-hidden="true" size={15} />
            Voltar
          </Link>

          <div className="food-page-heading">
            <h1>Comprar alimentação</h1>
            <p>Escolha seus itens e retire no balcão da bomboniere</p>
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
                    {category.items.map((item) => (
                      <article className="food-item-card" key={item.id}>
                        <div>
                          <h3>{item.name}</h3>
                          <p>{item.description}</p>
                        </div>
                        <strong>
                          {item.price.toLocaleString("pt-BR", {
                            style: "currency",
                            currency: "BRL",
                          })}
                        </strong>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            ))}
          </div>
        </div>

        <aside aria-labelledby="food-cart-title" className="food-cart" id="food-cart">
          <h2 id="food-cart-title">Itens selecionados</h2>
          <p className="food-cart-empty">Nenhum item adicionado</p>
          <div className="food-cart-footer">
            <button disabled type="button">
              Adicione itens para continuar
            </button>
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

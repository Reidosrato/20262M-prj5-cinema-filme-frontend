
"use client";

import { Clapperboard, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { CART_CHANGE_EVENT, cartCount, ingressoRoutes } from "@/lib/ingresso-shared";

type CinemaHeaderProps = {
  activePage?: "films" | "food";
};

function subscribeToCart(onChange: () => void) {
  window.addEventListener(CART_CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CART_CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function CinemaHeader({ activePage = "films" }: CinemaHeaderProps) {
  const count = useSyncExternalStore(subscribeToCart, cartCount, () => 0);

  return (
    <header className="topbar flex items-center">
      <a aria-label="Cinema — início" className="brand" href="/cinema/#inicio">
        <span className="brand-mark">
          <Clapperboard aria-hidden="true" size={19} strokeWidth={2.2} />
        </span>
        <span>20262M-prj5-cinema</span>
      </a>

      <nav aria-label="Navegação principal" className="main-nav">
        <a
          aria-current={activePage === "films" ? "page" : undefined}
          className={`nav-link ${activePage === "films" ? "active" : ""}`}
          href="/cinema/#filmes"
        >
          Filmes
        </a>
        <Link
          aria-current={activePage === "food" ? "page" : undefined}
          className={`nav-link ${activePage === "food" ? "active" : ""}`}
          href="/cinema/alimentacao"
        >
          Alimentação
        </Link>
        <button className="nav-link" disabled title="Página planejada para uma próxima etapa">
          Meus Pedidos
        </button>
        <Link className="nav-link" href="/cinema/admin">
          Administração
        </Link>
        <button className="nav-link" disabled title="Página planejada para uma próxima etapa">
          Estados de Erro
        </button>
      </nav>

      <a
        aria-label={count > 0 ? `Carrinho, ${count} ${count === 1 ? "item" : "itens"}` : "Carrinho"}
        className="cart-button"
        href={ingressoRoutes.carrinho}
      >
        <ShoppingCart aria-hidden="true" size={17} />
        <span>Carrinho</span>
        {count > 0 && <span className="cart-count">{count}</span>}
      </a>
    </header>
  );
}

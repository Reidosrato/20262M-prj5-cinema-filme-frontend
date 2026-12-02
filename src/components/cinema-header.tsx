"use client";

import { Clapperboard, ShoppingCart } from "lucide-react";
import Link from "next/link";

type CinemaHeaderProps = {
  onCartClick: () => void;
  activePage?: "films" | "food";
};

export function CinemaHeader({
  onCartClick,
  activePage = "films",
}: CinemaHeaderProps) {
  return (
    <header className="topbar flex items-center">
      <Link aria-label="Cinema — início" className="brand" href="/cinema#inicio">
        <span className="brand-mark">
          <Clapperboard aria-hidden="true" size={19} strokeWidth={2.2} />
        </span>
        <span>20262M-prj5-cinema</span>
      </Link>

      <nav aria-label="Navegação principal" className="main-nav">
        <Link
          aria-current={activePage === "films" ? "page" : undefined}
          className={`nav-link ${activePage === "films" ? "active" : ""}`}
          href="/cinema#filmes"
        >
          Filmes
        </Link>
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

      <button className="cart-button" onClick={onCartClick} type="button">
        <ShoppingCart aria-hidden="true" size={17} />
        <span>Carrinho</span>
      </button>
    </header>
  );
}

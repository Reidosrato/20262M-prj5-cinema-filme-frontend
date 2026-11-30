"use client";

import { Clapperboard, ShoppingCart } from "lucide-react";
import Link from "next/link";

type CinemaHeaderProps = {
  onCartClick: () => void;
};

export function CinemaHeader({ onCartClick }: CinemaHeaderProps) {
  return (
    <header className="topbar flex items-center">
      <Link aria-label="Cinema — início" className="brand" href="/#inicio">
        <span className="brand-mark">
          <Clapperboard aria-hidden="true" size={19} strokeWidth={2.2} />
        </span>
        <span>20262M-prj5-cinema</span>
      </Link>

      <nav aria-label="Navegação principal" className="main-nav">
        <Link aria-current="page" className="nav-link active" href="/#filmes">
          Filmes
        </Link>
        <button className="nav-link" disabled title="Página planejada para uma próxima etapa">
          Alimentação
        </button>
        <button className="nav-link" disabled title="Página planejada para uma próxima etapa">
          Meus Pedidos
        </button>
        <button className="nav-link" disabled title="Página planejada para uma próxima etapa">
          Administração
        </button>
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

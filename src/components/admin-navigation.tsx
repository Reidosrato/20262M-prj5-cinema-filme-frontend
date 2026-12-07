import { Clapperboard, Film, LayoutDashboard, DoorOpen, CalendarClock, Ticket } from "lucide-react";
import Link from "next/link";

const links = [
  { href: "/cinema/admin", label: "Visão geral", icon: LayoutDashboard },
  { href: "/cinema/admin/filmes", label: "Filmes", icon: Film },
  { href: "/cinema/admin/salas", label: "Salas", icon: DoorOpen },
  { href: "/cinema/admin/sessoes", label: "Sessões", icon: CalendarClock },
  { href: "/cinema/admin/ingressos", label: "Ingressos", icon: Ticket },
];

export function AdminNavigation() {
  return (
    <>
      <header className="topbar admin-topbar">
        <Link aria-label="Cinema — início" className="brand" href="/cinema/">
          <span className="brand-mark">
            <Clapperboard aria-hidden="true" size={19} strokeWidth={2.2} />
          </span>
          <span>20262M-prj5-cinema</span>
        </Link>
        <nav aria-label="Navegação da administração" className="main-nav">
          {links.map(({ href, label, icon: Icon }) => (
            <Link className="nav-link" href={href} key={href}>
              <Icon aria-hidden="true" className="admin-nav-icon" size={15} />
              {label}
            </Link>
          ))}
        </nav>
        <a className="admin-catalog-link" href="/cinema/">
          Voltar ao catálogo
        </a>
      </header>
      <div className="admin-security-warning" role="note">
        Painel sem autenticação administrativa. Não exponha esta aplicação
        publicamente até implementar autenticação e autorização adequadas.
      </div>
    </>
  );
}

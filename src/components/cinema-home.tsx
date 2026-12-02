"use client";

import {
  Play,
  Search,
  Ticket,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { Film } from "@/lib/cinema-api";
import { ApiRetryButton } from "./api-retry-button";
import { CinemaHeader } from "./cinema-header";

type CinemaHomeProps = {
  films: Film[];
  notice: string | null;
  filmsUnavailable: boolean;
  sessionsUnavailable: boolean;
};

const imageStyle = (image: string) => ({
  backgroundImage: `linear-gradient(90deg, rgba(7, 54, 49, .96) 0%, rgba(7, 54, 49, .82) 43%, rgba(7, 54, 49, .2) 100%), url("${image}")`,
});

export function CinemaHome({
  films,
  notice,
  filmsUnavailable,
  sessionsUnavailable,
}: CinemaHomeProps) {
  const [search, setSearch] = useState("");
  const [genre, setGenre] = useState("");
  const [language, setLanguage] = useState("");
  const [classification, setClassification] = useState("");
  const [toast, setToast] = useState("");
  const featuredFilm = films[0] ?? null;

  const genres = useMemo(
    () => [...new Set(films.map((film) => film.genre))].sort(),
    [films],
  );
  const languages = useMemo(
    () => [...new Set(films.map((film) => film.language))].sort(),
    [films],
  );
  const classifications = useMemo(
    () =>
      [...new Set(films.map((film) => film.classification))].sort((a, b) =>
        a.localeCompare(b, "pt-BR", { numeric: true }),
      ),
    [films],
  );

  const filteredFilms = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("pt-BR");

    return films.filter((film) => {
      const matchesSearch =
        !query ||
        film.title.toLocaleLowerCase("pt-BR").includes(query) ||
        film.genre.toLocaleLowerCase("pt-BR").includes(query);

      return (
        matchesSearch &&
        (!genre || film.genre === genre) &&
        (!language || film.language === language) &&
        (!classification || film.classification === classification)
      );
    });
  }, [classification, films, genre, language, search]);

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3200);
  }

  function watchTrailer(film: Film) {
    if (!film.trailer) {
      showToast("O trailer deste filme ainda não foi cadastrado.");
      return;
    }

    try {
      const trailerUrl = new URL(film.trailer);
      if (!["http:", "https:"].includes(trailerUrl.protocol)) {
        throw new Error("Protocolo não permitido");
      }
      window.open(trailerUrl.toString(), "_blank", "noopener,noreferrer");
    } catch {
      showToast("O link do trailer não é válido.");
    }
  }

  return (
    <main className="cinema-page min-h-screen">
      <CinemaHeader
        onCartClick={() =>
          showToast("O carrinho será desenvolvido em uma próxima página.")
        }
      />

      <section
        aria-labelledby="featured-title"
        className="hero"
        id="inicio"
        style={featuredFilm ? imageStyle(featuredFilm.image) : undefined}
      >
        {featuredFilm ? (
          <div className="hero-content flex flex-col items-start">
            <span className="now-showing">Em Cartaz</span>
            <h1 id="featured-title">{featuredFilm.title}</h1>
            <div className="hero-meta">
              <span className={`age-badge ${featuredFilm.classification === "Livre" ? "age-free" : ""}`}>
                {featuredFilm.classification}
              </span>
              <span>{featuredFilm.durationMinutes} min</span>
              <span aria-hidden="true">·</span>
              <span>{featuredFilm.genre}</span>
            </div>
            <p className="hero-description">{featuredFilm.synopsis}</p>
            <div className="hero-actions flex flex-wrap gap-3">
              <Link
                className="button button-primary"
                href={`/cinema/filmes/${featuredFilm.id}`}
              >
                <Ticket aria-hidden="true" size={17} />
                Ver sessões
              </Link>
              <button
                className="button button-outline"
                onClick={() => watchTrailer(featuredFilm)}
                type="button"
              >
                <Play aria-hidden="true" size={16} />
                Assistir trailer
              </button>
            </div>
          </div>
        ) : (
          <div className="hero-content flex flex-col items-start">
            <span className="now-showing">Cinema</span>
            <h1 id="featured-title">
              {filmsUnavailable
                ? "Catálogo indisponível"
                : "Histórias para ver na tela grande"}
            </h1>
            <p className="hero-description">
              {filmsUnavailable
                ? "Não foi possível carregar os filmes do servidor."
                : "Não existem filmes cadastrados no momento."}
            </p>
          </div>
        )}
      </section>

      <section aria-label="Filtros de filmes" className="filter-bar flex items-center">
        <label className="search-field">
          <Search aria-hidden="true" size={18} />
          <span className="sr-only">Buscar filmes</span>
          <input
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar filmes..."
            type="search"
            value={search}
          />
        </label>

        <label className="filter-select">
          <span className="sr-only">Filtrar por gênero</span>
          <select onChange={(event) => setGenre(event.target.value)} value={genre}>
            <option value="">Gênero: Todos</option>
            {genres.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>

        <label className="filter-select">
          <span className="sr-only">Filtrar por idioma</span>
          <select onChange={(event) => setLanguage(event.target.value)} value={language}>
            <option value="">Idioma: Todos</option>
            {languages.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>

        <label className="filter-select">
          <span className="sr-only">Filtrar por classificação indicativa</span>
          <select
            onChange={(event) => setClassification(event.target.value)}
            value={classification}
          >
            <option value="">Classificação: Todas</option>
            {classifications.map((value) => (
              <option key={value} value={value}>
                {value === "Livre" ? "Livre" : `Até ${value} anos`}
              </option>
            ))}
          </select>
        </label>
      </section>

      {notice && (
        <div
          className="connection-notice api-connection-notice"
          role={filmsUnavailable ? "alert" : "status"}
        >
          <span>{notice}</span>
          <ApiRetryButton />
        </div>
      )}

      <section aria-labelledby="films-title" className="catalog-section" id="filmes">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Descubra sua próxima sessão</p>
            <h2 id="films-title">Em Cartaz</h2>
          </div>
          <span className="film-count">
            {filteredFilms.length} {filteredFilms.length === 1 ? "filme" : "filmes"}
          </span>
        </div>

        {filteredFilms.length > 0 ? (
          <div className="film-grid grid">
            {filteredFilms.map((film) => (
              <Link
                className="film-card transition-transform duration-200"
                href={`/cinema/filmes/${film.id}`}
                key={film.id}
              >
                <span className="poster" style={{ backgroundImage: `url("${film.image}")` }}>
                  <span className={`age-badge poster-age ${film.classification === "Livre" ? "age-free" : ""}`}>
                    {film.classification}
                  </span>
                  <span className="genre-badge">{film.genre}</span>
                  <span className="session-count">
                    {sessionsUnavailable
                      ? "Sessões indisponíveis"
                      : film.sessionsCount === 1
                      ? "1 sessão disponível"
                      : `${film.sessionsCount} sessões disponíveis`}
                  </span>
                </span>
                <span className="film-card-info">
                  <span className="film-card-title">{film.title}</span>
                  <span className="film-card-meta">
                    {film.durationMinutes} min <span aria-hidden="true">·</span> {film.language}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        ) : filmsUnavailable ? (
          <div className="empty-state">
            <Search aria-hidden="true" size={28} />
            <h3>Não foi possível carregar o catálogo</h3>
            <p>Verifique a conexão com o servidor e tente novamente.</p>
          </div>
        ) : films.length === 0 ? (
          <div className="empty-state">
            <Search aria-hidden="true" size={28} />
            <h3>Nenhum filme cadastrado</h3>
            <p>Não existem filmes cadastrados no momento.</p>
          </div>
        ) : (
          <div className="empty-state">
            <Search aria-hidden="true" size={28} />
            <h3>Nenhum filme encontrado</h3>
            <p>Tente mudar a busca ou os filtros selecionados.</p>
            <button
              className="clear-filters"
              onClick={() => {
                setSearch("");
                setGenre("");
                setLanguage("");
                setClassification("");
              }}
              type="button"
            >
              Limpar filtros
            </button>
          </div>
        )}
      </section>

      <footer className="page-footer">
        <span>20262M-prj5-cinema</span>
        <span>Uma boa história merece a tela grande.</span>
      </footer>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </main>
  );
}

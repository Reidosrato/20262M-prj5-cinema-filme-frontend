export type Film = {
  id: number;
  title: string;
  synopsis: string;
  classification: string;
  durationMinutes: number;
  genre: string;
  language: string;
  releaseDate: string | null;
  trailer: string | null;
  sessionsCount: number;
  image: string;
};

export type FilmSession = {
  id: number;
  filmId: number;
  roomId: number;
  startsAt: string;
  endsAt: string;
  status: number;
  roomName: string;
  roomCapacity: number;
  roomType: string;
};

type ApiFilm = {
  idFilme: number;
  titulo: string;
  sinopse?: string | null;
  classificacao?: string | null;
  duracaoMinutos: number;
  genero?: string | null;
  idioma?: string | null;
  dataLancamento?: string | null;
  trailer?: string | null;
};

type ApiSession = {
  idSessao: number;
  filmeId: number;
  salaId: number;
  dataHoraInicio: string;
  dataHoraFim: string;
  status: number;
  sala: {
    nome: string;
    capacidade: number;
    tipoSala: string;
  };
};

const imageOptions = [
  "photo-1464822759023-fed622ff2c3b",
  "photo-1519608487953-e999c86e7455",
  "photo-1500530855697-b586d89ba3ee",
  "photo-1518770660439-4636190af475",
  "photo-1489599849927-2ee91cede3ba",
];

const imageUrl = (imageId: string, width: number) =>
  `https://images.unsplash.com/${imageId}?auto=format&fit=crop&w=${width}&q=85`;

const demoFilms: Film[] = [
  {
    id: -1,
    title: "Além do Horizonte",
    synopsis:
      "Uma jornada por um mundo desconhecido muda para sempre o destino de quem ousa atravessar a fronteira.",
    classification: "14",
    durationMinutes: 126,
    genre: "Ficção Científica",
    language: "Inglês",
    releaseDate: null,
    trailer: null,
    sessionsCount: 3,
    image: imageUrl(imageOptions[0], 1500),
  },
  {
    id: -2,
    title: "Noites de Neon",
    synopsis:
      "Em uma cidade que nunca dorme, duas vidas se cruzam em uma noite inesperada.",
    classification: "16",
    durationMinutes: 112,
    genre: "Drama",
    language: "Português",
    releaseDate: null,
    trailer: null,
    sessionsCount: 1,
    image: imageUrl(imageOptions[1], 1000),
  },
  {
    id: -3,
    title: "O Tempo em Silêncio",
    synopsis:
      "Uma descoberta esquecida no sótão aproxima três gerações de uma mesma família.",
    classification: "12",
    durationMinutes: 104,
    genre: "Drama",
    language: "Português",
    releaseDate: null,
    trailer: null,
    sessionsCount: 1,
    image: imageUrl(imageOptions[2], 1000),
  },
  {
    id: -4,
    title: "Sinal Desconhecido",
    synopsis:
      "Uma equipe de pesquisadores tenta decifrar uma mensagem que veio de muito longe.",
    classification: "14",
    durationMinutes: 119,
    genre: "Suspense",
    language: "Inglês",
    releaseDate: null,
    trailer: null,
    sessionsCount: 1,
    image: imageUrl(imageOptions[3], 1000),
  },
  {
    id: -5,
    title: "Pequenos Grandes Mundos",
    synopsis:
      "Uma aventura colorida sobre amizade, coragem e as surpresas que cabem em um dia.",
    classification: "Livre",
    durationMinutes: 98,
    genre: "Animação",
    language: "Português",
    releaseDate: null,
    trailer: null,
    sessionsCount: 1,
    image: imageUrl(imageOptions[4], 1000),
  },
];

const demoSessions: FilmSession[] = [
  {
    id: -101,
    filmId: -1,
    roomId: 1,
    startsAt: "2026-12-05T14:30:00-03:00",
    endsAt: "2026-12-05T16:36:00-03:00",
    status: 1,
    roomName: "Sala 1",
    roomCapacity: 200,
    roomType: "IMAX",
  },
  {
    id: -102,
    filmId: -1,
    roomId: 2,
    startsAt: "2026-12-05T18:00:00-03:00",
    endsAt: "2026-12-05T20:06:00-03:00",
    status: 1,
    roomName: "Sala 2",
    roomCapacity: 120,
    roomType: "3D",
  },
  {
    id: -103,
    filmId: -1,
    roomId: 3,
    startsAt: "2026-12-06T14:30:00-03:00",
    endsAt: "2026-12-06T16:36:00-03:00",
    status: 1,
    roomName: "Sala 3",
    roomCapacity: 80,
    roomType: "2D",
  },
  {
    id: -104,
    filmId: -2,
    roomId: 2,
    startsAt: "2026-12-05T15:10:00-03:00",
    endsAt: "2026-12-05T17:02:00-03:00",
    status: 1,
    roomName: "Sala 2",
    roomCapacity: 120,
    roomType: "3D",
  },
  {
    id: -105,
    filmId: -3,
    roomId: 3,
    startsAt: "2026-12-06T17:00:00-03:00",
    endsAt: "2026-12-06T18:44:00-03:00",
    status: 1,
    roomName: "Sala 3",
    roomCapacity: 80,
    roomType: "2D",
  },
  {
    id: -106,
    filmId: -4,
    roomId: 1,
    startsAt: "2026-12-06T19:30:00-03:00",
    endsAt: "2026-12-06T21:29:00-03:00",
    status: 1,
    roomName: "Sala 1",
    roomCapacity: 200,
    roomType: "IMAX",
  },
  {
    id: -107,
    filmId: -5,
    roomId: 3,
    startsAt: "2026-12-05T13:15:00-03:00",
    endsAt: "2026-12-05T14:53:00-03:00",
    status: 1,
    roomName: "Sala 3",
    roomCapacity: 80,
    roomType: "2D",
  },
];

function imageForFilm(index: number) {
  const imageId = imageOptions[index % imageOptions.length];
  return imageUrl(imageId, 1200);
}

function mapApiFilm(film: ApiFilm, index: number, sessionsCount = 0): Film {
  return {
    id: film.idFilme,
    title: film.titulo,
    synopsis: film.sinopse ?? "Mais informações em breve.",
    classification: film.classificacao?.trim() || "Livre",
    durationMinutes: film.duracaoMinutos,
    genre: film.genero?.trim() || "Outros",
    language: film.idioma?.trim() || "Não informado",
    releaseDate: film.dataLancamento ?? null,
    trailer: film.trailer ?? null,
    sessionsCount,
    image: imageForFilm(index),
  };
}

function mapApiSession(session: ApiSession): FilmSession {
  return {
    id: session.idSessao,
    filmId: session.filmeId,
    roomId: session.salaId,
    startsAt: session.dataHoraInicio,
    endsAt: session.dataHoraFim,
    status: session.status,
    roomName: session.sala.nome,
    roomCapacity: session.sala.capacidade,
    roomType: session.sala.tipoSala,
  };
}

async function fetchApi<T>(path: string): Promise<T> {
  const baseUrl = process.env.CINEMA_API_URL ?? "http://localhost:3000";
  const normalizedBaseUrl = `${baseUrl.replace(/\/+$/, "")}/`;
  const normalizedPath = path.replace(/^\/+/, "");
  const response = await fetch(new URL(normalizedPath, normalizedBaseUrl), {
    cache: "no-store",
    signal: AbortSignal.timeout(3500),
  });

  if (!response.ok) {
    throw new Error(`A API respondeu com HTTP ${response.status} em ${path}`);
  }

  return (await response.json()) as T;
}

export async function getHomeData(): Promise<{
  films: Film[];
  notice: string | null;
}> {
  const [filmsResult, sessionsResult] = await Promise.allSettled([
    fetchApi<ApiFilm[]>("/filmes"),
    fetchApi<ApiSession[]>("/sessoes"),
  ]);

  if (filmsResult.status === "rejected") {
    return {
      films: demoFilms,
      notice:
        "A API não está disponível. Exibindo filmes de demonstração; confira a conexão com o backend.",
    };
  }

  const sessionCounts = new Map<number, number>();
  if (sessionsResult.status === "fulfilled") {
    for (const session of sessionsResult.value) {
      sessionCounts.set(
        session.filmeId,
        (sessionCounts.get(session.filmeId) ?? 0) + 1,
      );
    }
  }

  const films = filmsResult.value.map((film, index) =>
    mapApiFilm(film, index, sessionCounts.get(film.idFilme) ?? 0),
  );

  return {
    films,
    notice:
      sessionsResult.status === "rejected"
        ? "Não foi possível carregar as sessões. O catálogo está disponível, mas a quantidade de sessões pode estar incompleta."
        : null,
  };
}

export async function getFilmPageData(id: number): Promise<{
  film: Film | null;
  sessions: FilmSession[];
  notice: string | null;
}> {
  const [filmsResult, sessionsResult] = await Promise.allSettled([
    fetchApi<ApiFilm[]>("/filmes"),
    fetchApi<ApiSession[]>("/sessoes"),
  ]);

  if (filmsResult.status === "rejected") {
    const film = demoFilms.find((item) => item.id === id) ?? null;
    return {
        film,
        sessions: demoSessions.filter((session) => session.filmId === id),
        notice: "A API está indisponível. Exibindo informações de demonstração.",
    };
  }

  const film = filmsResult.value
    .map((item, index) => mapApiFilm(item, index))
    .find((item) => item.id === id) ?? null;

  if (!film) {
    return { film: null, sessions: [], notice: null };
  }

  if (sessionsResult.status === "rejected") {
    return {
      film,
      sessions: [],
      notice: "Não foi possível carregar as sessões deste filme.",
    };
  }

  return {
    film,
    sessions: sessionsResult.value
      .filter((session) => session.filmeId === id)
      .map(mapApiSession),
    notice: null,
  };
}

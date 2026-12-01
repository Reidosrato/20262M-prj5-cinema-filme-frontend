import "server-only";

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
  status?: number;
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

export type AdminFilm = {
  idFilme: number;
  titulo: string;
  sinopse?: string | null;
  classificacao: string;
  duracaoMinutos: number;
  genero: string;
  idioma: string;
  dataLancamento: string;
  trailer?: string | null;
  status: number;
};

export type AdminRoom = {
  idSala: number;
  nome: string;
  capacidade: number;
  tipoSala: "2D" | "3D" | "IMAX";
  status: number;
};

export type AdminSession = {
  idSessao: number;
  filmeId: number;
  salaId: number;
  dataHoraInicio: string;
  dataHoraFim: string;
  status: number;
  filme: Pick<AdminFilm, "idFilme" | "titulo" | "duracaoMinutos">;
  sala: Pick<AdminRoom, "idSala" | "nome" | "tipoSala">;
};

export type FilmWriteData = Omit<AdminFilm, "idFilme">;
export type RoomWriteData = Omit<AdminRoom, "idSala">;
export type SessionWriteData = Omit<
  AdminSession,
  "idSessao" | "filme" | "sala"
>;

const imageOptions = [
  "photo-1464822759023-fed622ff2c3b",
  "photo-1519608487953-e999c86e7455",
  "photo-1500530855697-b586d89ba3ee",
  "photo-1518770660439-4636190af475",
  "photo-1489599849927-2ee91cede3ba",
];

const imageUrl = (imageId: string, width: number) =>
  `https://images.unsplash.com/${imageId}?auto=format&fit=crop&w=${width}&q=85`;

function imageForFilm(index: number) {
  const imageId = imageOptions[index % imageOptions.length];
  return imageUrl(imageId, 1200);
}

function mapApiFilm(film: ApiFilm, index: number, sessionsCount = 0): Film {
  return {
    id: film.idFilme,
    title: film.titulo,
    synopsis: film.sinopse?.trim() || "Sinopse não informada.",
    classification: film.classificacao?.trim() || "Não informada",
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

function apiErrorMessage(data: unknown, status: number, path: string) {
  if (typeof data === "object" && data !== null && "message" in data) {
    const message = data.message;
    if (typeof message === "string") return message;
    if (Array.isArray(message)) {
      return message.filter((item): item is string => typeof item === "string").join("; ");
    }
  }

  return `A API respondeu com HTTP ${status} em ${path}`;
}

async function fetchApi<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const baseUrl = process.env.CINEMA_API_URL ?? "http://localhost:3000";
  const normalizedBaseUrl = `${baseUrl.replace(/\/+$/, "")}/`;
  const normalizedPath = path.replace(/^\/+/, "");
  const response = await fetch(new URL(normalizedPath, normalizedBaseUrl), {
    ...options,
    cache: "no-store",
    signal: AbortSignal.timeout(3500),
  });

  const responseText = await response.text();
  let responseData: unknown;
  if (responseText) {
    try {
      responseData = JSON.parse(responseText);
    } catch {
      if (response.ok) {
        throw new Error(`A API retornou uma resposta inválida em ${path}`);
      }
      responseData = responseText;
    }
  }

  if (!response.ok) {
    throw new Error(apiErrorMessage(responseData, response.status, path));
  }

  return responseData as T;
}

export function getAdminFilms() {
  return fetchApi<AdminFilm[]>("/filmes");
}

export function getAdminFilm(id: number) {
  return fetchApi<AdminFilm>(`/filmes/${id}`);
}

export function createAdminFilm(data: FilmWriteData) {
  return fetchApi<AdminFilm>("/filmes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export function updateAdminFilm(id: number, data: Partial<FilmWriteData>) {
  return fetchApi<AdminFilm>(`/filmes/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export function deleteAdminFilm(id: number) {
  return fetchApi<void>(`/filmes/${id}`, { method: "DELETE" });
}

export function getAdminRooms() {
  return fetchApi<AdminRoom[]>("/salas");
}

export function getAdminRoom(id: number) {
  return fetchApi<AdminRoom>(`/salas/${id}`);
}

export function createAdminRoom(data: RoomWriteData) {
  return fetchApi<AdminRoom>("/salas", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export function updateAdminRoom(id: number, data: Partial<RoomWriteData>) {
  return fetchApi<AdminRoom>(`/salas/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export function deleteAdminRoom(id: number) {
  return fetchApi<void>(`/salas/${id}`, { method: "DELETE" });
}

export function getAdminSessions() {
  return fetchApi<AdminSession[]>("/sessoes");
}

export function getAdminSession(id: number) {
  return fetchApi<AdminSession>(`/sessoes/${id}`);
}

export function createAdminSession(data: SessionWriteData) {
  return fetchApi<AdminSession>("/sessoes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export function updateAdminSession(
  id: number,
  data: Partial<SessionWriteData>,
) {
  return fetchApi<AdminSession>(`/sessoes/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export function deleteAdminSession(id: number) {
  return fetchApi<void>(`/sessoes/${id}`, { method: "DELETE" });
}

export async function getHomeData(): Promise<{
  films: Film[];
  notice: string | null;
  filmsUnavailable: boolean;
  sessionsUnavailable: boolean;
}> {
  const [filmsResult, sessionsResult] = await Promise.allSettled([
    fetchApi<ApiFilm[]>("/filmes"),
    fetchApi<ApiSession[]>("/sessoes"),
  ]);

  if (filmsResult.status === "rejected") {
    return {
      films: [],
      notice: "Não foi possível conectar ao servidor. Verifique a conexão e tente novamente.",
      filmsUnavailable: true,
      sessionsUnavailable: sessionsResult.status === "rejected",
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
        ? "Não foi possível carregar as sessões. Os filmes continuam disponíveis; tente novamente."
        : null,
    filmsUnavailable: false,
    sessionsUnavailable: sessionsResult.status === "rejected",
  };
}

export async function getFilmPageData(id: number): Promise<{
  film: Film | null;
  sessions: FilmSession[];
  notice: string | null;
  filmsUnavailable: boolean;
  sessionsUnavailable: boolean;
}> {
  const [filmsResult, sessionsResult] = await Promise.allSettled([
    fetchApi<ApiFilm[]>("/filmes"),
    fetchApi<ApiSession[]>("/sessoes"),
  ]);

  if (filmsResult.status === "rejected") {
    return {
      film: null,
      sessions: [],
      notice: "Não foi possível conectar ao servidor. Verifique a conexão e tente novamente.",
      filmsUnavailable: true,
      sessionsUnavailable: sessionsResult.status === "rejected",
    };
  }

  const film = filmsResult.value
    .map((item, index) => mapApiFilm(item, index))
    .find((item) => item.id === id) ?? null;

  if (!film) {
    return {
      film: null,
      sessions: [],
      notice: null,
      filmsUnavailable: false,
      sessionsUnavailable: false,
    };
  }

  if (sessionsResult.status === "rejected") {
    return {
      film,
      sessions: [],
      notice: "Não foi possível carregar as sessões. Tente novamente.",
      filmsUnavailable: false,
      sessionsUnavailable: true,
    };
  }

  return {
    film,
    sessions: sessionsResult.value
      .filter((session) => session.filmeId === id)
      .map(mapApiSession),
    notice: null,
    filmsUnavailable: false,
    sessionsUnavailable: false,
  };
}

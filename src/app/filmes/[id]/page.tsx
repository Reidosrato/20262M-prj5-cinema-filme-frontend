import { notFound } from "next/navigation";
import { ApiConnectionError } from "@/components/api-connection-error";
import { FilmDetails } from "@/components/film-details";
import { getFilmPageData } from "@/lib/cinema-api";

type FilmPageProps = {
  params: Promise<{ id: string }>;
};

export default async function FilmPage({ params }: FilmPageProps) {
  const { id } = await params;
  if (!/^-?\d+$/.test(id)) notFound();

  const filmId = Number(id);
  if (!Number.isSafeInteger(filmId) || filmId === 0) notFound();

  const {
    film,
    sessions,
    notice,
    filmsUnavailable,
    sessionsUnavailable,
  } = await getFilmPageData(filmId);
  if (filmsUnavailable) {
    return (
      <ApiConnectionError
        message={notice ?? "Verifique a conexão e tente novamente."}
      />
    );
  }
  if (!film) notFound();

  return (
    <FilmDetails
      film={film}
      notice={notice}
      sessions={sessions}
      sessionsUnavailable={sessionsUnavailable}
    />
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ApiConnectionError } from "@/components/api-connection-error";
import { SeatSelection } from "@/components/seat.selection";
import { getFilmPageData } from "@/lib/cinema-api";
import { getSeatSelectionData } from "@/lib/ingresso-api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Escolha de assentos | Cinema",
  description: "Escolha os assentos da sua sessão.",
};

type AssentosPageProps = {
  searchParams: Promise<{ filme?: string; sessao?: string }>;
};

function parseId(value: string | undefined) {
  if (!value || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export default async function AssentosPage({ searchParams }: AssentosPageProps) {
  const params = await searchParams;
  const filmeId = parseId(params.filme);
  const sessaoId = parseId(params.sessao);
  if (!filmeId || !sessaoId) notFound();

  const { film, sessions, notice, filmsUnavailable, sessionsUnavailable } =
    await getFilmPageData(filmeId);
  if (filmsUnavailable || sessionsUnavailable) {
    return (
      <ApiConnectionError
        message={notice ?? "Não foi possível carregar a sessão. Tente novamente."}
      />
    );
  }
  if (!film) notFound();

  const session = sessions.find((item) => item.id === sessaoId);
  if (!session) notFound();

  let seatData: Awaited<ReturnType<typeof getSeatSelectionData>>;
  try {
    seatData = await getSeatSelectionData(session.id, session.roomId);
  } catch (error) {
    console.error(
      `[ingresso] Falha ao carregar assentos da sessão ${session.id} (sala ${session.roomId}):`,
      error,
    );
    return (
      <ApiConnectionError message="Não foi possível carregar os assentos desta sessão. Verifique a conexão e tente novamente." />
    );
  }

  return (
    <SeatSelection
      assentos={seatData.assentos}
      precos={seatData.precos}
      session={{
        sessaoId: session.id,
        filmeId: film.id,
        salaId: session.roomId,
        filmeTitulo: film.title,
        salaNome: session.roomName,
        salaTipo: session.roomType,
        startsAt: session.startsAt,
        posterUrl: film.image,
      }}
    />
  );
}

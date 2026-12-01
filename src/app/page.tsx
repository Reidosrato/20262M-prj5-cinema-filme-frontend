import { CinemaHome } from "@/components/cinema-home";
import { getHomeData } from "@/lib/cinema-api";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { films, notice, filmsUnavailable, sessionsUnavailable } =
    await getHomeData();

  return (
    <CinemaHome
      films={films}
      filmsUnavailable={filmsUnavailable}
      notice={notice}
      sessionsUnavailable={sessionsUnavailable}
    />
  );
}

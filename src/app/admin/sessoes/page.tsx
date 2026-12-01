import { AdminManager } from "@/components/admin-manager";
import {
  getAdminFilms,
  getAdminRooms,
  getAdminSessions,
} from "@/lib/cinema-api";
import { loadAdminRecords } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

export default async function AdminSessionsPage() {
  const [sessions, films, rooms] = await Promise.all([
    loadAdminRecords(getAdminSessions, "sessões"),
    loadAdminRecords(getAdminFilms, "filmes"),
    loadAdminRecords(getAdminRooms, "salas"),
  ]);

  return (
    <AdminManager
      dependencyErrors={[
        ...(films.error ? [`Não foi possível carregar os filmes para seleção: ${films.error}`] : []),
        ...(rooms.error ? [`Não foi possível carregar as salas para seleção: ${rooms.error}`] : []),
      ]}
      entity="sessoes"
      films={films.records}
      initialError={sessions.error}
      initialRecords={sessions.records}
      rooms={rooms.records}
    />
  );
}

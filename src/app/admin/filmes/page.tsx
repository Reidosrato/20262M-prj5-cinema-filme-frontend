import { AdminManager } from "@/components/admin-manager";
import { getAdminFilms } from "@/lib/cinema-api";
import { loadAdminRecords } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

export default async function AdminFilmsPage() {
  const result = await loadAdminRecords(getAdminFilms, "filmes");
  return (
    <AdminManager
      entity="filmes"
      initialError={result.error}
      initialRecords={result.records}
    />
  );
}

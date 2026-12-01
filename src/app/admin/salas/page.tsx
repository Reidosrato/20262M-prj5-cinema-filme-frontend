import { AdminManager } from "@/components/admin-manager";
import { getAdminRooms } from "@/lib/cinema-api";
import { loadAdminRecords } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

export default async function AdminRoomsPage() {
  const result = await loadAdminRecords(getAdminRooms, "salas");
  return (
    <AdminManager
      entity="salas"
      initialError={result.error}
      initialRecords={result.records}
    />
  );
}

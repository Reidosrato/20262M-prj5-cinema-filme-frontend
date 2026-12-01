import type { ReactNode } from "react";
import { AdminNavigation } from "@/components/admin-navigation";

export default function AdminLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <main className="cinema-page min-h-screen">
      <AdminNavigation />
      {children}
    </main>
  );
}

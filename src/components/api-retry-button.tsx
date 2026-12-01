"use client";

import { LoaderCircle, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function ApiRetryButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <button
      className="api-retry-button"
      disabled={isPending}
      onClick={() => startTransition(() => router.refresh())}
      type="button"
    >
      {isPending ? (
        <LoaderCircle aria-hidden="true" className="spin" size={15} />
      ) : (
        <RefreshCw aria-hidden="true" size={15} />
      )}
      {isPending ? "Tentando..." : "Tentar novamente"}
    </button>
  );
}

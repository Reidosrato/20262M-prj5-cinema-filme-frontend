import { Clapperboard, WifiOff } from "lucide-react";
import Link from "next/link";
import { ApiRetryButton } from "./api-retry-button";

export function ApiConnectionError({ message }: { message: string }) {
  return (
    <main className="cinema-page min-h-screen api-error-page">
      <section aria-labelledby="api-error-title" className="api-error-card">
        <span className="brand-mark">
          <Clapperboard aria-hidden="true" size={19} strokeWidth={2.2} />
        </span>
        <p className="eyebrow">Cinema</p>
        <WifiOff aria-hidden="true" className="api-error-icon" size={30} />
        <h1 id="api-error-title">Não foi possível conectar ao servidor</h1>
        <p>{message}</p>
        <div className="api-error-actions">
          <ApiRetryButton />
          <Link className="button button-primary" href="/cinema">
            Voltar ao catálogo
          </Link>
        </div>
      </section>
    </main>
  );
}

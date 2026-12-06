import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import "./ingresso.css";

export const metadata: Metadata = {
  title: "Cinema | Filmes em cartaz",
  description: "Confira os filmes em cartaz no nosso cinema.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="pt-BR" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Propostas FASTBUILD",
  description: "Gerador interno de propostas de mão de obra em Sistema Monolite EPS",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}

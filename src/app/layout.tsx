import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const metadata: Metadata = {
  title: "Propostas FASTBUILD",
  description: "Gerador interno de propostas de mão de obra em Sistema Monolite EPS",
  robots: { index: false, follow: false },
};

export const viewport = {
  themeColor: "#07090a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}

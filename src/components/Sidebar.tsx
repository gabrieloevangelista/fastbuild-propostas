"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icone from "./Icone";

const ITENS = [
  { href: "/propostas", rot: "Propostas", ico: "lista", ativo: (p: string) => p === "/propostas" || (/^\/propostas\/[^/]+/.test(p) && p !== "/propostas/nova") },
  { href: "/propostas/nova", rot: "Nova proposta", ico: "mais", ativo: (p: string) => p === "/propostas/nova" },
  { href: "/configuracoes", rot: "Configurações", ico: "ajustes", ativo: (p: string) => p.startsWith("/configuracoes") },
];

export default function Sidebar() {
  const p = usePathname();
  const sair = async () => { await fetch("/api/logout", { method: "POST" }); location.href = "/login"; };
  return (
    <aside className="sidebar">
      <Link href="/propostas" className="marca">
        <img src="/icon.png" alt="" className="selo" />
        <span className="marca-txt"><b>FASTBUILD</b><span>Propostas</span></span>
      </Link>
      <nav className="menu">
        {ITENS.map((i) => (
          <Link key={i.href} href={i.href} className={i.ativo(p) ? "ativo" : ""} aria-current={i.ativo(p) ? "page" : undefined}>
            <Icone n={i.ico} /><span>{i.rot}</span>
          </Link>
        ))}
      </nav>
      <button className="sair" onClick={sair}><Icone n="sair" /><span>Sair</span></button>
    </aside>
  );
}

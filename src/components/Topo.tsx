"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Topo() {
  const p = usePathname();
  const sair = async () => { await fetch("/api/logout", { method: "POST" }); location.href = "/login"; };
  return (
    <header className="topo">
      <Link href="/" className="marca">
        <span className="selo"><img src="/brand/logo_small.png" alt="" /></span>
        <span className="nome">FASTBUILD</span><span className="secao">Propostas</span>
      </Link>
      <nav className="nav">
        <Link href="/" className={p === "/" ? "ativo" : ""}>Nova proposta</Link>
        <Link href="/configuracoes" className={p === "/configuracoes" ? "ativo" : ""}>Configurações</Link>
      </nav>
      <button className="sair" onClick={sair}>Sair</button>
    </header>
  );
}

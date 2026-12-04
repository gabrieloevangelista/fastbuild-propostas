"use client";
import { useState } from "react";

export default function Login() {
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [visivel, setVisivel] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErro("");
    const r = await fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ senha }) });
    if (r.ok) location.href = "/";
    else { setErro((await r.json().catch(() => ({}))).erro || "Não foi possível entrar."); setEnviando(false); }
  }

  return (
    <form className="login" onSubmit={entrar}>
      <img src="/icon.png" alt="" className="selo" />
      <h1>Propostas FASTBUILD</h1>
      <p className="sub">Entre com a senha da equipe.</p>
      <div className="campo">
        <label htmlFor="s">Senha</label>
        <div className="senha">
          <input id="s" type={visivel ? "text" : "password"} autoFocus autoComplete="current-password" autoCapitalize="none" spellCheck={false} value={senha} onChange={(e) => setSenha(e.target.value)} />
          <button type="button" className="olho" onClick={() => setVisivel(!visivel)} aria-label={visivel ? "Ocultar senha" : "Mostrar senha"} title={visivel ? "Ocultar senha" : "Mostrar senha"}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
              <circle cx="12" cy="12" r="3" />
              {visivel && <path d="M4 4l16 16" />}
            </svg>
          </button>
        </div>
      </div>
      {erro && <p className="erro">{erro}</p>}
      <button className="btn prim cheio" disabled={!senha || enviando}>{enviando ? "Entrando" : "Entrar"}</button>
    </form>
  );
}

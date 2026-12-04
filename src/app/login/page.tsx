"use client";
import { useState } from "react";

export default function Login() {
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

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
      <img src="/brand/logo_small.png" alt="" />
      <h1>Propostas FASTBUILD</h1>
      <p className="sub">Acesso interno.</p>
      <div className="campo">
        <label htmlFor="s">Senha</label>
        <input id="s" type="password" autoFocus value={senha} onChange={(e) => setSenha(e.target.value)} />
      </div>
      {erro && <p className="erro">{erro}</p>}
      <button className="btn prim cheio" disabled={!senha || enviando}>{enviando ? "Entrando" : "Entrar"}</button>
    </form>
  );
}

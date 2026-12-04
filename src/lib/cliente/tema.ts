"use client";
import { useEffect, useState } from "react";

export type Tema = "claro" | "escuro";
import { CHAVE_TEMA as KEY } from "../tema-script";


export function useTema() {
  const [tema, setTemaEstado] = useState<Tema>("claro");
  useEffect(() => { setTemaEstado(document.documentElement.dataset.tema === "escuro" ? "escuro" : "claro"); }, []);
  const setTema = (t: Tema) => {
    setTemaEstado(t);
    if (t === "escuro") document.documentElement.dataset.tema = "escuro";
    else delete document.documentElement.dataset.tema;
    try { localStorage.setItem(KEY, t); } catch {}
  };
  return { tema, setTema };
}

"use client";
import { useMemo } from "react";
import { calcular } from "../calc/calculo.js";
import { renderProposta } from "../proposta-html";
import { fontCssUrl } from "../fontes";
import { formParaCfg, type Form } from "../form";
import type { Settings } from "../settings";
import type { Resumo } from "../propostas";
import { imagensPreview } from "./settings-client";

// Cálculo e HTML da proposta a partir do formulário, usados no editor e na visualização.
export function useCalculo(form: Form | null, S: Settings | null) {
  const cfg = useMemo(() => (form ? formParaCfg(form) : null), [form]);
  const calc = useMemo(() => {
    if (!cfg) return { V: null, erro: "" };
    try { return { V: calcular(cfg), erro: "" }; }
    catch (e) { return { V: null, erro: (e as Error).message.replace("config.pavimentos precisa", "Informe") }; }
  }, [cfg]);
  const html = useMemo(() => {
    if (!calc.V || !S || !cfg) return "";
    return renderProposta(calc.V, cfg, S, imagensPreview(S), fontCssUrl(location.origin + "/fonts/"));
  }, [calc.V, S, cfg]);
  return { cfg, V: calc.V, erro: calc.erro, html };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function resumoDe(form: Form, V: any): Resumo {
  const ok = (n: unknown) => (typeof n === "number" && isFinite(n) ? n : null);
  return { cliente: form.cliente.trim(), cidade: form.cidade.trim(), obra: form.obra.trim(), total: ok(V?.TOT), area: ok(V?.A), prazo: ok(V?.PRAZO) };
}

export async function baixarPdf(cfg: unknown, S: Settings) {
  const r = await fetch("/api/pdf", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ cfg, settings: S }) });
  if (r.status === 401) { location.href = "/login"; return; }
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erro || "Não foi possível gerar o PDF.");
  const blob = await r.blob();
  const nome = /filename="([^"]+)"/.exec(r.headers.get("content-disposition") || "")?.[1] || "Proposta.pdf";
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

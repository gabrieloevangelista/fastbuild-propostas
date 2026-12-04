"use client";
import { useCallback, useEffect, useState } from "react";
import { IMAGENS_PADRAO, mesclarSettings, type Imagens, type Settings } from "../settings";

const KEY = "fb_settings";
export type Persistencia = "blob" | "local";

export function useSettings() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [persistencia, setPersistencia] = useState<Persistencia>("local");

  useEffect(() => {
    const local = () => {
      let salvo = null;
      try { salvo = JSON.parse(localStorage.getItem(KEY) || "null"); } catch {}
      setSettings(mesclarSettings(salvo));
    };
    fetch("/api/config")
      .then((r) => {
        if (r.status === 401) { location.href = "/login"; throw new Error("401"); }
        return r.json();
      })
      .then((j) => {
        if (j.persistencia === "blob") { setPersistencia("blob"); setSettings(mesclarSettings(j.settings)); }
        else local();
      })
      .catch(local);
  }, []);

  const salvar = useCallback(async (s: Settings) => {
    if (persistencia === "blob") {
      const r = await fetch("/api/config", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(s) });
      if (!r.ok) throw new Error("Não foi possível salvar. Tente de novo.");
    } else {
      try { localStorage.setItem(KEY, JSON.stringify(s)); }
      catch { throw new Error("As imagens passaram do limite do navegador. Use imagens menores ou ative o Vercel Blob."); }
    }
    setSettings(s);
  }, [persistencia]);

  return { settings, persistencia, salvar };
}

// Imagens para a pré-visualização: as enviadas (data URL) ou as padrão em /public/brand.
export function imagensPreview(S: Settings) {
  const o = typeof window !== "undefined" ? window.location.origin : "";
  const r = {} as Record<keyof Imagens, string>;
  for (const k of Object.keys(IMAGENS_PADRAO) as (keyof Imagens)[]) r[k] = S.imagens[k] || o + IMAGENS_PADRAO[k];
  return r;
}

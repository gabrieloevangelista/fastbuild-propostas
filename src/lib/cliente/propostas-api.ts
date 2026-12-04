"use client";
import type { Proposta, ResumoProposta } from "../propostas";

async function req<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, { ...init, headers: { "content-type": "application/json", ...(init?.headers || {}) } });
  if (r.status === 401) { location.href = "/login"; throw new Error("Sessão expirada."); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || "Não foi possível concluir. Tente de novo.");
  return j as T;
}

export const api = {
  listar: () => req<{ propostas: ResumoProposta[] }>("/api/propostas").then((j) => j.propostas),
  obter: (id: string) => req<{ proposta: Proposta }>(`/api/propostas/${id}`).then((j) => j.proposta),
  criar: (p: Partial<Proposta>) => req<{ proposta: Proposta }>("/api/propostas", { method: "POST", body: JSON.stringify(p) }).then((j) => j.proposta),
  atualizar: (id: string, p: Partial<Proposta>) => req<{ proposta: Proposta }>(`/api/propostas/${id}`, { method: "PUT", body: JSON.stringify(p) }).then((j) => j.proposta),
  excluir: (id: string) => req<{ ok: true }>(`/api/propostas/${id}`, { method: "DELETE" }),
};

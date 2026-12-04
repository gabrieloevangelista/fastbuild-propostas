import type { Form } from "./form";

export type Resumo = {
  cliente: string;
  cidade: string;
  obra: string;
  total: number | null;
  area: number | null;
  prazo: number | null;
};

export type Proposta = {
  id: string;
  criadaEm: string;
  atualizadaEm: string;
  pdfEm?: string | null;
  arquivos: string[];
  form: Form;
  resumo: Resumo;
};

export type ResumoProposta = Resumo & { id: string; criadaEm: string; atualizadaEm: string; pdfEm?: string | null };

export const brl = (v: number | null | undefined) =>
  v != null && isFinite(v) ? "R$ " + v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "a preencher";
export const m2 = (v: number | null | undefined) => (v != null && isFinite(v) ? v.toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + " m²" : "-");
export const dataCurta = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" }).replace(" de ", " ").replace(".", "");
export const quando = (iso: string) => {
  const d = (Date.now() - new Date(iso).getTime()) / 60000;
  if (d < 1) return "agora";
  if (d < 60) return `há ${Math.round(d)} min`;
  if (d < 60 * 24) return `há ${Math.round(d / 60)} h`;
  return dataCurta(iso);
};

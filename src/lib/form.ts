// Estado do formulário da proposta e conversão para o config usado pelo cálculo.
import type { Settings } from "./settings";
import type { Extracao } from "./server/extrair";

export type Form = {
  cliente: string;
  obra: string;
  cidade: string;
  titulo: string;
  tipo: string;
  pavimentos: { nome: string; area: string }[];
  areaCobrada: string;
  lajes: boolean;
  lajeCobertura: boolean;
  complexidade: "simples" | "media" | "alta";
  moM2: string;
  bdiPct: string;
  impostosPct: string;
  distanciaKm: string;
  logModo: "a_parte" | "embutida" | "nenhuma";
  logValor: string;
  pagModo: "medicao" | "parcelas";
  entradaPct: string;
  parcelas: string;
  pixPct: string;
  inicio: string;
  validadeDias: string;
  diagnostico: string;
  naoIncluso: string;
  pontos: string[];
};

export const num = (s: string): number => {
  const t = String(s ?? "").trim().replace(/\s|R\$/g, "");
  if (!t) return NaN;
  if (t.includes(",")) return Number(t.replace(/\./g, "").replace(",", "."));
  if (/^\d{1,3}(\.\d{3})+$/.test(t)) return Number(t.replace(/\./g, "")); // 1.100 = mil e cem
  return Number(t);
};
const txt = (n: number | null | undefined, casas = 2) =>
  n == null || !isFinite(n) ? "" : n.toLocaleString("pt-BR", { maximumFractionDigits: casas, useGrouping: false });
const pctTxt = (x: number) => txt(Math.round(x * 1000) / 10, 1);

export function formVazio(S: Settings): Form {
  const p = S.padroes;
  return {
    cliente: "", obra: "", cidade: "", titulo: "", tipo: "",
    pavimentos: [{ nome: "Térreo", area: "" }],
    areaCobrada: "", lajes: false, lajeCobertura: false, complexidade: p.complexidade,
    moM2: p.moM2 ? txt(p.moM2) : "",
    bdiPct: pctTxt(p.bdiPct), impostosPct: pctTxt(p.impostosPct),
    distanciaKm: "", logModo: "a_parte", logValor: "",
    pagModo: p.modoPagamento, entradaPct: pctTxt(p.entradaPct), parcelas: String(p.parcelas), pixPct: pctTxt(p.descontoPix),
    inicio: "", validadeDias: String(p.validadeDias),
    diagnostico: "", naoIncluso: "", pontos: [],
  };
}

export function formDaExtracao(S: Settings, e: Extracao): Form {
  return {
    ...formVazio(S),
    cliente: e.cliente, obra: e.obra, cidade: e.cidade, titulo: e.titulo, tipo: e.tipo,
    pavimentos: e.pavimentos.length ? e.pavimentos.map((p) => ({ nome: p.nome, area: txt(p.area) })) : [{ nome: "Térreo", area: "" }],
    lajes: e.lajes, lajeCobertura: e.laje_cobertura, complexidade: e.complexidade,
    distanciaKm: e.distancia_km_sp == null ? "" : String(Math.round(e.distancia_km_sp)),
    logModo: e.distancia_km_sp != null && e.distancia_km_sp > 150 ? "a_parte" : "nenhuma",
    diagnostico: e.diagnostico.join("\n\n"),
    naoIncluso: e.escopo_nao_incluso_extra.join("\n"),
    pontos: e.pontos_a_confirmar,
  };
}

export const somaAreas = (f: Form) => f.pavimentos.reduce((s, p) => s + (num(p.area) || 0), 0);

export function formParaCfg(f: Form) {
  const km = num(f.distanciaKm);
  const linhas = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
  const pct = (s: string, padrao: number) => (isFinite(num(s)) ? num(s) / 100 : padrao);
  const area = num(f.areaCobrada);
  return {
    cliente: f.cliente.trim() || "[A PREENCHER]",
    obra: f.obra.trim() || "[A PREENCHER]",
    cidade: f.cidade.trim(),
    titulo: f.titulo.trim() || undefined,
    tipo: f.tipo.trim() || undefined,
    pavimentos: f.pavimentos.filter((p) => num(p.area) > 0).map((p) => ({ nome: p.nome.trim() || "Pavimento", area: num(p.area) })),
    area_cobrada: area > 0 ? area : undefined,
    lajes: f.lajes,
    laje_cobertura: f.lajeCobertura,
    complexidade: f.complexidade,
    mo_m2: isFinite(num(f.moM2)) ? num(f.moM2) : null,
    bdi_pct: pct(f.bdiPct, 0.15),
    bdi_modo: "por_dentro",
    impostos_pct: pct(f.impostosPct, 0.2),
    logistica: {
      distancia_km: isFinite(km) ? km : 0,
      modo: f.logModo,
      ...(f.logModo !== "nenhuma" && isFinite(num(f.logValor)) ? { valor: num(f.logValor) } : {}),
    },
    pagamento: {
      entrada_pct: pct(f.entradaPct, 0.2),
      parcelas: Math.max(1, Math.round(num(f.parcelas)) || 5),
      intervalo_dias: 15,
      desconto_pix: pct(f.pixPct, 0.05),
      modo: f.pagModo,
    },
    inicio: f.inicio || undefined,
    validade_dias: Math.max(1, Math.round(num(f.validadeDias)) || 15),
    diagnostico: f.diagnostico.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean),
    escopo_nao_incluso_extra: linhas(f.naoIncluso),
  };
}

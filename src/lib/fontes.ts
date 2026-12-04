// @font-face da Carlito (mesmas medidas da Calibri). Na pré-visualização vem de /fonts;
// no PDF entra embutida em base64, porque o Chromium da Vercel não tem fontes instaladas.
const ARQS = [
  ["carlito-400.woff2", 400, "normal"],
  ["carlito-700.woff2", 700, "normal"],
  ["carlito-400i.woff2", 400, "italic"],
] as const;

export function fontCssUrl(base = "/fonts/"): string {
  return ARQS.map(([f, w, s]) => `@font-face{font-family:Carlito;src:url('${base}${f}') format('woff2');font-weight:${w};font-style:${s}}`).join("\n");
}

export function fontCssData(ler: (arquivo: string) => Buffer): string {
  return ARQS.map(
    ([f, w, s]) => `@font-face{font-family:Carlito;src:url('data:font/woff2;base64,${ler(f).toString("base64")}') format('woff2');font-weight:${w};font-style:${s}}`,
  ).join("\n");
}

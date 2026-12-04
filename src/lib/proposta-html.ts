// Monta a proposta em HTML (A4), no mesmo layout do gerador Word da FASTBUILD.
// O mesmo HTML serve para a pré-visualização no navegador e para o PDF gerado no servidor.
import type { Settings } from "./settings";

/* eslint-disable @typescript-eslint/no-explicit-any */
type V = any;
type Cfg = any;

export type ImagensResolvidas = { logo: string; capa: string; casa: string; infografico: string };

const PEND = "[A PREENCHER]";
const esc = (s: unknown) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const hl = (s: string) => s.split(PEND).join(`<mark>${PEND}</mark>`);
const t = (s: unknown) => hl(esc(s));
const rich = (s: string) => t(s).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
const fmt = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const brl = (v: number) => (!isFinite(v) ? PEND : "R$ " + fmt(v));
const m2 = (v: number) => (!isFinite(v) ? PEND : fmt(v) + " m²");
const n2 = (v: number) => (!isFinite(v) ? PEND : fmt(v));
const pct = (x: number) => Math.round(x * 1000) / 10 + "%";
const cap1 = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function mix(hex: string, branco: number) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((x) => Math.round(x + (255 - x) * branco));
  return "#" + c.map((x) => x.toString(16).padStart(2, "0")).join("");
}

export function renderProposta(V: V, cfg: Cfg, S: Settings, img: ImagensResolvidas, fontCss = ""): string {
  const { CLIENTES, OBRA, CIDADE, DATA, VALIDADE, A, MO_M2, BDI_PCT, BDI_MODO, BDI, SERV, IMP, IMPOSTOS_PCT, CR, PRAZO,
    LOG_MODO, LOGISTICA, LOG_TXT, TOT, TOT_GERAL, ENT_PCT, N_P, INTERVALO, DESC_AVISTA, ENTRADA, PARC, AVISTA, TITULO, TIPO, FASE, pav,
    MAT_M2, MAT } = V;
  const E = S.empresa;
  const COM_MAT = MAT > 0;
  const DENTRO = BDI_MODO === "por_dentro";
  const U_MO = DENTRO ? SERV / A : V.CUSTO / A;
  const V_MO = DENTRO ? SERV : V.CUSTO;
  const BDI_TXT = DENTRO ? `Incluso (${brl(BDI)})` : brl(BDI);
  const MULTI = pav.length > 1;
  const MED = V.MEDICOES as any[] | null;
  const PAV_TXT = pav.map((p: any) => `${p.nome.toLowerCase()} com ${m2(p.area)}`).join(", ");
  const AREA_TXT = MULTI ? `${m2(A)} de área construída (${PAV_TXT})` : `${m2(A)} de área construída`;
  const CRONO_TXT = V.INICIO_TXT ? `Início previsto em ${V.INICIO_TXT} e entrega estimada em ${V.ENTREGA_TXT}.` : "";
  const PAG_KPI = MED ? `${pct(ENT_PCT)} + ${MED.length}` : `${pct(ENT_PCT)} + ${N_P}`;
  const tituloCurto = TITULO.replace(/ no cinza$/i, "");

  const G = S.cores.primaria, D = S.cores.escura, MINT = S.cores.clara || mix(G, 0.88);

  // ---------- componentes ----------
  const H = (num: string, title: string, before = 0) =>
    `<div class="h" style="margin-top:${before}mm"><div class="hn">${num}</div><div class="ht">${esc(title)}</div></div>`;
  const P = (s: string, cls = "") => `<p class="${cls}">${rich(s)}</p>`;
  const caps = (s: string, style = "") => `<span class="caps" style="${style}">${esc(s)}</span>`;
  const kpis = (items: [string, string][]) =>
    `<div class="kpis">${items.map(([v, l]) => `<div class="kpi"><div class="kv">${t(v)}</div><div class="kl">${t(l)}</div></div>`).join("")}</div>`;
  const note = (title: string, lines: string[]) =>
    `<div class="note">${caps(title)}${lines.map((l) => `<p>${rich(l)}</p>`).join("")}</div>`;

  // ---------- capa ----------
  const capa = `
  <section class="page capa">
    <div class="ctop">
      <div><div class="caps" style="color:${D};letter-spacing:4pt">Proposta de serviço</div><div class="csub">Sistema Monolite EPS</div></div>
      <div class="cdata">${esc(DATA)}</div>
    </div>
    <div class="cimg" style="background-image:url('${img.capa}')"></div>
    <div class="cgreen">
      <div class="cpara">${esc(E.nome)} para ${t(CLIENTES)}</div>
      <div class="ctit">${t(TITULO)}<br>em Sistema Monolite EPS</div>
    </div>
    <div class="cdark">
      ${[["Cliente", CLIENTES], ["Obra", OBRA], ["Validade", `até ${VALIDADE}`]]
        .map(([k, v], i) => `<div class="ccol c${i}"><div class="caps" style="letter-spacing:3pt">${k}</div><div class="cval${i === 1 && String(v).length > 60 ? " small" : ""}">${t(v)}</div></div>`).join("")}
    </div>
  </section>`;

  // ---------- 01 / 02 ----------
  const s01 = [
    H("01", `Quem é a ${E.nome}`),
    ...S.textos.quemSomos.map((x) => P(x)),
    kpis(S.textos.kpis),
  ].join("");

  const DIAG: string[] = cfg.diagnostico && cfg.diagnostico.length ? cfg.diagnostico : [`${cap1(TIPO)} de ${AREA_TXT}, em ${OBRA}.`];
  const s02 = [
    H("02", "Diagnóstico do projeto", 9),
    ...DIAG.map((x) => P(x)),
    P(`A proposta é de mão de obra a ${brl(MO_M2)} por m² de área construída, do radier ${FASE}. As paredes são executadas em painel monolítico EPS e a base em radier, que a sondagem e o projeto estrutural confirmam antes do início. ${COM_MAT ? `Materiais e equipamentos são comprados pelo proprietário direto nos fornecedores; para planejamento, o material fica estimado em cerca de ${brl(MAT_M2)} por m² (${brl(MAT)}), fora do valor da ${E.nome}.` : "Materiais e equipamentos ficam por conta do proprietário."}${CRONO_TXT ? " " + CRONO_TXT : ""}`),
    kpis([[m2(A), "de área construída"], [brl(MO_M2), "por m² de mão de obra"], [`${PRAZO} dias`, V.INICIO_TXT ? `úteis, início em ${V.INICIO_TXT}` : `úteis, do radier ${FASE} (estimativa)`], [PAG_KPI, MED ? "entrada e medições quinzenais" : "entrada e parcelas quinzenais"]]),
    `<div class="center" style="margin-top:6mm"><img src="${img.casa}" style="width:106mm"></div>`,
  ].join("");

  // ---------- 03 / 04 ----------
  const DIF = S.textos.diferenciais.map(([a, b]) => [a, b.replace(/\{prazo\}/g, String(PRAZO))]);
  const s03 = [
    H("03", "Diferenciais aplicados à sua casa"),
    `<div class="grid2">${DIF.map(([a, b]) => `<div class="dif"><div class="dt">${esc(a)}</div><div class="dd">${rich(b)}</div></div>`).join("")}</div>`,
  ].join("");
  const s04 = [
    H("04", "Sistema construtivo", 10),
    P(`Cada camada da casa tem uma função. O radier assenta a obra, o painel de EPS com malhas de aço forma a parede estrutural e isolante${cfg.lajes || cfg.laje_cobertura ? ", a laje com EPS separa os pavimentos" : ""}, o reboco projetado fecha as duas faces e o telhado se apoia nas paredes da casa.`),
    `<div class="center"><img src="${img.infografico}" style="width:138mm"></div>`,
    `<p class="cap">Esquema ilustrativo do Sistema Monolite EPS. Detalhes executivos seguem o projeto da obra.</p>`,
  ].join("");

  // ---------- 05 / 06 ----------
  const INC = [
    "Execução do radier: preparo e compactação da base, lona, fôrmas, malha, arranques e concretagem",
    "Impermeabilização da base das paredes (caminho das paredes)",
    "Paredes em painel monolítico EPS, com telas de reforço, arranques e vergas",
    ...(cfg.lajes ? ["Laje de piso com EPS entre pavimentos: escoramento, vigotas, EPS e concretagem"] : []),
    ...(cfg.laje_cobertura ? ["Laje de cobertura com EPS: escoramento, vigotas, EPS e concretagem"] : []),
    "Infra elétrica e hidráulica: eletrodutos, caixas e tubulações de espera embutidos (sem fiação, quadro e disjuntores)",
    "Reboco projetado nas duas faces",
    ...(cfg.escopo_incluso_extra || []),
    `Mão de obra e acompanhamento técnico do ${E.responsavel}`,
  ];
  const NAO = [
    "Sondagem do solo e projeto estrutural; fundação profunda, se o projeto exigir (não incluso)",
    COM_MAT ? `Materiais da obra, comprados pelo proprietário direto no fornecedor (estimativa de ${brl(MAT)})` : "Materiais da obra: painéis, concreto, aço, argamassa, tubos e conexões",
    cfg.laje_cobertura ? "Telhado sobre a laje, rufos, calhas e condutores" : "Estrutura do telhado, telhas, rufos, calhas e condutores",
    "Piscina, muros de divisa, terraplenagem, aterro e contenções",
    "Locação de equipamentos (veja nota abaixo)",
    "Impermeabilização, esquadrias, pisos, revestimentos e pintura",
    "Instalação elétrica e hidráulica completa (fiação, quadro, louças e metais)",
    "Deck, paisagismo, calçadas e demais áreas externas",
    ...(cfg.escopo_nao_incluso_extra || []),
    "Projetos, aprovações, taxas do condomínio e água e energia do canteiro",
  ];
  const s05 = [
    H("05", "Escopo do serviço"),
    `<div class="escopo">
      <div><div class="eh" style="background:${G}">${caps("Incluso", "color:#fff;letter-spacing:4pt;font-size:8pt")}</div><ul>${INC.map((x) => `<li>${rich(x)}</li>`).join("")}</ul></div>
      <div><div class="eh" style="background:${D}">${caps("Não incluso", "color:#fff;letter-spacing:4pt;font-size:8pt")}</div><ul>${NAO.map((x) => `<li>${rich(x)}</li>`).join("")}</ul></div>
    </div>`,
    `<div style="height:3mm"></div>`,
    note("Equipamentos por conta do proprietário", [S.textos.equipamentos]),
  ].join("");
  const s06 = [
    H("06", "Como chegamos aos quantitativos", 9),
    P(`O levantamento é feito sobre o quadro de áreas da planta do projeto: ${AREA_TXT}. A metragem de parede em painel é estimada pelas paredes externas e internas de cada pavimento, com desconto de portas e janelas, e serve para dimensionar equipe e cronograma.`),
    P(cfg.observacoes_quantitativos || (cfg.laje_cobertura
      ? "Esta proposta considera a laje de cobertura com EPS dentro da mão de obra e o telhado sobre ela fora. Qualquer área a mais, como rooftop ou edícula, é orçada à parte."
      : `Esta proposta considera paredes até o respaldo e o telhado fora da mão de obra.${cfg.lajes ? "" : " Se o projeto prever laje de cobertura ou de piso com EPS, ou rooftop, o orçamento é revisto."}`)),
    P(`O valor da mão de obra é calculado por m² de área construída: ${brl(MO_M2)} sobre ${m2(A)}${DENTRO ? `, já com o BDI de ${pct(BDI_PCT)} incluído` : `, mais o BDI de ${pct(BDI_PCT)}`}. A metragem de parede, estimada em cerca de ${CR.PAREDE} m², serve para dimensionar equipe e cronograma e não altera o preço.`),
  ].join("");

  // ---------- 07 cronograma ----------
  const NCOL = CR.NCOL, STEP = PRAZO / NCOL;
  let gi = 0;
  const gantt = `<table class="gantt">
    <colgroup><col><col style="width:12.3mm">${Array.from({ length: NCOL }, () => `<col style="width:4.94mm">`).join("")}</colgroup>
    <thead><tr><th class="l">Atividade</th><th>Dias</th>${Array.from({ length: NCOL }, (_, i) => `<th class="n">${(i + 1) * STEP}</th>`).join("")}</tr></thead>
    <tbody>${CR.GANTT.map(([grp, acts]: [string, any[]]) => {
      const bar = gi++ % 2 === 0 ? G : D;
      return `<tr class="g"><td colspan="${NCOL + 2}">${caps(grp, "font-size:6.5pt;letter-spacing:3pt")}</td></tr>` +
        acts.map(([name, a, b, color]: [string, number, number, string?]) => `<tr><td class="l">${esc(name)}</td><td class="d">${a} a ${b}</td>${Array.from({ length: NCOL }, (_, i) => {
          const on = a <= (i + 1) * STEP && b > i * STEP;
          return `<td style="background:${on ? (color ? "#" + color : bar) : "#FAFAFA"}"></td>`;
        }).join("")}</tr>`).join("");
    }).join("")}</tbody></table>`;
  const s07 = [
    H("07", "Cronograma estimado"),
    V.INICIO_TXT ? kpis([[V.INICIO_TXT.replace(/ de (\d{4})$/, "/$1"), "início previsto"], [`${PRAZO} dias úteis`, `do radier ${FASE}`], [V.ENTREGA_TXT.replace(/ de (\d{4})$/, "/$1"), "entrega estimada"]]) + `<div style="height:3mm"></div>` : "",
    gantt,
    `<p class="cap" style="margin-top:2mm">Cada coluna equivale a ${STEP} dias úteis (segunda a sexta). Os dias da tabela também são dias úteis. Barras verdes e grafite mostram o período de cada atividade, com sobreposição planejada entre etapas para ganhar prazo. A barra cinza é a reserva para chuva e contratempos (${CR.FOLGA} dias úteis, cerca de ${Math.round(CR.FOLGA / CR.LIQUIDO * 100)}% sobre o prazo de execução). O prazo é calculado pela área a construir, cerca de ${CR.PAREDE} m² de parede em painel. Prazo total de ${PRAZO} dias úteis do radier ${FASE}, contados a partir da mobilização.${V.INICIO_TXT ? ` Com início em ${V.INICIO_TXT}, a entrega fica estimada para ${V.ENTREGA_TXT}; feriados e dias de chuva são absorvidos pela reserva.` : ""}</p>`,
  ].join("");

  // ---------- 08 orçamento ----------
  const budget = (label: string, rows: (string[] | { group: string })[], subtotal: string, extra: [string, string, boolean?][] = []) => `
    <div class="blabel">${caps(label, "font-size:8pt")}</div>
    <table class="bt">
      <colgroup><col><col style="width:19.4mm"><col style="width:10.6mm"><col style="width:28.2mm"><col style="width:33.5mm"></colgroup>
      <thead><tr><th class="l">Item</th><th>Qtd</th><th>Un</th><th>Unitário</th><th>Total</th></tr></thead>
      <tbody>
        ${rows.map((r) => "group" in r
          ? `<tr class="grp"><td colspan="5">${caps(r.group, "font-size:6.5pt;letter-spacing:3pt")}</td></tr>`
          : `<tr>${r.map((v, i) => `<td class="${i ? "r" : "l"}${i === 4 ? " b" : ""}">${t(v)}</td>`).join("")}</tr>`).join("")}
        <tr class="sub"><td colspan="4" class="l b">Subtotal</td><td class="r b">${t(subtotal)}</td></tr>
        ${extra.map(([k, v, h]) => `<tr class="${h ? "tot" : "sub"}"><td colspan="4" class="l b">${t(k)}</td><td class="r b">${t(v)}</td></tr>`).join("")}
      </tbody>
    </table>`;
  const MO_ROWS: (string[] | { group: string })[] = [
    { group: `${tituloCurto}: do radier ${FASE}` },
    ...(MULTI
      ? pav.map((p: any) => [`Pavimento ${p.nome.toLowerCase()}`, n2(p.area), "m²", brl(U_MO), brl(p.area * U_MO)])
      : [["Área construída", n2(A), "m²", brl(U_MO), brl(V_MO)]]),
  ];
  const MO_EXTRA: [string, string, boolean?][] = [
    [`BDI (${pct(BDI_PCT)}): administração, seguros, garantia e riscos${DENTRO ? ", dentro do valor por m²" : ""}`, BDI_TXT],
    ...(DENTRO ? [] : [["Valor dos serviços com BDI", brl(SERV)] as [string, string]]),
    [`Impostos (${pct(IMPOSTOS_PCT)})`, brl(IMP)],
    ...(LOG_MODO === "embutida" ? [["Logística, estadia e alimentação (estimativa)", brl(LOGISTICA)] as [string, string]] : []),
    ["Total do investimento", brl(TOT), true],
  ];
  const s08 = [
    H("08", "Orçamento detalhado"),
    budget("Mão de obra de construção", MO_ROWS, brl(V_MO), MO_EXTRA),
    LOG_MODO === "a_parte" ? budget("Logística (valor à parte do total)", [["Logística: ida e volta, estadia e alimentação durante a obra", "1", "vb", brl(LOGISTICA), brl(LOGISTICA)]], brl(LOGISTICA), [["Soma geral (total do investimento + logística)", brl(TOT_GERAL), true]]) : "",
    `<p class="cap">Inclui radier, paredes${cfg.lajes || cfg.laje_cobertura ? ", lajes" : ""}, reboco e infra elétrica e hidráulica embutida, com acompanhamento técnico.</p>`,
    budget("Fundação", [
      ["Execução do radier", "1", "vb", "Incluso", "Na mão de obra"],
      ["Sondagem do solo (SPT) e projeto estrutural", "1", "vb", "Não incluso", "Não incluso"],
      ["Fundação profunda, se o projeto estrutural exigir", "1", "vb", "Não incluso", "Não incluso"],
    ], "Não incluso"),
    budget("Materiais e equipamentos", [
      COM_MAT ? ["Materiais da obra, estimativa (painéis EPS, concreto, aço, argamassa, tubos e conexões)", n2(A), "m²", brl(MAT_M2), brl(MAT)]
        : ["Materiais da obra (painéis EPS, concreto, aço, argamassa, tubos e conexões)", "1", "vb", "Proprietário", "Proprietário"],
      ["Locação de betoneira, escoras, compressor e máquina de projeção", "1", "vb", "Proprietário", "Proprietário"],
    ], COM_MAT ? `${brl(MAT)} (estimativa, pago ao fornecedor)` : "Por conta do proprietário"),
    `<p class="cap" style="margin-top:3mm">Valores válidos para o escopo e as quantidades descritas; alteração de projeto ou área implica novo cálculo. A execução do radier está incluída na mão de obra. Sondagem, projeto estrutural e eventual fundação profunda serão orçados depois do resultado da sondagem. Materiais e equipamentos são comprados e locados pelo proprietário, com indicação de fornecedores pela ${esc(E.nome)}.${COM_MAT ? " O valor de material é uma estimativa aproximada para planejamento e não faz parte do pagamento à " + esc(E.nome) + "." : ""}</p>`,
  ].join("");

  // ---------- 09 investimento ----------
  const iline = (k: string, v: string) => `<tr><td>${t(k)}</td><td class="r">${t(v)}</td></tr>`;
  const LOG_RESUMO = ({ a_parte: " Logística à parte.", embutida: " Logística incluída.", nenhuma: "", a_definir: " Logística a definir." } as Record<string, string>)[LOG_MODO];
  const NOTA_LOG = ({
    a_parte: [`**Logística à parte:** ${brl(LOGISTICA)}, fora do total do investimento, da entrada e das parcelas. Cobre ${LOG_TXT}.`],
    embutida: [`**Logística embutida:** ${brl(LOGISTICA)} (estimativa) para ${LOG_TXT}, já somada ao total, à entrada e às parcelas.`],
    nenhuma: [],
    a_definir: [`**Logística a definir:** depende da cidade da obra, ${PEND}. Até 150 km de São Paulo o custo fica dentro da mão de obra; acima disso, ${LOG_TXT} entram em linha própria, fora do total, da entrada e das parcelas.`],
  } as Record<string, string[]>)[LOG_MODO];
  const optCard = (k: string, title: string, lines: string[]) =>
    `<div class="opt">${caps(k, "font-size:7pt;letter-spacing:3pt")}<div class="ot">${t(title)}</div>${lines.map((l) => `<div>${t(l)}</div>`).join("")}</div>`;
  const pagTable = MED
    ? (() => {
      const per = (m: any) => (m.ultima ? `Dias ${m.ini} a ${PRAZO}, na entrega` : `Dias ${m.ini} a ${m.fim}`);
      const rows = [["Entrada", "Assinatura", "Mobilização da equipe e reserva de agenda", pct(ENT_PCT), brl(ENTRADA)],
        ...MED.map((m) => [`${m.medicao}ª medição`, per(m), m.servicos, (m.pct * 100).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "%", brl(m.valor)])];
      return `<div class="blabel">${caps("Cronograma físico-financeiro, opção 1: medição quinzenal", "font-size:7pt;letter-spacing:3pt")}</div>
        <p class="cap" style="font-style:normal;margin-bottom:1.5mm">Cada medição paga o que foi executado na quinzena, conforme o cronograma da seção 07 (dias úteis contados da mobilização). Os valores abaixo são a previsão; a medição confere o avanço real em obra antes do pagamento.</p>
        <table class="pt med"><colgroup><col style="width:20.3mm"><col style="width:27.3mm"><col><col style="width:15mm"><col style="width:30mm"></colgroup>
        <thead><tr><th class="l">Parcela</th><th class="l">Período</th><th class="l">Serviços previstos</th><th>%</th><th>Valor</th></tr></thead>
        <tbody>${rows.map((r) => `<tr>${r.map((v, i) => `<td class="${i >= 3 ? "r" : "l"}${i === 4 ? " b" : ""}">${t(v)}</td>`).join("")}</tr>`).join("")}
        <tr class="ptot"><td class="l">Total</td><td></td><td></td><td class="r">100%</td><td class="r">${brl(TOT)}</td></tr></tbody></table>`;
    })()
    : (() => {
      const rows = [[`Entrada (${pct(ENT_PCT)})`, "Na assinatura do contrato", brl(ENTRADA)],
        ...Array.from({ length: N_P }, (_, i) => [`${i + 1}ª parcela`, `${(i + 1) * INTERVALO}º dia após a mobilização`, brl(i === N_P - 1 ? V.PARC_ULT : PARC)])];
      return `<div class="blabel">${caps(`Cronograma de pagamento, opção 1: entrada e ${N_P} parcelas`, "font-size:7pt;letter-spacing:3pt")}</div>
        <table class="pt"><colgroup><col style="width:38.8mm"><col style="width:77.6mm"><col></colgroup>
        <thead><tr><th class="l">Parcela</th><th class="l">Vencimento</th><th>Valor</th></tr></thead>
        <tbody>${rows.map((r) => `<tr><td class="l">${t(r[0])}</td><td class="l">${t(r[1])}</td><td class="r b">${t(r[2])}</td></tr>`).join("")}
        <tr class="ptot"><td class="l">Total</td><td></td><td class="r">${brl(TOT)}</td></tr></tbody></table>`;
    })();
  const s09 = [
    H("09", "Investimento"),
    `<div class="hero">${caps("Investimento total", "letter-spacing:4pt")}<div class="hv">${t(brl(TOT))}</div><div class="hs">Mão de obra do radier ${FASE} (${m2(A)}). Valor com BDI de ${pct(BDI_PCT)} e impostos de ${pct(IMPOSTOS_PCT)}.${LOG_RESUMO} Sondagem, projeto estrutural e materiais à parte.</div></div>`,
    `<table class="inv"><colgroup><col><col style="width:45.9mm"></colgroup><tbody>
      ${iline(`Mão de obra, com radier (${m2(A)} x ${brl(U_MO)})`, brl(V_MO))}
      ${iline(`BDI (${pct(BDI_PCT)}): administração, seguros, garantia e riscos${DENTRO ? ", já incluso na mão de obra" : ""}`, BDI_TXT)}
      ${iline(`Impostos (${pct(IMPOSTOS_PCT)})`, brl(IMP))}
      ${LOG_MODO === "embutida" ? iline("Logística, estadia e alimentação (estimativa)", brl(LOGISTICA)) : ""}
      ${iline("Sondagem e projeto estrutural", "Não incluso")}
      ${iline("Materiais e equipamentos", "Por conta do proprietário")}
      <tr class="itot"><td>Total</td><td class="r">${t(brl(TOT))}</td></tr>
      ${LOG_MODO === "a_definir" ? iline("Logística, à parte do total (a definir conforme a cidade da obra)", PEND) : ""}
      ${LOG_MODO === "a_parte" ? iline("Logística, à parte do total (ida e volta, estadia e alimentação)", brl(LOGISTICA)) + iline("Soma geral (total + logística)", brl(TOT_GERAL)) : ""}
      ${COM_MAT ? iline(`Material, estimativa comprada pelo cliente no fornecedor (${m2(A)} x ${brl(MAT_M2)})`, brl(MAT)) + iline("Custo estimado da obra (total + material)", brl(TOT_GERAL + MAT)) : ""}
    </tbody></table>`,
    note(LOG_MODO === "nenhuma" ? (COM_MAT ? "BDI, impostos, material e pagamento à vista" : "BDI, impostos e pagamento à vista") : "BDI, impostos, logística e pagamento à vista", [
      `**BDI de ${pct(BDI_PCT)}:** cobre a administração da obra, seguros, garantia dos serviços e uma reserva para riscos de execução. É a margem de segurança usada nos orçamentos de construção, mostrada em linha própria para ficar transparente.`,
      `**Impostos embutidos:** a entrada e ${MED ? "as medições" : "as parcelas"} já incluem o BDI e os impostos de ${pct(IMPOSTOS_PCT)} (${brl(IMP)}), calculados sobre os serviços com BDI.`,
      ...(COM_MAT ? [`**Material, só estimativa:** a ${E.nome} não fornece material. O cliente compra direto no fornecedor, fora do total e das parcelas.`] : []),
      ...NOTA_LOG,
      `**Pagamento à vista com ${pct(DESC_AVISTA)} de desconto:** ${brl(AVISTA)} no Pix, ${brl(TOT - AVISTA)} a menos que o total de ${brl(TOT)}.${LOG_MODO === "a_parte" ? " A logística é paga à parte." : LOG_MODO === "a_definir" ? " A logística, quando houver, é paga à parte." : ""}`,
    ]),
    `<div class="opts">
      ${MED
        ? optCard("Opção 1", `Entrada de ${pct(ENT_PCT)} e medições quinzenais`, [`Entrada de ${brl(ENTRADA)} na assinatura`, `${MED.length} medições pelo serviço executado em cada quinzena, a última na entrega`])
        : optCard("Opção 1", `Entrada de ${pct(ENT_PCT)} e ${N_P} parcelas`, [`Entrada de ${brl(ENTRADA)} na assinatura`, Math.abs(V.PARC_ULT - PARC) >= 0.005 ? `${N_P} parcelas de ${brl(PARC)} (última ${brl(V.PARC_ULT)})` : `${N_P} parcelas de ${brl(PARC)} a cada ${INTERVALO} dias`])}
      ${optCard("Opção 2", `À vista via Pix, com ${pct(DESC_AVISTA)} de desconto`, [`${brl(AVISTA)} em pagamento único`, `Desconto de ${brl(TOT - AVISTA)} sobre ${brl(TOT)}`])}
    </div>`,
    pagTable,
  ].join("");

  // ---------- 10 / 11 ----------
  const STEPS = [
    ["Aprovação", `${CLIENTES} ${/ e |,/.test(CLIENTES) ? "aprovam" : "aprova"} esta proposta`],
    ["Sondagem e projeto estrutural", "Confirmam o radier antes do início da obra"],
    ["Contrato e mobilização", V.INICIO_TXT ? `Início previsto em ${V.INICIO_TXT}, pelo radier, e contagem dos ${PRAZO} dias úteis` : `Início da obra pelo radier e dos ${PRAZO} dias úteis`],
  ];
  const validadeDias = cfg.validade_dias || S.padroes.validadeDias || 15;
  const s10 = [
    H("10", "Próximos passos"),
    `<div class="steps">${STEPS.map(([a, b], i) => `<div class="step"><div class="sn">${i + 1}</div><div class="st">${esc(a)}</div><div class="sd">${t(b)}</div></div>`).join("")}</div>`,
    `<div style="height:5mm"></div>`,
    note("Financiamento disponível", S.textos.financiamento),
    `<div style="height:5mm"></div>`,
    `<div class="contato">${caps("Validade e contato", "letter-spacing:4pt")}
      <div class="cv">Proposta válida por ${validadeDias} dias, até ${esc(VALIDADE)}.</div>
      <div><span>Responsável comercial: </span><b>${esc(E.responsavel)}, ${esc(E.nome)}</b></div>
      ${E.instagram ? `<div><span>Instagram: </span><b>${esc(E.instagram)}</b></div>` : ""}
      ${E.site ? `<div><span>Site: </span><b>${esc(E.site)}</b></div>` : ""}
    </div>`,
  ].join("");
  const s11 = [
    H("11", "Aceite", 10),
    P(S.textos.aceite),
    `<p>${esc(CIDADE || "____________________")}, ______ de ____________________ de ${V.ANO}.</p>`,
    `<div class="sign"><div><b>${t(V.ASSINATURA)}</b><span>Contratante</span></div><div><b>${esc(E.nome)}</b><span>Responsável comercial</span></div></div>`,
  ].join("");

  // ---------- páginas ----------
  const header = `<header><img src="${img.logo}"><div>Proposta ${t(CLIENTES)}  |  ${t(TITULO)} em Monolite EPS</div></header>`;
  const pages = [s01 + s02, s03 + s04, s05 + s06, s07, s08, s09, s10 + s11];
  const corpo = pages.map((c, i) => `
  <section class="page">
    ${header}
    <div class="content"><div class="inner">${c}</div></div>
    <footer><span>${esc(E.nome)}  |  ${esc(E.site)}</span><span>Página <b>${i + 2}</b></span></footer>
  </section>`).join("");

  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<title>Proposta ${esc(E.nome)} - ${esc(CLIENTES)}</title>
<style>
${fontCss}
@page { size: A4; margin: 0 }
:root { --g:${G}; --d:${D}; --mint:${MINT}; --tile:#F3F3F3; --grey:#6B6B69 }
* { box-sizing: border-box; margin: 0; padding: 0 }
html { background: #E9E9E7 }
body { font-family: Carlito, Calibri, "Segoe UI", Arial, sans-serif; color: var(--d); font-size: 10pt; line-height: 1.25; -webkit-print-color-adjust: exact; print-color-adjust: exact }
mark { background: #FFF200; color: var(--d) }
b { font-weight: 700 }
.page { width: 210mm; height: 297mm; background: #fff; position: relative; overflow: hidden; page-break-after: always; break-after: page; margin: 0 auto }
@media screen { .page { margin: 6mm auto; box-shadow: 0 1px 3px rgba(0,0,0,.12) } }
@media print { html { background: #fff } }
.caps { text-transform: uppercase; font-size: 7.5pt; font-weight: 700; color: var(--g); letter-spacing: 2.5pt; display: block }
p { margin: 0 0 2.5mm; line-height: 1.32 }
p.cap { font-size: 7.5pt; font-style: italic; color: var(--grey); line-height: 1.3 }
.center { text-align: center }

/* capa */
.capa { display: flex; flex-direction: column }
.ctop { height: 22.9mm; display: flex; justify-content: space-between; padding: 7.6mm 12mm 0; align-items: flex-start }
.ctop > div:first-child { padding-top: 0 }
.ctop .caps { font-size: 7.5pt; margin-top: 0 }
.csub { font-size: 7pt; font-weight: 700; color: var(--g); margin-top: .7mm }
.cdata { font-size: 7.5pt; color: var(--grey) }
.cimg { height: 118.1mm; background-size: cover; background-position: center }
.cgreen { background: var(--g); height: 68.8mm; padding: 0 12mm; display: flex; flex-direction: column; justify-content: center; color: #fff }
.cpara { font-size: 8pt; font-weight: 700; letter-spacing: 1.5pt; margin-bottom: 4.6mm }
.ctit { font-size: 20pt; font-weight: 700; line-height: 1.05 }
.cdark { background: var(--d); flex: 1; display: grid; grid-template-columns: 52.9mm 82.9mm 1fr; align-items: center; color: #fff; padding: 0 12mm }
.ccol { padding-right: 2mm; align-self: center }
.ccol .caps { margin-bottom: 2mm }
.cval { font-size: 12pt; font-weight: 700; line-height: 1.33 }
.cval.small { font-size: 10pt }

/* páginas internas */
header { position: absolute; top: 8.8mm; left: 20mm; right: 20mm }
header img { width: 9mm; height: 9mm; object-fit: contain; display: block }
header div { text-align: right; font-size: 7pt; color: var(--grey); border-bottom: 1pt solid var(--g); padding-bottom: 1.4mm; white-space: pre }
footer { position: absolute; bottom: 8.8mm; left: 20mm; right: 20mm; display: flex; justify-content: space-between; font-size: 7pt; color: var(--grey); white-space: pre }
footer b { font-size: 9pt; color: var(--d); font-weight: 400 }
.content { position: absolute; top: 26.5mm; left: 20mm; right: 20mm; bottom: 19.4mm; overflow: hidden }
.inner { transform-origin: top left }

.h { display: flex; height: 10.9mm; margin-bottom: 3.5mm }
.hn { width: 13.4mm; background: var(--g); color: #fff; font-weight: 700; font-size: 12pt; display: flex; align-items: center; justify-content: center }
.ht { flex: 1; display: flex; align-items: center; padding-left: 3.9mm; font-size: 14pt; font-weight: 700; border-bottom: .75pt solid #CFCFCF }

.kpis { display: flex; gap: 1.8mm; margin: 1mm 0 0 }
.kpi { flex: 1; background: var(--tile); border-top: 2.25pt solid var(--g); text-align: center; padding: 3.4mm 1mm }
.kv { font-size: 17pt; font-weight: 700; color: var(--g); line-height: 1.1; margin-bottom: .5mm }
.kl { font-size: 7.5pt; color: var(--grey) }

.note { background: var(--mint); border-left: 3pt solid var(--g); padding: 2.8mm 4.9mm }
.note .caps { margin-bottom: 1.4mm }
.note p { font-size: 9pt; line-height: 1.25; margin: 0 0 1mm }
.note p:last-child { margin-bottom: 0 }

.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 2.5mm }
.dif { background: var(--mint); padding: 3.5mm 4.2mm }
.dt { color: var(--g); font-weight: 700; font-size: 10.5pt; margin-bottom: 1mm }
.dd { font-size: 9pt; line-height: 1.28 }

.escopo { display: grid; grid-template-columns: 1fr 1fr; gap: 1mm }
.eh { height: 8.8mm; display: flex; align-items: center; padding-left: 4.2mm }
.escopo ul { background: var(--tile); list-style: none; padding: 2.8mm 3.5mm 2mm 2.8mm; height: calc(100% - 8.8mm) }
.escopo li { position: relative; padding-left: 5mm; font-size: 9.5pt; line-height: 1.28; margin-bottom: 1.6mm }
.escopo li::before { content: ""; position: absolute; left: 1.6mm; top: 1.5mm; width: 1.6mm; height: 1.6mm; border-radius: 50%; background: var(--g) }

table { border-collapse: collapse; width: 100%; table-layout: fixed }
.gantt td, .gantt th { border: .5pt solid #E2E2E2; font-size: 7pt; line-height: 1.1; height: 4.6mm; padding: 0 }
.gantt th { background: var(--d); color: #fff; font-weight: 700; text-align: center }
.gantt th.n { font-size: 5pt }
.gantt .l { text-align: left; padding: .4mm 1.2mm }
.gantt td.d { text-align: center; color: var(--grey) }
.gantt tr.g td { background: var(--mint); padding: .6mm 1.2mm; height: 4.4mm }

.blabel { margin: 2mm 0 1.4mm }
.bt th { background: var(--d); color: #fff; font-size: 8.5pt; font-weight: 700; text-align: right; padding: 1mm 2.1mm }
.bt td { font-size: 8.5pt; padding: 1mm 2.1mm; border-bottom: .5pt solid #E2E2E2; vertical-align: middle }
.bt th.l, .bt td.l { text-align: left }
.bt .r { text-align: right }
.bt .b { font-weight: 700 }
.bt tr.sub td { background: var(--tile); border: 0 }
.bt tr.tot td { background: var(--d); color: #fff; border: 0 }
.bt tr.tot td:last-child { background: var(--g) }
.bt + p.cap { margin-top: 1.4mm }
.bt { margin-bottom: 3.5mm }

.hero { background: var(--d); padding: 3.5mm 8.5mm; color: #fff }
.hero .caps { margin-bottom: 1.6mm }
.hv { font-size: 28pt; font-weight: 700; line-height: 1.1; margin-bottom: 1.6mm }
.hs { font-size: 8.5pt; color: #E4E4E4; line-height: 1.3 }
.inv { margin: 1mm 0 }
.inv td { background: var(--tile); font-size: 8.5pt; font-weight: 700; padding: 1mm 2.8mm; border-bottom: .75pt solid #fff }
.inv .r { text-align: right }
.inv tr.itot td { background: var(--d); color: #fff; font-size: 9.5pt; padding: 1.9mm 2.8mm }
.inv tr.itot td.r { background: var(--g); font-size: 10.5pt }
.opts { display: grid; grid-template-columns: 1fr 1fr; gap: 1mm; margin: 1mm 0 }
.opt { background: var(--mint); padding: 2mm 3.5mm; font-size: 9pt }
.opt .caps { margin-bottom: .7mm }
.ot { font-size: 11pt; font-weight: 700; margin-bottom: 1.4mm }
.pt th { background: var(--d); color: #fff; font-size: 8.5pt; font-weight: 700; text-align: right; padding: .6mm 2.1mm }
.pt td { font-size: 8.5pt; padding: .6mm 2.1mm; border-bottom: .5pt solid #E2E2E2 }
.pt.med th, .pt.med td { font-size: 7.5pt; padding: .4mm 1.8mm }
.pt .l { text-align: left }
.pt .r { text-align: right }
.pt .b { font-weight: 700 }
.pt tr.ptot td { background: var(--mint); color: var(--g); font-weight: 700; border: 0 }

.steps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1mm }
.step { background: var(--tile); border-top: 2.25pt solid var(--g); padding: 3.5mm 2.8mm 3.5mm 3.9mm }
.sn { font-size: 18pt; font-weight: 700; color: var(--g); line-height: 1.1; margin-bottom: 1mm }
.st { font-size: 10pt; font-weight: 700; margin-bottom: .7mm }
.sd { font-size: 8.5pt; color: var(--grey); line-height: 1.3 }
.contato { background: var(--d); color: #fff; padding: 4.9mm 8.5mm; font-size: 9pt }
.contato .caps { margin-bottom: 2mm }
.contato .cv { font-size: 10.5pt; margin-bottom: 2mm }
.contato div span { color: #CFCFCF }
.contato > div { margin-bottom: .7mm }
.sign { display: grid; grid-template-columns: 1fr 1fr; gap: 10.6mm; margin-top: 19mm }
.sign div { border-top: .75pt solid var(--d); padding-top: 1.8mm; font-size: 8.5pt }
.sign span { display: block; font-size: 7.5pt; color: var(--grey) }
</style></head><body>
${capa}
${corpo}
<script>
(function () {
  function ajustar() {
    document.querySelectorAll('.content').forEach(function (c) {
      var i = c.querySelector('.inner');
      i.style.transform = ''; i.style.width = '';
      var h = i.scrollHeight, max = c.clientHeight;
      if (h > max) { var k = max / h; i.style.transform = 'scale(' + k + ')'; i.style.width = (100 / k) + '%'; }
    });
    window.__pronto = true;
  }
  var imgs = Array.prototype.slice.call(document.images).filter(function (im) { return !im.complete; });
  var esperas = imgs.map(function (im) { return new Promise(function (r) { im.onload = im.onerror = r; }); });
  Promise.all(esperas.concat([document.fonts ? document.fonts.ready : Promise.resolve()])).then(ajustar);
})();
</script>
</body></html>`;
}

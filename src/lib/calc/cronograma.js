// Cronograma proporcional FASTBUILD (Sistema Monolite EPS)
// Calcula as fases da obra a partir das áreas por pavimento, da complexidade e da fase (cinza ou acabado).
// Prazo = soma das fases proporcionais à área (com sobreposição planejada) + folga para imprevistos.
// Produtividades são ESTIMATIVAS para uma equipe padrão de 6 pessoas em obra; validar com o Ronildo e o engenheiro.

const PREMISSAS = {
  paredePorM2: 1.6,        // m² de parede em painel por m² de área construída (descontadas aberturas); usar o valor real da planta quando houver
  facesInternas: 1.55,     // m² de face interna rebocada por m² de parede (paredes internas têm duas faces internas)
  facesExternas: 0.45,     // m² de face externa rebocada por m² de parede
  radierPrep: 60,          // m²/dia: preparo e compactação da base
  radierArmacao: 40,       // m²/dia: lona, fôrmas, malha e arranques
  radierCura: 7,           // dias: concretagem e cura mínima antes de carregar o radier
  impermBase: 120,         // m² de parede/dia: impermeabilização da base das paredes
  montagem: 15,            // m² de parede/dia: montagem dos painéis com arranques, escoras, recortes e prumo
  telas: 25,               // m² de parede/dia: telas de reforço, vergas e prumo final
  infraDias: 12,           // dias úteis por pavimento (regra do Gabriel), proporcional acima de infraAreaRef
  infraAreaRef: 200,       // m² de pavimento cobertos pelos 12 dias
  lajeMontagem: 20,        // m²/dia: escoramento, vigotas e EPS da laje
  lajeCura: 7,             // dias: concretagem e cura da laje antes de carregar
  rebocoInterno: 30,       // m² de face/dia: reboco projetado interno (chapisco e emboço)
  rebocoExterno: 18,       // m² de face/dia: reboco projetado externo, com andaime
  contrapiso: 40,          // m²/dia (acabado)
  revestimento: 12,        // m²/dia de piso e parede molhada (acabado)
  pintura: 80,             // m² de face/dia (acabado)
  folgaPct: 0.15,          // gordura sobre o prazo líquido
  folgaMin: 10,            // dias úteis mínimos de gordura
};
const COMPLEXIDADE = { simples: 1.0, media: 1.15, alta: 1.3 };

const ceil = Math.ceil;
const fit = (P, ncolMax) => { // menor prazo >= P que divide em colunas inteiras no Gantt (a sobra vai para a gordura)
  const ncolMin = ncolMax - 6;
  for (let p = P; ; p++) for (let n = ncolMax; n >= ncolMin; n--) if (p % n === 0) return { prazo: p, ncol: n };
};

// cfg: { pavimentos: [{ nome, area, parede? }], lajes, lajeCobertura, acab, complexidade, inicio, premissas }
function calcFases(cfg) {
  const p = { ...PREMISSAS, ...(cfg.premissas || {}) };
  const K = COMPLEXIDADE[cfg.complexidade || 'media'] || 1.15;
  const d = (q, rate, min = 2) => Math.max(min, ceil(q / rate * K));
  const pav = cfg.pavimentos.map(x => ({ ...x, parede: x.parede || x.area * p.paredePorM2 }));
  const t0 = cfg.inicio || 1;
  const G = [];
  // Radier
  const rad = pav[0].area;
  const mob = [t0, t0 + 2 + ceil(rad / 100) - 1];
  const prep = [mob[0] + 2, mob[0] + 2 + d(rad, p.radierPrep, 3) - 1];
  const arm = [prep[1] - 1, prep[1] - 1 + d(rad, p.radierArmacao, 4) - 1];
  const cur = [arm[1], arm[1] + p.radierCura - 1];
  G.push(['Radier', [['Mobilização, limpeza e marcação', ...mob], ['Preparo e compactação da base', ...prep], ['Lona, fôrmas, malha e arranques', ...arm], ['Concretagem e cura do radier', ...cur]]]);
  // Pavimentos, lajes e infra
  const infra = [];
  let livre = cur[1] + 1;
  let fimEstrutura = cur[1];
  const fimTelas = [];
  let fimMontagem = 0;
  pav.forEach((pv, i) => {
    const acts = [];
    if (i === 0) {
      const imp = [livre, livre + d(pv.parede, p.impermBase, 3) - 1];
      acts.push(['Impermeabilização da base das paredes', ...imp]);
      livre = imp[0] + 2;
    }
    const dm = d(pv.parede, p.montagem, 5);
    const mont = [livre, livre + dm - 1];
    const tIni = mont[0] + ceil(dm * 0.4);
    const tel = [tIni, Math.max(tIni + d(pv.parede, p.telas, 3) - 1, mont[1] + 3)];
    acts.push([`Montagem dos painéis${pav.length > 1 ? ' do ' + pv.nome.toLowerCase() : ''}`, ...mont], ['Telas de reforço, vergas e prumo', ...tel]);
    G.push([pav.length > 1 ? pv.nome : 'Paredes', acts]);
    const di = Math.max(p.infraDias, ceil(p.infraDias * pv.area / p.infraAreaRef));
    const iIni = mont[0] + ceil(dm * 0.3);
    infra.push([`${pv.nome}: eletrodutos, caixas e esperas`, iIni, iIni + di - 1]);
    fimTelas.push(tel[1]);
    fimMontagem = mont[1];
    fimEstrutura = Math.max(fimEstrutura, tel[1]);
    const prox = pav[i + 1];
    if (prox && cfg.lajes) {
      const lm = [mont[1] + 1, mont[1] + d(prox.area, p.lajeMontagem, 5)];
      const lc = [lm[1] + 1, lm[1] + p.lajeCura];
      G.push([`Laje do piso ${prox.nome.toLowerCase()}`, [['Escoramento, vigotas e EPS da laje', ...lm], ['Concretagem e cura da laje', ...lc]]]);
      livre = lc[1] + 1;
    } else if (prox) {
      livre = mont[1] + 1;
    }
  });
  if (cfg.lajeCobertura) {
    const top = pav[pav.length - 1];
    const lm = [fimEstrutura + 1, fimEstrutura + d(top.area, p.lajeMontagem, 5)];
    const lc = [lm[1] + 1, lm[1] + p.lajeCura];
    G.push(['Laje de cobertura', [['Escoramento, vigotas e EPS da laje', ...lm], ['Concretagem e cura da laje', ...lc]]]);
    fimEstrutura = lc[1];
  }
  G.push(['Infra elétrica e hidráulica', infra]);
  // Reboco
  const parTot = pav.reduce((s, x) => s + x.parede, 0);
  const ultimo = pav[pav.length - 1];
  // equipe única: o reboco começa quando a montagem de todos os pavimentos termina
  const riIni = Math.max(fimTelas[0], infra[0][2], fimMontagem) + 1;
  const riDur = d(parTot * p.facesInternas, p.rebocoInterno, 5);
  const riFim = Math.max(riIni + riDur - 1, Math.max(fimTelas[fimTelas.length - 1], infra[infra.length - 1][2]) + d(ultimo.parede * p.facesInternas, p.rebocoInterno, 3));
  const reIni = Math.max(riIni + 5, cfg.lajeCobertura ? fimEstrutura + 1 : 0);
  const reFim = Math.max(reIni + d(parTot * p.facesExternas, p.rebocoExterno, 4) - 1, fimEstrutura + 3);
  G.push(['Reboco', [['Reboco interno', riIni, riFim], ['Reboco externo', reIni, reFim]]]);
  let fim = Math.max(riFim, reFim);
  // Acabamento
  if (cfg.acab) {
    const A = pav.reduce((s, x) => s + x.area, 0);
    const a0 = riIni + ceil((riFim - riIni) * 0.6);
    const cp = [a0, a0 + d(A, p.contrapiso, 4) - 1];
    const fi = [a0 + 3, a0 + 3 + Math.max(8, d(A, 40)) - 1];
    const rv = [cp[1] + 1, cp[1] + d(A, p.revestimento, 6)];
    const es = [rv[0] + ceil((rv[1] - rv[0]) * 0.4), rv[0] + ceil((rv[1] - rv[0]) * 0.4) + Math.max(8, d(A, 40)) - 1];
    const pi = [Math.max(reFim, rv[0] + 5), Math.max(reFim, rv[0] + 5) + d(parTot * (p.facesInternas + p.facesExternas), p.pintura, 6) - 1];
    const lo = [rv[1] - 2, rv[1] - 2 + Math.max(6, d(A, 50)) - 1];
    G.push(['Acabamento', [['Contrapiso e regularização', ...cp], ['Fiação, quadro e tubulações finais', ...fi], ['Pisos e revestimentos', ...rv], ['Portas e janelas', ...es], ['Selador e pintura', ...pi], ['Louças, metais e bancadas', ...lo]]]);
    fim = Math.max(fim, rv[1], es[1], pi[1], lo[1]);
  }
  return { grupos: G, fimLiquido: fim, K, premissas: p, paredeTotal: parTot, area: pav.reduce((s, x) => s + x.area, 0) };
}

// Fecha o cronograma: gordura, limpeza, entrega e ajuste do prazo às colunas do Gantt
function fecharCronograma(grupos, fimLiquido, cfg = {}) {
  const p = { ...PREMISSAS, ...(cfg.premissas || {}) };
  const area = cfg.area || 0;
  const limp = Math.max(4, ceil(area / 100));
  const folga0 = Math.max(p.folgaMin, Math.round((fimLiquido - (cfg.inicio || 1) + 1) * p.folgaPct));
  const { prazo, ncol } = fit(fimLiquido + folga0 + limp + 2, cfg.acab ? 18 : 24);
  const fimFolga = prazo - limp - 2;
  const entrega = [
    ['Reserva para chuva e contratempos', fimLiquido + 1, fimFolga, 'B9BDB9'],
    ['Limpeza e vistoria final', fimFolga + 1, fimFolga + limp],
    [cfg.entregaTxt || (cfg.acab ? 'Entrega da obra acabada' : 'Entrega da obra no cinza'), prazo - 1, prazo],
  ];
  return { GANTT: [...grupos, ['Entrega', entrega]], PRAZO: prazo, NCOL: ncol, FOLGA: fimFolga - fimLiquido, LIQUIDO: fimLiquido };
}

function calcCronograma(cfg) {
  const f = calcFases(cfg);
  const c = fecharCronograma(f.grupos, f.fimLiquido, { ...cfg, area: f.area });
  return { ...c, K: f.K, PAREDE: Math.round(f.paredeTotal), premissas: f.premissas };
}

export { calcCronograma, calcFases, fecharCronograma, PREMISSAS, COMPLEXIDADE };

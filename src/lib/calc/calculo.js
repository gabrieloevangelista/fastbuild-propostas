// Cálculo central da proposta FASTBUILD a partir do config.json.
// Usado pelo gerar.js (Word e valores.json) e pelo modo resumo (conferência antes de gerar os arquivos).
import { calcCronograma } from './cronograma.js';
import { calcLogistica } from './logistica.js';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const dataExt = d => `${d.getDate() === 1 ? '1º' : d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
const mesExt = d => `${MESES[d.getMonth()]} de ${d.getFullYear()}`;
const util = d => d.getDay() !== 0 && d.getDay() !== 6;
function primeiroDiaUtil(ano, mes) { const d = new Date(ano, mes - 1, 1, 12); while (!util(d)) d.setDate(d.getDate() + 1); return d; }
function somaDiasUteis(d0, n) { const d = new Date(d0); let c = 1; while (c < n) { d.setDate(d.getDate() + 1); if (util(d)) c++; } return d; }
const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');

// Peso de mão de obra por dia de cada atividade (estimativa): cura e reserva quase não têm equipe trabalhando.
function pesoAtividade(nome) {
  if (/Reserva/i.test(nome) || /^Entrega/i.test(nome)) return 0;
  if (/cura/i.test(nome)) return 0.3;
  if (/Mobiliza/i.test(nome)) return 0.6;
  if (/eletrodutos/i.test(nome)) return 0.6;
  return 1;
}
function rotuloServico(grupo, atv) {
  if (/Reboco/.test(grupo)) return atv.toLowerCase();
  if (/Infra/.test(grupo)) return 'infra elétrica e hidráulica';
  if (/Entrega/.test(grupo)) return 'limpeza e vistoria final';
  if (/^Laje|^Radier/.test(grupo)) return grupo.toLowerCase();
  if (grupo === 'Paredes') return 'painéis das paredes';
  return 'painéis do ' + grupo.toLowerCase();
}
function calcMedicoes(GANTT, PRAZO, TOT, ENTRADA, pg) {
  const DQ = pg.dias_uteis_quinzena || 10; // 15 dias corridos = 10 a 11 dias úteis
  const NQ = Math.ceil(PRAZO / DQ);
  const q = Array.from({ length: NQ }, (_, i) => ({ n: i + 1, ini: i * DQ + 1, fim: Math.min((i + 1) * DQ, PRAZO), peso: 0, serv: {} }));
  for (const [g, acts] of GANTT) for (const [nome, a, b] of acts) {
    const w = pesoAtividade(nome); if (!w) continue;
    const lab = rotuloServico(g, nome);
    for (let d = a; d <= b; d++) { const k = Math.min(NQ - 1, Math.floor((d - 1) / DQ)); q[k].peso += w; q[k].serv[lab] = (q[k].serv[lab] || 0) + w; }
  }
  const PT = q.reduce((s, x) => s + x.peso, 0);
  let lista = q.filter(x => x.peso > 0);
  // medição muito pequena (abaixo de 2% do total) junta com a seguinte, ou com a anterior se for a última
  const minPeso = PT * 0.02 * TOT / (TOT - ENTRADA);
  for (let i = 0; i < lista.length; i++) if (lista[i].peso < minPeso && lista.length > 1) {
    const j = i < lista.length - 1 ? i + 1 : i - 1, a = lista[i], b = lista[j];
    b.peso += a.peso; for (const k in a.serv) b.serv[k] = (b.serv[k] || 0) + a.serv[k];
    if (j > i) b.ini = a.ini; else b.fim = a.fim; b.juntas = (b.juntas || [b.n]).concat(a.n);
    lista.splice(i, 1); i--;
  }
  const REST = TOT - ENTRADA;
  let acum = 0;
  return lista.map((x, i) => {
    const valor = i === lista.length - 1 ? Math.round((REST - acum) * 100) / 100 : Math.round(REST * x.peso / PT * 100) / 100;
    acum += valor;
    const servs = Object.entries(x.serv).sort((a, b) => b[1] - a[1]);
    const top = servs.filter(([, w], k) => k < 3 && (k === 0 || w >= x.peso * 0.15)).map(([l]) => l);
    const txt = top.join(', ');
    return { medicao: i + 1, ini: x.ini, fim: x.fim, ultima: i === lista.length - 1, servicos: txt.charAt(0).toUpperCase() + txt.slice(1), pct: valor / TOT, valor };
  });
}

function calcular(cfg) {
  const pav = (cfg.pavimentos || []).map(p => ({ nome: p.nome, area: Number(p.area), ...(p.parede ? { parede: Number(p.parede) } : {}) }));
  if (!pav.length || pav.some(p => !(p.area > 0))) throw new Error('config.pavimentos precisa ter ao menos um pavimento com área (m²).');
  const A = cfg.area_cobrada || pav.reduce((s, p) => s + p.area, 0);
  const MO_M2 = cfg.mo_m2 == null ? NaN : Number(cfg.mo_m2); // sem valor: campos saem como [A PREENCHER]
  const MO = A * MO_M2;
  const BDI_PCT = cfg.bdi_pct ?? 0.15;
  const BDI_MODO = cfg.bdi_modo || 'por_dentro';
  const CUSTO = BDI_MODO === 'por_dentro' ? MO / (1 + BDI_PCT) : MO;
  const BDI = CUSTO * BDI_PCT;
  const SERV = CUSTO + BDI;
  const IMPOSTOS_PCT = cfg.impostos_pct ?? 0.2;
  const IMP = SERV * IMPOSTOS_PCT;

  const CR = calcCronograma({ pavimentos: pav, lajes: !!cfg.lajes, lajeCobertura: !!cfg.laje_cobertura, acab: false, complexidade: cfg.complexidade || 'media' });
  const PRAZO = CR.PRAZO;

  // Logística: perto de SP (até 150 km) não tem linha; longe tem linha à parte (padrão) ou embutida no total.
  const lg = cfg.logistica || {};
  const est = calcLogistica(Number(lg.distancia_km) || 0, PRAZO, lg.premissas || {});
  let LOG_MODO = lg.modo || (est.perto ? 'nenhuma' : 'a_parte');
  let LOGISTICA = lg.valor != null ? Number(lg.valor) : est.valor;
  if (LOG_MODO === 'a_definir') LOGISTICA = 0; // cidade ainda não informada: linha [A PREENCHER], fora do total
  else if (LOG_MODO === 'nenhuma' || !(LOGISTICA > 0)) { LOG_MODO = 'nenhuma'; LOGISTICA = 0; }
  const LOG_TXT = lg.texto || 'ida e volta da equipe ao local, estadia durante todo o período da obra e alimentação da equipe';

  // Material (opcional): só estimativa informativa. A FASTBUILD não fornece material; o cliente compra direto no fornecedor.
  // Fica fora do total, da entrada, das parcelas, do Pix e dos impostos.
  const MAT_M2 = cfg.material_m2 == null ? 0 : Number(cfg.material_m2);
  const MAT = A * MAT_M2;
  const TOT = SERV + IMP + (LOG_MODO === 'embutida' ? LOGISTICA : 0);
  const TOT_GERAL = TOT + (LOG_MODO === 'a_parte' ? LOGISTICA : 0);
  const pg = cfg.pagamento || {};
  const ENT_PCT = pg.entrada_pct ?? 0.2, N_P = pg.parcelas ?? 5, INTERVALO = pg.intervalo_dias ?? 15, DESC_AVISTA = pg.desconto_pix ?? 0.05;
  const ENTRADA = TOT * ENT_PCT;
  const PARC = Math.round((TOT - ENTRADA) / N_P * 100) / 100;
  const PARC_ULT = Math.round((TOT - ENTRADA - PARC * (N_P - 1)) * 100) / 100; // centavos de arredondamento na última parcela
  const AVISTA = TOT * (1 - DESC_AVISTA);
  // Medição quinzenal (cronograma físico-financeiro): pg.modo = 'medicao'.
  // Entrada na assinatura; o restante é dividido pelas quinzenas conforme o avanço previsto no cronograma.
  const MODO_PAG = pg.modo === 'medicao' ? 'medicao' : 'parcelas';
  const MEDICOES = MODO_PAG === 'medicao' ? calcMedicoes(CR.GANTT, CR.PRAZO, TOT, ENTRADA, pg) : null;

  const emissao = cfg.data_emissao ? new Date(cfg.data_emissao + 'T12:00:00') : new Date();
  const validade = new Date(emissao); validade.setDate(validade.getDate() + (cfg.validade_dias || 15));
  let INICIO = null, ENTREGA = null;
  if (cfg.inicio) {
    const [y, m] = String(cfg.inicio).split('-').map(Number);
    const d0 = primeiroDiaUtil(y, m);
    INICIO = d0; ENTREGA = somaDiasUteis(d0, PRAZO);
  }
  const multi = pav.length > 1;
  return {
    cfg, pav, A, MO_M2, MO, MAT_M2, MAT, BDI_PCT, BDI_MODO, CUSTO, BDI, SERV, IMPOSTOS_PCT, IMP, CR, PRAZO,
    LOG_MODO, LOGISTICA, LOG_EST: est, MODO_PAG, MEDICOES, LOG_TXT, TOT, TOT_GERAL, ENT_PCT, N_P, INTERVALO, DESC_AVISTA, ENTRADA, PARC, PARC_ULT, AVISTA,
    CLIENTES: cfg.cliente, OBRA: cfg.obra, CIDADE: cfg.cidade || '',
    DATA: dataExt(emissao), VALIDADE: dataExt(validade), ANO: emissao.getFullYear(),
    DATA_ISO: emissao.toISOString().slice(0, 10), VALIDADE_ISO: validade.toISOString().slice(0, 10),
    INICIO_TXT: INICIO ? mesExt(INICIO) : null, ENTREGA_TXT: ENTREGA ? mesExt(ENTREGA) : null,
    INICIO_ISO: INICIO ? INICIO.toISOString().slice(0, 10) : null, ENTREGA_ISO: ENTREGA ? ENTREGA.toISOString().slice(0, 10) : null,
    TITULO: cfg.titulo || (multi ? 'Sobrado no cinza' : 'Casa térrea no cinza'),
    TIPO: cfg.tipo || (multi ? 'sobrado' : 'casa térrea'),
    ARQ: cfg.arquivo || slug(cfg.cliente || 'Cliente'),
    ASSINATURA: cfg.assinatura || (cfg.cliente || '').toUpperCase(),
    FASE: 'à fase cinza',
  };
}

function resumo(v) {
  const brl = x => isFinite(x) ? 'R$ ' + x.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '[A PREENCHER]';
  const L = [];
  L.push(`Cliente: ${v.CLIENTES} | Obra: ${v.OBRA}`);
  L.push(`Pavimentos: ${v.pav.map(p => `${p.nome} ${p.area.toLocaleString('pt-BR')} m²`).join(', ')} | Área cobrada: ${v.A.toLocaleString('pt-BR')} m²`);
  L.push(`Mão de obra: ${brl(v.MO_M2)}/m² -> ${brl(v.MO)}`);
  L.push(`Custo direto ${brl(v.CUSTO)} + BDI ${Math.round(v.BDI_PCT * 100)}% (${v.BDI_MODO.replace('_', ' ')}) ${brl(v.BDI)} = serviços ${brl(v.SERV)}`);
  L.push(`Impostos ${Math.round(v.IMPOSTOS_PCT * 100)}%: ${brl(v.IMP)}`);

  if (v.LOG_MODO === 'embutida') L.push(`Logística embutida no total: ${brl(v.LOGISTICA)}`);
  L.push(`TOTAL DO INVESTIMENTO: ${brl(v.TOT)}`);
  if (v.LOG_MODO === 'a_parte') L.push(`Logística à parte: ${brl(v.LOGISTICA)} | Soma geral: ${brl(v.TOT_GERAL)}`);
  if (v.LOG_MODO === 'a_definir') L.push('Logística: a definir (cidade não informada), fora do total');
  if (v.LOG_MODO === 'nenhuma') L.push('Logística: sem linha (obra perto de SP, custo dentro da mão de obra)');
  if (v.MAT > 0) L.push(`Material (estimativa, comprado pelo cliente, fora do total): ${brl(v.MAT_M2)}/m² -> ${brl(v.MAT)} | Obra estimada (total + material${v.LOG_MODO === 'a_parte' ? ' + logística' : ''}): ${brl(v.TOT_GERAL + v.MAT)}`);
  L.push(`Entrada ${Math.round(v.ENT_PCT * 100)}%: ${brl(v.ENTRADA)} + ${v.N_P} parcelas de ${brl(v.PARC)} a cada ${v.INTERVALO} dias` + (Math.abs(v.PARC_ULT - v.PARC) >= 0.005 ? ` (última ${brl(v.PARC_ULT)})` : ''));
  if (v.MEDICOES) { L.push(`Medição quinzenal: entrada ${brl(v.ENTRADA)} + ${v.MEDICOES.length} medições pelo avanço:`); v.MEDICOES.forEach(m => L.push(`  ${m.medicao}ª (dias ${m.ini}-${m.fim}): ${brl(m.valor)} (${(m.pct * 100).toFixed(1)}%) ${m.servicos}`)); }
  L.push(`Pix à vista (${Math.round(v.DESC_AVISTA * 100)}% de desconto): ${brl(v.AVISTA)}`);
  L.push(`Prazo: ${v.PRAZO} dias úteis (${v.CR.LIQUIDO} de execução + ${v.CR.FOLGA} de reserva)` + (v.INICIO_TXT ? ` | Início ${v.INICIO_TXT}, entrega estimada em ${v.ENTREGA_TXT}` : ''));
  if (v.LOG_EST && !v.LOG_EST.perto) L.push(`\nConta da logística (${v.LOG_EST.km} km de SP):\n${v.LOG_EST.resumo}` + (v.cfg.logistica && v.cfg.logistica.valor != null ? `\nValor usado na proposta: ${brl(v.LOGISTICA)} (informado)` : ''));
  return L.join('\n');
}

export { calcular, resumo };

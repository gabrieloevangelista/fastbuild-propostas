// Estimativa de logística FASTBUILD: deslocamento, estadia e alimentação da equipe durante a obra.
// Valores de referência editáveis. O Gabriel sempre pode aceitar a conta ou digitar outro valor.
// Uso direto: node logistica.js <distancia_km> <prazo_dias_uteis> [equipe]

const PREMISSAS_LOG = {
  limiteKm: 150,          // até aqui a obra é tratada como "perto de SP": sem linha de logística, custo dentro da mão de obra
  equipe: 6,              // pessoas em obra (mesma equipe do cronograma)
  custoKm: 1.3,           // R$ por km rodado: combustível, pedágio e desgaste do veículo da equipe
  diasEntreViagens: 15,   // a equipe volta para casa a cada 15 dias corridos (ida e volta)
  estadiaMes: 2000,       // R$ por mês: casa alugada ou pousada para a equipe
  alimentacaoDia: 35,     // R$ por pessoa por dia útil: café e almoço
  duPorMes: 21,           // dias úteis por mês
  arredondar: 500,        // arredonda o total para cima neste múltiplo
};

function calcLogistica(km, prazoDU, over = {}) {
  const p = { ...PREMISSAS_LOG, ...over };
  if (!(km > p.limiteKm)) return { valor: 0, perto: true, km, premissas: p, linhas: [], resumo: `Obra a ${km} km de São Paulo, dentro de ${p.limiteKm} km: sem linha de logística, custo dentro da mão de obra.` };
  const semanasCorridas = Math.ceil(prazoDU / 5);
  const viagens = 1 + Math.floor((semanasCorridas * 7) / p.diasEntreViagens); // mobilização + retornos quinzenais
  const meses = Math.ceil((prazoDU / p.duPorMes) * 2) / 2; // em meios meses
  const desloc = viagens * 2 * km * p.custoKm;
  const estadia = meses * p.estadiaMes;
  const alim = p.equipe * p.alimentacaoDia * prazoDU;
  const bruto = desloc + estadia + alim;
  const valor = Math.ceil(bruto / p.arredondar) * p.arredondar;
  const f = v => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
  const linhas = [
    ['Deslocamento', `${viagens} viagens de ida e volta x ${km * 2} km x R$ ${p.custoKm.toFixed(2).replace('.', ',')}/km`, desloc],
    ['Estadia da equipe', `${String(meses).replace('.', ',')} meses x ${f(p.estadiaMes)}`, estadia],
    ['Alimentação', `${p.equipe} pessoas x R$ ${p.alimentacaoDia}/dia x ${prazoDU} dias úteis`, alim],
  ];
  const resumo = linhas.map(([k, c, v]) => `${k}: ${c} = ${f(v)}`).join('\n') + `\nTotal arredondado: ${f(valor)}`;
  return { valor, perto: false, km, viagens, meses, desloc, estadia, alim, bruto, premissas: p, linhas, resumo };
}

export { calcLogistica, PREMISSAS_LOG };


// Lê o projeto arquitetônico (PDF ou imagens das pranchas) com a API do Claude e devolve os dados da proposta.
import Anthropic from "@anthropic-ai/sdk";

export type Extracao = {
  cliente: string;
  obra: string;
  cidade: string;
  distancia_km_sp: number | null;
  tipo: string;
  titulo: string;
  pavimentos: { nome: string; area: number }[];
  area_terreno: number | null;
  lajes: boolean;
  laje_cobertura: boolean;
  complexidade: "simples" | "media" | "alta";
  diagnostico: string[];
  escopo_nao_incluso_extra: string[];
  pontos_a_confirmar: string[];
};

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["cliente", "obra", "cidade", "distancia_km_sp", "tipo", "titulo", "pavimentos", "area_terreno", "lajes", "laje_cobertura", "complexidade", "diagnostico", "escopo_nao_incluso_extra", "pontos_a_confirmar"],
  properties: {
    cliente: { type: "string" },
    obra: { type: "string" },
    cidade: { type: "string" },
    distancia_km_sp: { anyOf: [{ type: "number" }, { type: "null" }] },
    tipo: { type: "string" },
    titulo: { type: "string" },
    pavimentos: {
      type: "array",
      items: { type: "object", additionalProperties: false, required: ["nome", "area"], properties: { nome: { type: "string" }, area: { type: "number" } } },
    },
    area_terreno: { anyOf: [{ type: "number" }, { type: "null" }] },
    lajes: { type: "boolean" },
    laje_cobertura: { type: "boolean" },
    complexidade: { type: "string", enum: ["simples", "media", "alta"] },
    diagnostico: { type: "array", items: { type: "string" } },
    escopo_nao_incluso_extra: { type: "array", items: { type: "string" } },
    pontos_a_confirmar: { type: "array", items: { type: "string" } },
  },
};

const INSTRUCOES = `Você lê projetos arquitetônicos residenciais para a FASTBUILD, que constrói no Sistema Monolite EPS e orça só a mão de obra do radier até a fase cinza (paredes, lajes, reboco e infra embutida). Extraia os dados do projeto anexado e responda no formato pedido.

Regras:
- cliente: nome(s) do proprietário como aparece no carimbo/selo (ex.: "Vagner e Vanessa Gama Aguiar"). Vazio se não houver.
- obra: endereço da obra com lote, quadra, condomínio e cidade/UF, numa linha. cidade: "Cidade, UF".
- distancia_km_sp: distância rodoviária aproximada da obra até a capital de São Paulo, em km. null se a cidade não for identificável.
- pavimentos: área construída COBERTA de cada pavimento, na ordem de baixo para cima, com nomes curtos ("Subsolo", "Térreo", "Superior", "Ático"). Use o quadro de áreas quando existir. Garagem coberta entra. Fique de fora: piscina, deck, beiral, áreas descobertas, pergolado aberto, casa de máquinas externa, muros. Não invente área: se não houver quadro, some as áreas dos ambientes cobertos e registre em pontos_a_confirmar.
- lajes: true se há laje de piso entre pavimentos (casa com mais de um pavimento). laje_cobertura: true se a cobertura é laje (impermeabilizada, rooftop, terraço) em vez de telhado sobre as paredes.
- complexidade: "simples" para planta retangular com poucos recortes; "media" para o caso comum; "alta" para muitos recortes, pé-direito duplo extenso, grandes vãos, subsolo com contenção ou formas curvas.
- tipo: substantivo curto em minúsculas ("casa térrea", "sobrado", "residência"). titulo: "<Tipo com inicial maiúscula> no cinza", ex.: "Sobrado no cinza", "Residência com subsolo no cinza".
- diagnostico: exatamente 2 parágrafos curtos, tom direto de engenheiro, sem travessões (—) e sem adjetivos de venda. 1º: tipo de casa, condomínio/cidade, lote e terreno se houver, área construída total e por pavimento, laje ou telhado. 2º: programa (dormitórios, suítes, salas, cozinha, gourmet etc.) e o que fica fora da área cobrada e do escopo (piscina, áreas descobertas, beirais), quando existir.
- escopo_nao_incluso_extra: itens específicos deste projeto que ficam fora (ex.: "Muro de arrimo e contenção do terreno junto ao subsolo", "Casa de máquinas da piscina"). Não repita o que já é padrão: fundação, sondagem, projeto estrutural, materiais, piscina, muros de divisa, acabamentos, telhado, esquadrias, paisagismo. Lista vazia se nada específico.
- pontos_a_confirmar: dúvidas reais que o orçamentista precisa checar (área sem quadro, pavimento ambíguo, cidade ilegível, divergência entre pranchas). Frases curtas. Lista vazia se tudo está claro.
- Números em m² com até 2 casas decimais. Nunca invente valores de preço.`;

type Entrada =
  | { tipo: "pdf"; arquivos: { nome: string; base64: string }[] }
  | { tipo: "imagens"; paginas: string[]; texto?: string };

export async function extrairProjeto(entrada: Entrada): Promise<Extracao> {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY não configurada na Vercel.");
  const client = new Anthropic();
  const conteudo: Anthropic.ContentBlockParam[] = [];
  if (entrada.tipo === "pdf") {
    for (const a of entrada.arquivos) {
      conteudo.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: a.base64 }, title: a.nome });
    }
  } else {
    for (const p of entrada.paginas) conteudo.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: p } });
    if (entrada.texto) conteudo.push({ type: "text", text: `Texto extraído das pranchas (pode ajudar com cotas e quadro de áreas):\n${entrada.texto.slice(0, 60000)}` });
  }
  conteudo.push({ type: "text", text: "Extraia os dados deste projeto." });

  const msg = await client.messages
    .stream({
      model: process.env.ANTHROPIC_MODEL || "claude-opus-5-5",
      max_tokens: 8000,
      system: INSTRUCOES,
      output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
      messages: [{ role: "user", content: conteudo }],
    })
    .finalMessage();

  if (msg.stop_reason === "refusal") throw new Error("A leitura do projeto foi recusada. Tente outro arquivo.");
  if (msg.stop_reason === "max_tokens") throw new Error("O projeto é grande demais para ler de uma vez. Envie só as pranchas de planta e quadro de áreas.");
  const txt = msg.content.find((b) => b.type === "text");
  if (!txt || txt.type !== "text") throw new Error("Resposta vazia da leitura do projeto.");
  const r = JSON.parse(txt.text) as Extracao;
  r.diagnostico = r.diagnostico.map((p) => p.replace(/\s*—\s*/g, ", "));
  return r;
}

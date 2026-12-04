// Configurações da proposta: marca, cores, textos fixos e valores padrão.
// Ficam salvas no Vercel Blob (quando configurado) ou no navegador.

export type Imagens = {
  logo: string | null; // null = imagem padrão em /public/brand
  capa: string | null;
  casa: string | null;
  infografico: string | null;
};

export type Settings = {
  imagens: Imagens;
  cores: { primaria: string; escura: string; clara: string };
  empresa: {
    nome: string;
    site: string;
    responsavel: string;
    instagram: string;
  };
  textos: {
    quemSomos: string[];
    kpis: [string, string][];
    diferenciais: [string, string][];
    financiamento: string[];
    equipamentos: string;
    aceite: string;
  };
  padroes: {
    moM2: number | null;
    bdiPct: number;
    impostosPct: number;
    entradaPct: number;
    parcelas: number;
    descontoPix: number;
    modoPagamento: "medicao" | "parcelas";
    validadeDias: number;
    complexidade: "simples" | "media" | "alta";
  };
};

export const IMAGENS_PADRAO: Record<keyof Imagens, string> = {
  logo: "/brand/logo_small.png",
  capa: "/brand/capa.jpg",
  casa: "/brand/casa_cinza.jpg",
  infografico: "/brand/infografico.jpg",
};

export const SETTINGS_PADRAO: Settings = {
  imagens: { logo: null, capa: null, casa: null, infografico: null },
  cores: { primaria: "#31AE74", escura: "#373735", clara: "#E6F4EC" },
  empresa: {
    nome: "FASTBUILD",
    site: "lp.fastbuildeps.com.br",
    responsavel: "Ronildo",
    instagram: "@ronildoeps",
  },
  textos: {
    quemSomos: [
      "A FASTBUILD constrói casas com o Sistema Monolite EPS, tecnologia construtiva italiana que troca o tijolo por painéis monolíticos de EPS com malhas de aço, revestidos com reboco projetado.",
      "Na prática, a casa sai do chão com menos etapas, menos desperdício e menos gente parada esperando a etapa anterior. O resultado é uma parede estrutural, firme e com isolamento térmico e acústico muito superior ao da alvenaria comum.",
      "À frente da FASTBUILD está o Ronildo (@ronildoeps), com mais de 36 anos de obra, os últimos 6 focados em painel monolítico. Ele acompanha a obra do início ao fim. Experiência que você vê em números:",
    ],
    kpis: [
      ["+36 anos", "de construção"],
      ["+6 anos", "focados em painel monolítico"],
      ["+20 casas", "construídas só com painel monolítico"],
    ],
    diferenciais: [
      ["Velocidade de execução", "Fase cinza em {prazo} dias úteis, já com margem para chuva e contratempos. Os painéis sobem sem esperar cura de alvenaria, o que reduz imprevisto e custo indireto de obra."],
      ["Isolamento termoacústico", "O núcleo de EPS segura o calor do lado de fora e reduz o ruído externo. Quartos e salas mais frescos no verão e mais silenciosos o ano todo."],
      ["Economia de energia", "Com menos troca de calor pelas paredes, o ar-condicionado trabalha menos. A economia de energia pode chegar a 60%, todos os meses."],
      ["Economia total de obra", "O Sistema Monolite EPS gera de 15% a 20% de economia total frente à construção convencional, somando material, mão de obra, desperdício e prazo."],
    ],
    financiamento: [
      "**Financiamento privado:** lote quitado, com matrícula, e projeto aprovado.",
      "**DATEC 051:** financiamento da obra pela DATEC 051, com condições definidas na análise de crédito.",
    ],
    equipamentos:
      "Todas as ferramentas e os equipamentos de grande porte, como betoneira, escoras metálicas, compressor e máquina de projeção, são locados por conta do proprietário durante o período da obra. A FASTBUILD indica fornecedores de locação.",
    aceite: "Ao assinar, o cliente confirma o escopo, o prazo e as condições de pagamento descritos nesta proposta.",
  },
  padroes: {
    moM2: null,
    bdiPct: 0.15,
    impostosPct: 0.2,
    entradaPct: 0.2,
    parcelas: 5,
    descontoPix: 0.05,
    modoPagamento: "medicao",
    validadeDias: 15,
    complexidade: "media",
  },
};

// Junta o que veio salvo com os padrões, para nunca faltar campo quando o app ganhar opções novas.
export function mesclarSettings(s: Partial<Settings> | null | undefined): Settings {
  const p = SETTINGS_PADRAO;
  if (!s) return structuredClone(p);
  return {
    imagens: { ...p.imagens, ...(s.imagens || {}) },
    cores: { ...p.cores, ...(s.cores || {}) },
    empresa: { ...p.empresa, ...(s.empresa || {}) },
    textos: { ...p.textos, ...(s.textos || {}) },
    padroes: { ...p.padroes, ...(s.padroes || {}) },
  };
}

export function srcImagem(s: Settings, k: keyof Imagens): string {
  return s.imagens[k] || IMAGENS_PADRAO[k];
}

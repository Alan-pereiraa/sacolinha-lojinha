/** O que a loja revende: define as categorias sugeridas e se os produtos costumam ter tamanho. */
export type SegmentoId = "lingerie" | "roupas" | "calcados" | "semijoias" | "acessorios" | "cosmeticos" | "variados";

export const SEGMENTOS: Record<SegmentoId, { nome: string; exemplo: string; tamanhos: boolean; categorias: string[] }> = {
  roupas: {
    nome: "Roupas",
    exemplo: "moda, camisetas de time, fitness",
    tamanhos: true,
    categorias: ["Camisetas", "Camisas de time", "Blusas", "Calças", "Shorts e bermudas", "Vestidos", "Moletons e jaquetas", "Outros"],
  },
  calcados: {
    nome: "Calçados",
    exemplo: "tênis, sandálias, chinelos",
    tamanhos: true,
    categorias: ["Tênis", "Sandálias", "Chinelos", "Botas", "Sapatos", "Outros"],
  },
  lingerie: {
    nome: "Lingerie e pijamas",
    exemplo: "conjuntos, sutiãs, camisolas",
    tamanhos: true,
    categorias: ["Conjuntos", "Sutiãs", "Calcinhas", "Bodies", "Camisolas", "Pijamas", "Outros"],
  },
  semijoias: {
    nome: "Semijoias e bijuterias",
    exemplo: "anéis, brincos, colares",
    tamanhos: false,
    categorias: ["Anéis", "Brincos", "Colares", "Pulseiras", "Tornozeleiras", "Conjuntos", "Outros"],
  },
  acessorios: {
    nome: "Acessórios",
    exemplo: "bolsas, relógios, óculos, bonés",
    tamanhos: false,
    categorias: ["Bolsas", "Relógios", "Óculos", "Bonés", "Carteiras", "Outros"],
  },
  cosmeticos: {
    nome: "Cosméticos e perfumes",
    exemplo: "perfumes, maquiagem, cuidados",
    tamanhos: false,
    categorias: ["Perfumes", "Maquiagem", "Pele", "Cabelos", "Corpo e banho", "Outros"],
  },
  variados: {
    nome: "Produtos variados",
    exemplo: "um pouco de tudo",
    tamanhos: false,
    categorias: ["Moda", "Acessórios", "Beleza", "Casa", "Eletrônicos", "Outros"],
  },
};

export const SEGMENTO_IDS = Object.keys(SEGMENTOS) as SegmentoId[];

export function segmentoDaLoja(loja: { segmento?: string | null }) {
  return SEGMENTOS[loja.segmento as SegmentoId] ? (loja.segmento as SegmentoId) : "variados";
}

/** Categorias da loja: as que ela definiu ou as sugeridas para o segmento. */
export function categoriasDaLoja(loja: { segmento?: string | null; categorias?: string[] | null }) {
  const proprias = (loja.categorias ?? []).map((c) => c.trim()).filter(Boolean);
  return proprias.length ? proprias : SEGMENTOS[segmentoDaLoja(loja)].categorias;
}

/** Nomes antigos (quando as categorias eram fixas de lingerie). */
const CATEGORIAS_ANTIGAS: Record<string, string> = {
  conjuntos: "Conjuntos",
  sutias: "Sutiãs",
  calcinhas: "Calcinhas",
  bodies: "Bodies",
  camisolas: "Camisolas",
  outros: "Outros",
};

export function nomeCategoria(categoria: string | null | undefined) {
  const c = (categoria ?? "").trim();
  return CATEGORIAS_ANTIGAS[c] ?? (c || "Outros");
}

export type Loja = {
  id: string;
  dono_id: string;
  nome: string;
  slug: string;
  cidade: string | null;
  whatsapp: string | null;
  tema: string;
  fonte: string;
  formato: string;
  logo_url: string | null;
  capa_url: string | null;
  wa_instancia?: string | null;
  wa_grupo_id?: string | null;
  wa_grupo_nome?: string | null;
  cobranca_ativa?: boolean;
  cobranca_dias_antes?: number;
  cobranca_repetir_dias?: number;
  cobranca_max_atraso?: number;
  cobranca_mensagem?: string | null;
  chave_pix?: string | null;
  cor_personalizada?: string | null;
  aviso_topo?: string | null;
  destaque_etiqueta?: string | null;
  destaque_titulo?: string | null;
  destaque_texto?: string | null;
  destaque_botao?: string | null;
  novidades_titulo?: string | null;
  sobre_titulo?: string | null;
  sobre_texto?: string | null;
  contato_texto?: string | null;
  vantagens?: Vantagem[] | null;
  secoes?: Secao[] | null;
  instagram?: string | null;
  tiktok?: string | null;
  segmento?: string | null;
  categorias?: string[] | null;
};

export type Parcela = {
  id: string;
  venda_id: string;
  numero: number;
  total_parcelas: number;
  valor: number;
  vence_em: string;
  pago_em: string | null;
  lembretes: number;
  ultimo_lembrete_em: string | null;
  vendas?: {
    cliente_nome: string | null;
    cliente_whatsapp: string | null;
    cobranca_automatica: boolean;
    criado_em: string;
    venda_itens?: { produto_nome: string; tamanho: string; quantidade: number }[];
  } | null;
};

export type Sacola = {
  id: string;
  loja_id: string;
  nome: string;
  recebida_em: string;
  devolver_ate: string;
  percentual_lucro: number;
  status: "aberta" | "fechada";
  fornecedora_id?: string | null;
};

export type Variante = {
  id: string;
  produto_id: string;
  tamanho: string;
  codigo_barras: string | null;
  estoque: number;
  vendidos: number;
};

export type Produto = {
  id: string;
  loja_id: string;
  sacola_id: string | null;
  nome: string;
  categoria: string;
  descricao: string | null;
  cor: string | null;
  preco: number;
  fotos: string[];
  visivel: boolean;
  novidade_enviada_em: string | null;
  criado_em: string;
  variantes?: Variante[];
};

export type Venda = {
  id: string;
  total: number;
  lucro: number;
  /** "fiado" é o Caderninho (o nome no banco ficou o antigo) */
  forma_pagamento: "pix" | "cartao" | "dinheiro" | "fiado";
  parcelas: number;
  cliente_nome: string | null;
  cliente_whatsapp?: string | null;
  cobranca_automatica?: boolean;
  pago: boolean;
  criado_em: string;
  venda_itens?: { produto_nome: string; tamanho: string; quantidade: number }[];
};

/** Colunas da loja que a vitrine pública pode ler (o anon não tem acesso às colunas de WhatsApp). */
export const COLUNAS_LOJA_PUBLICA =
  "id, dono_id, nome, slug, cidade, whatsapp, tema, fonte, formato, logo_url, capa_url, " +
  "cor_personalizada, aviso_topo, destaque_etiqueta, destaque_titulo, destaque_texto, destaque_botao, " +
  "novidades_titulo, sobre_titulo, sobre_texto, contato_texto, vantagens, secoes, instagram, tiktok, segmento, categorias";

export type Fornecedora = {
  id: string;
  nome: string;
  percentual_lucro: number;
  prazo_dias: number;
};

/** Sacola aberta com o nome da empresa (para listas e seletores). */
export type SacolaComEmpresa = Sacola & { fornecedoras?: { nome: string } | null };

export type SecaoId = "destaque" | "vantagens" | "novidades" | "sobre" | "contato";
export type Secao = { id: SecaoId; visivel: boolean };
export type Vantagem = { titulo: string; texto: string };

/** "Sacola de Novembro · Lingerie Bella" */
export function nomeDaSacola(s: SacolaComEmpresa) {
  return s.fornecedoras?.nome ? `${s.nome} · ${s.fornecedoras.nome}` : s.nome;
}

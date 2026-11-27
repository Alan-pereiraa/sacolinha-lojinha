/* Dados de exemplo do modo demonstração (sem Supabase). */

const id = (n: number) => `0d3a1c2e-5ac0-4000-8000-${String(n).padStart(12, "0")}`;

/** Código EAN-13 válido a partir de 12 dígitos. */
function ean13(base12: string) {
  const soma = base12.split("").reduce((a, d, i) => a + Number(d) * (i % 2 ? 3 : 1), 0);
  return base12 + ((10 - (soma % 10)) % 10);
}

export const DEMO_USER = {
  id: id(1),
  email: "demo@sacolinha.app",
  user_metadata: { nome: "Marina" },
};

export const LOJA_ID = id(2);
export const SACOLA_ID = id(3);
export const SACOLA2_ID = id(4);
const EMPRESA1 = id(5);
const EMPRESA2 = id(6);

type Linha = Record<string, unknown>;

export function dadosIniciais(): Record<string, Linha[]> {
  const agora = new Date();
  const diasAtras = (d: number) => new Date(agora.getTime() - d * 86_400_000).toISOString();

  // [nome, categoria, preço, descrição, cor, [tamanho, estoque, vendidos][]] — "Único" = sem tamanho
  const produtos: [string, string, number, string, string, [string, number, number][]][] = [
    ["Camisa Brasil Torcedor 2026", "Camisas de time", 149.9, "Tecido leve com tecnologia que seca rápido. Escudo bordado.", "Amarela", [["P", 1, 1], ["M", 1, 2], ["G", 0, 1], ["GG", 2, 0]]],
    ["Anel Solitário Prata 925", "Semijoias", 59.9, "Prata 925 com zircônia. Acompanha saquinho para presente.", "Prata", [["Único", 3, 2]]],
    ["Brinco Argola Dourada", "Semijoias", 39.9, "Banho de ouro 18k, antialérgico. Argola média de 3 cm.", "Dourado", [["Único", 4, 3]]],
    ["Perfume Amadeirado 100 ml", "Perfumes", 129.9, "Notas de cedro, âmbar e baunilha. Fixação longa.", "", [["Único", 2, 1]]],
    ["Tênis Corrida Leve", "Tênis", 299.9, "Solado com amortecimento e cabedal respirável.", "Preto", [["38", 1, 0], ["39", 1, 1], ["40", 0, 1], ["41", 1, 0]]],
    ["Camiseta Dry Fit Treino", "Camisetas", 69.9, "Tecido dry fit que não amassa. Ótima para treino.", "Preta", [["M", 2, 1], ["G", 2, 0], ["GG", 1, 1]]],
    ["Colar Ponto de Luz", "Semijoias", 49.9, "Corrente veneziana 45 cm com pingente de zircônia.", "Dourado", [["Único", 2, 1]]],
    ["Camisa Flamengo Home", "Camisas de time", 159.9, "Versão torcedor, gola V, escudo emborrachado.", "Vermelha e preta", [["M", 1, 0], ["G", 1, 0], ["GG", 1, 0]]],
  ];

  const linhasProdutos: Linha[] = [];
  const linhasVariantes: Linha[] = [];
  let n = 100;
  produtos.forEach(([nome, categoria, preco, descricao, cor, tams], i) => {
    const pid = id(10 + i);
    linhasProdutos.push({
      id: pid, loja_id: LOJA_ID, sacola_id: categoria === "Semijoias" ? SACOLA2_ID : SACOLA_ID, nome, categoria, preco, descricao,
      cor: cor || null, fotos: [], visivel: true, novidade_enviada_em: i < 3 ? diasAtras(5) : null,
      criado_em: diasAtras(14 - i),
    });
    tams.forEach(([tamanho, estoque, vendidos]) => {
      linhasVariantes.push({
        id: id(n), produto_id: pid, loja_id: LOJA_ID, tamanho, estoque, vendidos,
        codigo_barras: ean13(`789123${String(n).padStart(6, "0")}`),
      });
      n++;
    });
  });

  const hojeISO = (d: number) => new Date(agora.getTime() + d * 86_400_000).toISOString().slice(0, 10);
  const venda = (k: number, dias: number, forma: string, total: number, itens: [string, string][], cliente: string | null = null, whats: string | null = null, parcelasVenc: number[] = []) => ({
    venda: {
      id: id(300 + k), loja_id: LOJA_ID, sacola_id: SACOLA_ID, total, lucro: Math.round(total * 30) / 100, forma_pagamento: forma,
      parcelas: Math.max(1, parcelasVenc.length), cliente_nome: cliente, cliente_whatsapp: whats, cobranca_automatica: Boolean(whats),
      pago: forma !== "fiado", criado_em: diasAtras(dias),
    },
    itens: itens.map(([produto_nome, tamanho], j) => ({
      id: id(400 + k * 10 + j), venda_id: id(300 + k), variante_id: null, produto_nome, tamanho, preco: total / itens.length, quantidade: 1,
      sacola_id: SACOLA_ID, lucro: Math.round((total / itens.length) * 30) / 100,
    })),
    parcelas: parcelasVenc.map((venc, j) => ({
      id: id(600 + k * 10 + j), loja_id: LOJA_ID, venda_id: id(300 + k), numero: j + 1, total_parcelas: parcelasVenc.length,
      valor: Math.round((total / parcelasVenc.length) * 100) / 100, vence_em: hojeISO(venc),
      pago_em: venc < -20 ? diasAtras(-venc - 25) : null, lembretes: venc < 0 ? 1 : 0, lembretes_atraso: venc < 0 ? 1 : 0,
      ultimo_lembrete_em: venc < 0 ? hojeISO(venc) : null, criado_em: diasAtras(dias),
    })),
  });
  const vendas = [
    venda(1, 0, "pix", 149.9, [["Camisa Brasil Torcedor 2026", "M"]]),
    venda(2, 1, "cartao", 119.7, [["Brinco Argola Dourada", "Único"], ["Brinco Argola Dourada", "Único"], ["Brinco Argola Dourada", "Único"]]),
    venda(3, 2, "fiado", 299.9, [["Tênis Corrida Leve", "40"]], "Juliana Costa", "5542999991111", [-3, 28, 58]),
    venda(4, 3, "dinheiro", 129.9, [["Perfume Amadeirado 100 ml", "Único"]]),
    venda(5, 4, "fiado", 59.9, [["Anel Solitário Prata 925", "Único"]], "Carlos da oficina", "5542999992222", [1]),
    venda(6, 6, "pix", 189.7, [["Camiseta Dry Fit Treino", "M"], ["Colar Ponto de Luz", "Único"], ["Camiseta Dry Fit Treino", "GG"]]),
    venda(7, 9, "fiado", 149.9, [["Camisa Brasil Torcedor 2026", "P"]], "Larissa Ramos", null, [12, 46]),
  ];

  return {
    lojas: [{
      id: LOJA_ID, dono_id: DEMO_USER.id, nome: "Mania Store", slug: "mania-store", cidade: "Guarapuava, PR",
      whatsapp: "5542999990000", tema: "neutro", fonte: "esportiva", formato: "reto",
      segmento: "variados", categorias: ["Camisas de time", "Camisetas", "Tênis", "Semijoias", "Perfumes", "Outros"], logo_url: null, capa_url: null,
      wa_instancia: null, wa_grupo_id: null, wa_grupo_nome: null, criado_em: diasAtras(20),
      cobranca_ativa: true, cobranca_dias_antes: 1, cobranca_repetir_dias: 3, cobranca_max_atraso: 3,
      cobranca_mensagem: null, chave_pix: "maniastore@email.com",
      cor_personalizada: null, aviso_topo: null, destaque_etiqueta: null, destaque_titulo: null, destaque_texto: null,
      destaque_botao: null, novidades_titulo: null, sobre_titulo: null,
      sobre_texto: "Revendo camisas de time, tênis, semijoias e perfumes aqui em Guarapuava. Atendo pelo WhatsApp e entrego em casa.",
      contato_texto: null, vantagens: null, secoes: null, instagram: "maniastore", tiktok: null,
    }],
    fornecedoras: [
      { id: EMPRESA1, loja_id: LOJA_ID, nome: "Distribuidora Center", percentual_lucro: 30, prazo_dias: 60, criado_em: diasAtras(20) },
      { id: EMPRESA2, loja_id: LOJA_ID, nome: "Brilho Semijoias", percentual_lucro: 35, prazo_dias: 45, criado_em: diasAtras(8) },
    ],
    sacolas: [{
      id: SACOLA2_ID, loja_id: LOJA_ID, fornecedora_id: EMPRESA2, nome: "Sacola de Novembro", recebida_em: diasAtras(8).slice(0, 10),
      devolver_ate: new Date(agora.getTime() + 37 * 86_400_000).toISOString().slice(0, 10),
      percentual_lucro: 35, status: "aberta", fechada_em: null, criado_em: diasAtras(8),
    }, {
      fornecedora_id: EMPRESA1,
      id: SACOLA_ID, loja_id: LOJA_ID, nome: "Sacola de Novembro", recebida_em: diasAtras(14).slice(0, 10),
      devolver_ate: new Date(agora.getTime() + 46 * 86_400_000).toISOString().slice(0, 10),
      percentual_lucro: 30, status: "aberta", fechada_em: null, criado_em: diasAtras(14),
    }],
    produtos: linhasProdutos,
    variantes: linhasVariantes,
    vendas: vendas.map((v) => v.venda),
    venda_itens: vendas.flatMap((v) => v.itens),
    parcelas: vendas.flatMap((v) => v.parcelas),
  };
}

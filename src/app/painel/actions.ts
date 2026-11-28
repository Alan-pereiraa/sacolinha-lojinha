"use server";

import { revalidatePath, updateTag } from "next/cache";
import { tagLoja, tagProdutos } from "@/lib/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getMinhaLoja, getSacolasAbertas } from "@/lib/loja";
import { categoriasDaLoja } from "@/lib/tipos";
import { TAMANHO_UNICO, ehUnico } from "@/lib/tamanhos";
import { hojeBrasil, montarMensagem } from "@/lib/cobranca";
import * as evo from "@/lib/evolution";

export type Estado = { erro?: string; ok?: string } | undefined;

function erroAmigavel(msg: string) {
  if (/variantes_loja_id_codigo_barras_key|duplicate key/i.test(msg))
    return "Esse código de barras já está cadastrado em outro produto.";
  if (/Sem estoque/i.test(msg)) return msg.replace(/^.*Sem estoque/, "Sem estoque");
  if (/sacolas_uma_aberta_por_empresa/i.test(msg)) return "Essa empresa já tem uma sacola aberta. Feche a atual antes de abrir outra dela.";
  if (/sacolas_uma_aberta/i.test(msg)) return "O banco ainda só aceita uma sacola aberta por vez. Falta rodar o ajuste do README (Várias empresas).";
  if (/fornecedoras_loja_id_nome_key/i.test(msg)) return "Você já tem uma empresa com esse nome.";
  if (/de outra loja/i.test(msg)) return "Essa sacola ou empresa não é da sua loja.";
  if (/Caderninho: informe o nome/i.test(msg)) return "No caderninho, informe o nome de quem vai pagar.";
  if (/WhatsApp da cliente inválido/i.test(msg)) return "WhatsApp da cliente inválido: use DDD + número, ex.: (42) 99999-0000.";
  return "Não deu certo agora. Tente de novo.";
}

// ───────────────────────── vendas

const vendaSchema = z.object({
  itens: z.array(z.object({ variante_id: z.uuid(), quantidade: z.number().int().min(1).max(50) })).min(1),
  forma: z.enum(["pix", "cartao", "dinheiro", "caderninho"]),
  parcelas: z.number().int().min(1).max(12),
  clienteNome: z.string().max(80).optional(),
  clienteWhatsapp: z.string().max(30).optional(),
  vencimento: z.enum(["data", "sacola"]).default("data"),
  primeiroVencimento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  cobrarAuto: z.boolean().default(true),
});

export async function finalizarVenda(entrada: z.input<typeof vendaSchema>) {
  const parsed = vendaSchema.safeParse(entrada);
  if (!parsed.success) return { erro: "Confira os produtos e o pagamento." };
  const { supabase, loja } = await getMinhaLoja();
  const d = parsed.data;
  if (d.forma === "caderninho") {
    if (!d.clienteNome?.trim()) return { erro: "No caderninho, informe o nome de quem vai pagar." };
    if (d.vencimento === "data" && d.primeiroVencimento && d.primeiroVencimento < hojeBrasil())
      return { erro: "A data do primeiro vencimento já passou." };
  }

  const caderninho = d.forma === "caderninho";
  const { data, error } = await supabase.rpc("finalizar_venda", {
    p_itens: d.itens,
    p_forma: d.forma,
    p_parcelas: caderninho ? d.parcelas : 1,
    p_cliente_nome: d.clienteNome?.trim() || null,
    p_cliente_whatsapp: caderninho ? d.clienteWhatsapp?.trim() || null : null,
    p_primeiro_venc: caderninho && d.vencimento === "data" ? d.primeiroVencimento ?? null : null,
    p_venc_pela_sacola: caderninho && d.vencimento === "sacola",
    p_cobrar_auto: d.cobrarAuto,
  });
  if (error) return { erro: erroAmigavel(error.message) };
  updateTag(tagProdutos(loja.id)); // estoque mudou: a vitrine atualiza
  revalidatePath("/painel", "layout");
  return { ok: true as const, vendaId: data as string };
}

/** Procura uma variante pelo código de barras da etiqueta. */
export async function buscarPorCodigo(codigo: string) {
  const { supabase, loja } = await getMinhaLoja();
  const limpo = codigo.trim();
  if (!limpo) return null;
  const { data } = await supabase
    .from("variantes")
    .select("id, tamanho, estoque, codigo_barras, produtos!inner(id, nome, preco, categoria, fotos, sacola_id, sacolas(percentual_lucro, devolver_ate, status))")
    .eq("loja_id", loja.id)
    .eq("codigo_barras", limpo)
    .maybeSingle();
  if (!data) return null;
  const p = Array.isArray(data.produtos) ? data.produtos[0] : data.produtos;
  return {
    variante_id: data.id as string,
    tamanho: data.tamanho as string,
    estoque: data.estoque as number,
    codigo: data.codigo_barras as string,
    nome: p.nome as string,
    preco: Number(p.preco),
    categoria: p.categoria as string,
    foto: (p.fotos as string[])[0] ?? null,
    percentual: Number((Array.isArray(p.sacolas) ? p.sacolas[0] : p.sacolas)?.percentual_lucro ?? 0),
    devolverAte: ((s) => (s?.status === "aberta" ? (s.devolver_ate as string) : null))(Array.isArray(p.sacolas) ? p.sacolas[0] : p.sacolas),
  };
}

// ───────────────────────── caderninho

export async function receberParcela(parcelaId: string) {
  const { supabase, loja } = await getMinhaLoja();
  await supabase.from("parcelas").update({ pago_em: new Date().toISOString() }).eq("id", parcelaId).eq("loja_id", loja.id);
  revalidatePath("/painel", "layout");
}

export async function desfazerRecebimento(parcelaId: string) {
  const { supabase, loja } = await getMinhaLoja();
  await supabase.from("parcelas").update({ pago_em: null }).eq("id", parcelaId).eq("loja_id", loja.id);
  revalidatePath("/painel", "layout");
}

export async function mudarVencimento(parcelaId: string, novaData: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(novaData)) return { erro: "Data inválida." };
  const { supabase, loja } = await getMinhaLoja();
  const { error } = await supabase
    .from("parcelas")
    .update({ vence_em: novaData, lembretes_atraso: 0, ultimo_lembrete_em: null })
    .eq("id", parcelaId)
    .eq("loja_id", loja.id);
  if (error) return { erro: "Não deu para mudar a data." };
  revalidatePath("/painel", "layout");
  return { ok: true as const };
}

export async function ligarCobrancaDaVenda(vendaId: string, ligar: boolean) {
  const { supabase, loja } = await getMinhaLoja();
  await supabase.from("vendas").update({ cobranca_automatica: ligar }).eq("id", vendaId).eq("loja_id", loja.id);
  revalidatePath("/painel/caderninho");
}

/** Envia a cobrança agora pelo WhatsApp conectado (Evolution API). */
export async function cobrarAgora(parcelaId: string) {
  const { supabase, loja } = await getMinhaLoja();
  if (!evo.evolutionConfigurada || !loja.wa_instancia) {
    return { erro: "Conecte o WhatsApp em Divulgar para enviar daqui. Enquanto isso, use o botão “Abrir no WhatsApp”." };
  }
  const { data } = await supabase
    .from("parcelas")
    .select("id, numero, total_parcelas, valor, vence_em, pago_em, lembretes, vendas(cliente_nome, cliente_whatsapp)")
    .eq("id", parcelaId)
    .eq("loja_id", loja.id)
    .maybeSingle();
  if (!data || data.pago_em) return { erro: "Parcela não encontrada ou já paga." };
  const venda = (Array.isArray(data.vendas) ? data.vendas[0] : data.vendas) as { cliente_nome: string | null; cliente_whatsapp: string | null } | null;
  if (!venda?.cliente_whatsapp) return { erro: "Essa venda não tem WhatsApp da cliente." };

  const texto = montarMensagem(loja.cobranca_mensagem, {
    nome: venda.cliente_nome,
    loja: loja.nome,
    numero: data.numero,
    total: data.total_parcelas,
    valor: Number(data.valor),
    venceEm: data.vence_em,
    chavePix: loja.chave_pix,
  });
  try {
    await evo.enviarTexto(loja.wa_instancia, venda.cliente_whatsapp, texto);
  } catch {
    return { erro: "O WhatsApp não respondeu. Confira a conexão em Divulgar." };
  }
  await supabase
    .from("parcelas")
    .update({ ultimo_lembrete_em: hojeBrasil(), lembretes: (data.lembretes ?? 0) + 1 })
    .eq("id", parcelaId);
  revalidatePath("/painel/caderninho");
  return { ok: "Cobrança enviada no WhatsApp." };
}

const cobrancaSchema = z.object({
  cobranca_ativa: z.boolean(),
  cobranca_dias_antes: z.coerce.number().int().min(0).max(15),
  cobranca_repetir_dias: z.coerce.number().int().min(1).max(30),
  cobranca_max_atraso: z.coerce.number().int().min(0).max(10),
  cobranca_mensagem: z.string().trim().max(700),
  chave_pix: z.string().trim().max(120),
});

export async function salvarCobranca(_: Estado, form: FormData): Promise<Estado> {
  const { supabase, loja } = await getMinhaLoja();
  const parsed = cobrancaSchema.safeParse({ ...Object.fromEntries(form), cobranca_ativa: form.get("cobranca_ativa") === "on" });
  if (!parsed.success) return { erro: "Confira os campos da cobrança." };
  const d = parsed.data;
  const { error } = await supabase
    .from("lojas")
    .update({ ...d, cobranca_mensagem: d.cobranca_mensagem || null, chave_pix: d.chave_pix || null })
    .eq("id", loja.id);
  if (error) return { erro: "Não deu para salvar." };
  revalidatePath("/painel/caderninho");
  return { ok: "Cobrança salva!" };
}

// ───────────────────────── produtos

const varianteSchema = z.object({
  id: z.string().optional(),
  // vazio = produto sem tamanho (fica "Único", que o app não mostra)
  tamanho: z.string().trim().max(20, "Tamanho muito longo.").optional().default(""),
  codigo_barras: z.string().trim().max(64).optional(),
  estoque: z.coerce.number().int().min(0).max(999),
});

const produtoSchema = z.object({
  id: z.string().optional(),
  nome: z.string().trim().min(2, "Dê um nome para o produto."),
  categoria: z.string().trim().min(1, "Escolha a categoria.").max(40, "Nome de categoria muito longo."),
  preco: z
    .string()
    .transform((v) => Number(v.replace(/\./g, "").replace(",", ".")))
    .refine((v) => Number.isFinite(v) && v >= 0, "Preço inválido."),
  cor: z.string().trim().max(40).optional(),
  descricao: z.string().trim().max(600).optional(),
  visivel: z.boolean(),
  sacola_id: z.string().optional(),
  fotos: z.array(z.url()).max(6),
  variantes: z.array(varianteSchema).min(1, "Informe o estoque do produto.").max(60),
  depois: z.enum(["lista", "outro"]).default("lista"),
});

/** Categorias novas entram na lista da loja (antes de "Outros"). */
async function guardarCategorias(
  supabase: Awaited<ReturnType<typeof getMinhaLoja>>["supabase"],
  loja: Awaited<ReturnType<typeof getMinhaLoja>>["loja"],
  novas: string[],
) {
  const atuais = categoriasDaLoja(loja);
  const faltam = [...new Set(novas.map((c) => c.trim()).filter(Boolean))].filter(
    (c) => !atuais.some((a) => a.toLowerCase() === c.toLowerCase()),
  );
  if (faltam.length === 0) return;
  const iOutros = atuais.findIndex((c) => c.toLowerCase() === "outros");
  const lista = iOutros >= 0 ? [...atuais.slice(0, iOutros), ...faltam, ...atuais.slice(iOutros)] : [...atuais, ...faltam];
  await supabase.from("lojas").update({ categorias: lista.slice(0, 30) }).eq("id", loja.id);
  updateTag(tagLoja(loja.slug));
}

export async function salvarProduto(_: Estado, form: FormData): Promise<Estado> {
  const { supabase, loja } = await getMinhaLoja();
  let variantesBrutas: unknown;
  try {
    variantesBrutas = JSON.parse(String(form.get("variantes") ?? "[]"));
  } catch {
    return { erro: "Confira os tamanhos." };
  }

  const parsed = produtoSchema.safeParse({
    id: form.get("id") || undefined,
    nome: form.get("nome"),
    categoria: form.get("categoria"),
    preco: String(form.get("preco") ?? ""),
    cor: form.get("cor") || undefined,
    descricao: form.get("descricao") || undefined,
    visivel: form.get("visivel") === "on",
    sacola_id: String(form.get("sacola_id") ?? "") || undefined,
    fotos: form.getAll("fotos").map(String).filter(Boolean),
    variantes: variantesBrutas,
    depois: form.get("depois") || undefined,
  });
  if (!parsed.success) return { erro: parsed.error.issues[0]?.message ?? "Confira os dados." };
  const d = parsed.data;

  const codigos = d.variantes.map((v) => v.codigo_barras).filter(Boolean);
  if (new Set(codigos).size !== codigos.length) return { erro: "Há códigos de barras repetidos entre os tamanhos." };
  if (d.variantes.length > 1) {
    if (d.variantes.some((v) => ehUnico(v.tamanho))) return { erro: "Informe o tamanho de cada linha (ou marque “Sem tamanho”)." };
    const tams = d.variantes.map((v) => v.tamanho.toUpperCase());
    if (new Set(tams).size !== tams.length) return { erro: "Há tamanhos repetidos." };
  }

  const dadosProduto = {
    nome: d.nome,
    categoria: d.categoria,
    preco: d.preco,
    cor: d.cor ?? null,
    descricao: d.descricao ?? null,
    visivel: d.visivel,
    fotos: d.fotos,
  };

  // Sacola da peça: a escolhida (se for uma sacola aberta da loja) ou a primeira aberta
  const abertas = await getSacolasAbertas(loja.id);
  const sacolaEscolhida = abertas.find((s) => s.id === d.sacola_id)?.id;

  let produtoId = d.id;
  if (produtoId) {
    const { error } = await supabase
      .from("produtos")
      .update({ ...dadosProduto, ...(sacolaEscolhida ? { sacola_id: sacolaEscolhida } : {}) })
      .eq("id", produtoId)
      .eq("loja_id", loja.id);
    if (error) return { erro: erroAmigavel(error.message) };
  } else {
    if (abertas.length > 1 && !sacolaEscolhida) return { erro: "Escolha de qual sacola é este produto." };
    const { data, error } = await supabase
      .from("produtos")
      .insert({ ...dadosProduto, loja_id: loja.id, sacola_id: sacolaEscolhida ?? abertas[0]?.id ?? null })
      .select("id")
      .single();
    if (error) return { erro: erroAmigavel(error.message) };
    produtoId = data.id as string;
  }

  // Variantes: atualiza as existentes, cria as novas, remove (ou zera) as retiradas
  const { data: atuais } = await supabase.from("variantes").select("id, vendidos").eq("produto_id", produtoId);
  const manter = new Set(d.variantes.map((v) => v.id).filter(Boolean));
  for (const a of atuais ?? []) {
    if (manter.has(a.id)) continue;
    if (a.vendidos > 0) await supabase.from("variantes").update({ estoque: 0 }).eq("id", a.id);
    else await supabase.from("variantes").delete().eq("id", a.id);
  }
  for (const v of d.variantes) {
    const linha = {
      tamanho: ehUnico(v.tamanho) ? TAMANHO_UNICO : v.tamanho,
      codigo_barras: v.codigo_barras || null,
      estoque: v.estoque,
    };
    const { error } = v.id
      ? await supabase.from("variantes").update(linha).eq("id", v.id).eq("loja_id", loja.id)
      : await supabase.from("variantes").insert({ ...linha, produto_id: produtoId, loja_id: loja.id });
    if (error) return { erro: erroAmigavel(error.message) };
  }

  await guardarCategorias(supabase, loja, [d.categoria]);
  updateTag(tagProdutos(loja.id));
  revalidatePath("/painel", "layout");
  revalidatePath(`/${loja.slug}`, "layout");
  const { data: salvo } = await supabase.from("produtos").select("sacola_id").eq("id", produtoId).maybeSingle();

  if (d.depois === "outro") {
    // Próximo cadastro já vem com a mesma sacola, categoria, preço e tipo (com ou sem tamanho)
    const q = new URLSearchParams({
      ...(salvo?.sacola_id ? { sacola: salvo.sacola_id } : {}),
      categoria: d.categoria,
      preco: d.preco.toFixed(2).replace(".", ","),
      tam: d.variantes.some((v) => !ehUnico(v.tamanho)) ? "1" : "0",
      salvo: d.nome,
      n: String(Date.now()),
    });
    redirect(`/painel/produtos/novo?${q.toString()}`);
  }
  redirect(`/painel/sacola?salvo=1${salvo?.sacola_id ? `&sacola=${salvo.sacola_id}` : ""}`);
}

export async function excluirProduto(produtoId: string) {
  const { supabase, loja } = await getMinhaLoja();
  const { data: vendidas } = await supabase
    .from("variantes")
    .select("vendidos")
    .eq("produto_id", produtoId)
    .gt("vendidos", 0)
    .limit(1);
  if (vendidas && vendidas.length) {
    // Já teve venda: só esconde, para manter o histórico
    await supabase.from("produtos").update({ visivel: false }).eq("id", produtoId).eq("loja_id", loja.id);
    await supabase.from("variantes").update({ estoque: 0 }).eq("produto_id", produtoId);
  } else {
    await supabase.from("produtos").delete().eq("id", produtoId).eq("loja_id", loja.id);
  }
  updateTag(tagProdutos(loja.id));
  revalidatePath("/painel", "layout");
  redirect("/painel/sacola");
}

// ───────────────────────── cadastro em lote (bipar a sacola inteira)

export type SituacaoCodigo =
  | { codigo: string; tipo: "novo" }
  | { codigo: string; tipo: "existente"; variante_id: string; nome: string; tamanho: string; estoque: number; sacolaAberta: boolean; sacola: string | null };

/** Diz, para cada código bipado, se já está cadastrado (e onde) ou se é novo. */
export async function consultarCodigos(codigos: string[]): Promise<SituacaoCodigo[]> {
  const lista = [...new Set(codigos.map((c) => String(c).trim()).filter((c) => c && c.length <= 64))].slice(0, 300);
  if (lista.length === 0) return [];
  const { supabase, loja } = await getMinhaLoja();
  const { data } = await supabase
    .from("variantes")
    .select("id, tamanho, estoque, codigo_barras, produtos!inner(nome, sacola_id, sacolas(nome, status))")
    .eq("loja_id", loja.id)
    .in("codigo_barras", lista);
  type Linha = {
    id: string;
    tamanho: string;
    estoque: number;
    codigo_barras: string;
    produtos: { nome: string; sacolas: { nome: string; status: string } | { nome: string; status: string }[] | null } | { nome: string; sacolas: unknown }[];
  };
  const umDe = <T,>(v: T | T[] | null | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;
  const achados = new Map(((data ?? []) as unknown as Linha[]).map((l) => [l.codigo_barras, l]));
  return lista.map((codigo) => {
    const l = achados.get(codigo);
    if (!l) return { codigo, tipo: "novo" as const };
    const p = umDe(l.produtos as { nome: string; sacolas: { nome: string; status: string } | { nome: string; status: string }[] | null }[]);
    const sacola = umDe(p?.sacolas ?? null);
    return {
      codigo,
      tipo: "existente" as const,
      variante_id: l.id,
      nome: p?.nome ?? "Produto",
      tamanho: l.tamanho,
      estoque: l.estoque,
      // produto sem sacola (cadastro antigo) conta como aberto
      sacolaAberta: !sacola || sacola.status === "aberta",
      sacola: sacola?.nome ?? null,
    };
  });
}

const precoTexto = z
  .union([z.string(), z.number()])
  .transform((v) => (typeof v === "number" ? v : Number(String(v).replace(/\./g, "").replace(",", "."))))
  .refine((v) => Number.isFinite(v) && v >= 0 && v < 1_000_000, "Preço inválido.");

const bipagemSchema = z.object({
  sacola_id: z.string().optional(),
  visivel: z.boolean(),
  novos: z
    .array(
      z.object({
        codigo: z.string().trim().min(1).max(64),
        quantidade: z.number().int().min(1).max(999),
        nome: z.string().trim().min(2, "Dê nome a todos os produtos.").max(80),
        preco: precoTexto,
        categoria: z.string().trim().min(1).max(40),
        tamanho: z.string().trim().max(20).optional().default(""),
      }),
    )
    .max(300),
  somar: z.array(z.object({ variante_id: z.uuid(), quantidade: z.number().int().min(1).max(999) })).max(300),
});

/**
 * Grava de uma vez o que foi bipado:
 *  • códigos novos viram produtos (mesmo nome + preço + categoria com tamanhos diferentes = um produto com vários tamanhos);
 *  • códigos que já existem em sacola aberta ganham a quantidade bipada no estoque.
 */
export async function salvarBipagem(entrada: z.input<typeof bipagemSchema>) {
  const parsed = bipagemSchema.safeParse(entrada);
  if (!parsed.success) return { erro: parsed.error.issues[0]?.message ?? "Confira os produtos." };
  const d = parsed.data;
  const { supabase, loja } = await getMinhaLoja();

  const abertas = await getSacolasAbertas(loja.id);
  const sacolaId = abertas.find((s) => s.id === d.sacola_id)?.id ?? (abertas.length === 1 ? abertas[0].id : null);
  if (d.novos.length && abertas.length > 1 && !sacolaId) return { erro: "Escolha de qual sacola são os produtos." };

  // Códigos repetidos ou já cadastrados
  const codigos = d.novos.map((n) => n.codigo);
  if (new Set(codigos).size !== codigos.length) return { erro: "Há códigos repetidos na lista." };
  if (codigos.length) {
    const { data: ja } = await supabase.from("variantes").select("codigo_barras").eq("loja_id", loja.id).in("codigo_barras", codigos);
    const lista = ((ja ?? []) as { codigo_barras: string }[]).map((x) => x.codigo_barras);
    if (lista.length) return { erro: `Já cadastrado: ${lista.slice(0, 3).join(", ")}${lista.length > 3 ? "…" : ""}. Bipe de novo para somar ao estoque.` };
  }

  // Agrupa os tamanhos do mesmo produto
  const grupos = new Map<string, typeof d.novos>();
  d.novos.forEach((n, i) => {
    const chave = ehUnico(n.tamanho)
      ? `linha-${i}`
      : `${n.nome.toLowerCase().replace(/\s+/g, " ")}|${n.preco}|${n.categoria.toLowerCase()}`;
    grupos.set(chave, [...(grupos.get(chave) ?? []), n]);
  });
  for (const itens of grupos.values()) {
    const tams = itens.map((n) => n.tamanho.toUpperCase());
    if (new Set(tams).size !== tams.length) return { erro: `“${itens[0].nome}” tem o mesmo tamanho em duas etiquetas. Confira os tamanhos.` };
  }

  const produtos: Record<string, unknown>[] = [];
  const variantes: Record<string, unknown>[] = [];
  for (const itens of grupos.values()) {
    const id = crypto.randomUUID();
    const p = itens[0];
    produtos.push({ id, loja_id: loja.id, sacola_id: sacolaId, nome: p.nome, categoria: p.categoria, preco: p.preco, visivel: d.visivel, fotos: [] });
    for (const n of itens) {
      variantes.push({
        produto_id: id,
        loja_id: loja.id,
        tamanho: ehUnico(n.tamanho) ? TAMANHO_UNICO : n.tamanho.toUpperCase(),
        codigo_barras: n.codigo,
        estoque: n.quantidade,
      });
    }
  }
  if (produtos.length) {
    const { error } = await supabase.from("produtos").insert(produtos);
    if (error) return { erro: erroAmigavel(error.message) };
    const { error: errV } = await supabase.from("variantes").insert(variantes);
    if (errV) {
      await supabase.from("produtos").delete().in("id", produtos.map((p) => p.id as string)).eq("loja_id", loja.id);
      return { erro: erroAmigavel(errV.message) };
    }
    await guardarCategorias(supabase, loja, d.novos.map((n) => n.categoria));
  }

  // Soma ao estoque (só em produtos de sacola aberta)
  let somados = 0;
  if (d.somar.length) {
    const { data: vs } = await supabase
      .from("variantes")
      .select("id, estoque, produtos!inner(sacola_id, sacolas(status))")
      .eq("loja_id", loja.id)
      .in("id", d.somar.map((x) => x.variante_id));
    type V = { id: string; estoque: number; produtos: { sacolas: { status: string } | { status: string }[] | null } | { sacolas: unknown }[] };
    for (const v of (vs ?? []) as unknown as V[]) {
      const prod = (Array.isArray(v.produtos) ? v.produtos[0] : v.produtos) as { sacolas: { status: string } | { status: string }[] | null } | undefined;
      const sac = Array.isArray(prod?.sacolas) ? prod?.sacolas[0] : prod?.sacolas;
      if (sac && sac.status !== "aberta") continue;
      const qtd = d.somar.find((x) => x.variante_id === v.id)?.quantidade ?? 0;
      const { error } = await supabase.from("variantes").update({ estoque: Math.min(999, v.estoque + qtd) }).eq("id", v.id).eq("loja_id", loja.id);
      if (!error) somados += qtd;
    }
  }

  updateTag(tagProdutos(loja.id));
  revalidatePath("/painel", "layout");
  revalidatePath(`/${loja.slug}`, "layout");
  return { ok: true as const, produtos: produtos.length, unidades: d.novos.reduce((a, n) => a + n.quantidade, 0), somados, sacolaId };
}

// ───────────────────────── sacolas

export async function fecharSacola(sacolaId: string) {
  const { supabase, loja } = await getMinhaLoja();
  await supabase
    .from("sacolas")
    .update({ status: "fechada", fechada_em: new Date().toISOString() })
    .eq("id", sacolaId)
    .eq("loja_id", loja.id);
  // Peças que voltam para a revendedora saem da vitrine
  const { data: prods } = await supabase.from("produtos").select("id").eq("sacola_id", sacolaId);
  const ids = ((prods ?? []) as { id: string }[]).map((p) => p.id);
  if (ids.length) await supabase.from("produtos").update({ visivel: false }).in("id", ids);
  updateTag(tagProdutos(loja.id));
  revalidatePath("/painel", "layout");
  redirect(`/painel/sacola/acerto/${sacolaId}`);
}

const novaSacolaSchema = z.object({
  fornecedora_id: z.string().optional().default(""),
  nova_empresa: z.string().trim().max(60).optional().default(""),
  nome: z.string().trim().min(2, "Dê um nome para a sacola."),
  recebida_em: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida."),
  dias: z.coerce.number().int().min(7).max(180),
  percentual_lucro: z.coerce.number().min(0).max(100),
});

export async function abrirSacola(_: Estado, form: FormData): Promise<Estado> {
  const { supabase, loja } = await getMinhaLoja();
  const parsed = novaSacolaSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { erro: parsed.error.issues[0]?.message ?? "Confira os dados da sacola." };
  const d = parsed.data;

  // Empresa: uma das que já existem ou uma nova
  let fornecedoraId = d.fornecedora_id;
  if (!fornecedoraId || fornecedoraId === "nova") {
    if (d.nova_empresa.length < 2) return { erro: "Diga o nome da empresa dessa sacola." };
    const { data, error } = await supabase
      .from("fornecedoras")
      .insert({ loja_id: loja.id, nome: d.nova_empresa, percentual_lucro: d.percentual_lucro, prazo_dias: d.dias })
      .select("id")
      .single();
    if (error) return { erro: erroAmigavel(error.message) };
    fornecedoraId = data.id as string;
  }

  const devolver = new Date(d.recebida_em + "T12:00:00");
  devolver.setDate(devolver.getDate() + d.dias);
  const { data: nova, error } = await supabase
    .from("sacolas")
    .insert({
      loja_id: loja.id,
      fornecedora_id: fornecedoraId,
      nome: d.nome,
      recebida_em: d.recebida_em,
      devolver_ate: devolver.toISOString().slice(0, 10),
      percentual_lucro: d.percentual_lucro,
    })
    .select("id")
    .single();
  if (error) return { erro: erroAmigavel(error.message) };
  revalidatePath("/painel", "layout");
  redirect(`/painel/sacola?sacola=${nova.id}`);
}

const empresaSchema = z.object({
  id: z.string().min(1),
  nome: z.string().trim().min(2, "Nome muito curto.").max(60),
  percentual_lucro: z.coerce.number().min(0).max(100),
  prazo_dias: z.coerce.number().int().min(7).max(180),
});

export async function salvarEmpresa(_: Estado, form: FormData): Promise<Estado> {
  const { supabase, loja } = await getMinhaLoja();
  const parsed = empresaSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { erro: parsed.error.issues[0]?.message ?? "Confira os dados." };
  const { id, ...dados } = parsed.data;
  const { error } = await supabase.from("fornecedoras").update(dados).eq("id", id).eq("loja_id", loja.id);
  if (error) return { erro: erroAmigavel(error.message) };
  revalidatePath("/painel", "layout");
  return { ok: "Empresa salva." };
}

// ───────────────────────── loja (white label)

const textoOpcional = (max: number) => z.string().trim().max(max).optional().default("");
const usuarioRede = z
  .string()
  .trim()
  .transform((v) => v.replace(/^https?:\/\/(www\.)?(instagram|tiktok)\.com\/@?/i, "").replace(/^@/, "").replace(/\/.*$/, ""))
  .refine((v) => v === "" || /^[A-Za-z0-9._]{1,30}$/.test(v), "Usuário de rede social inválido.")
  .optional()
  .default("");

const lojaSchema = z.object({
  nome: z.string().trim().min(2, "Dê um nome para a loja.").max(60),
  cidade: z.string().trim().max(60).optional(),
  whatsapp: z.string().transform((v) => v.replace(/\D/g, "")).refine((v) => v.length >= 10 && v.length <= 13, "WhatsApp inválido."),
  tema: z.enum(["roxo", "azul", "neutro", "marinho", "vermelho", "verde", "rosa", "lilas", "pessego", "salvia"]),
  cor_personalizada: z.union([z.string().regex(/^#[0-9a-fA-F]{6}$/), z.literal("")]).optional().default(""),
  fonte: z.enum(["esportiva", "moderna", "elegante", "romantica"]),
  formato: z.enum(["reto", "suave", "arco"]),
  segmento: z.enum(["lingerie", "roupas", "calcados", "semijoias", "acessorios", "cosmeticos", "variados"]),
  logo_url: z.union([z.url(), z.literal("")]).optional(),
  capa_url: z.union([z.url(), z.literal("")]).optional(),
  aviso_topo: textoOpcional(140),
  destaque_etiqueta: textoOpcional(40),
  destaque_titulo: textoOpcional(90),
  destaque_texto: textoOpcional(240),
  destaque_botao: textoOpcional(30),
  novidades_titulo: textoOpcional(60),
  sobre_titulo: textoOpcional(60),
  sobre_texto: textoOpcional(1200),
  contato_texto: textoOpcional(160),
  instagram: usuarioRede,
  tiktok: usuarioRede,
});

const secoesSchema = z
  .array(z.object({ id: z.enum(["destaque", "vantagens", "novidades", "sobre", "contato"]), visivel: z.boolean() }))
  .max(10);
const categoriasSchema = z
  .array(z.string().trim().min(1).max(40))
  .max(30, "No máximo 30 categorias.")
  .transform((l) => l.filter((c, i) => l.findIndex((x) => x.toLowerCase() === c.toLowerCase()) === i));
const vantagensSchema = z
  .array(z.object({ titulo: z.string().trim().max(40), texto: z.string().trim().max(80) }))
  .max(4);

export async function salvarLoja(_: Estado, form: FormData): Promise<Estado> {
  const { supabase, loja } = await getMinhaLoja();
  const parsed = lojaSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { erro: parsed.error.issues[0]?.message ?? "Confira os dados." };
  let secoes: z.infer<typeof secoesSchema>;
  let vantagens: z.infer<typeof vantagensSchema>;
  let categorias: z.infer<typeof categoriasSchema>;
  try {
    categorias = categoriasSchema.parse(JSON.parse(String(form.get("categorias") ?? "[]")));
    secoes = secoesSchema.parse(JSON.parse(String(form.get("secoes") ?? "[]")));
    vantagens = vantagensSchema.parse(JSON.parse(String(form.get("vantagens") ?? "[]"))).filter((v) => v.titulo);
  } catch {
    return { erro: "Confira as categorias, as seções e as vantagens." };
  }
  const d = parsed.data;
  const whatsapp = d.whatsapp.startsWith("55") && d.whatsapp.length >= 12 ? d.whatsapp : `55${d.whatsapp}`;
  const ouNulo = (v: string | undefined) => (v && v.trim() ? v.trim() : null);
  const { error } = await supabase
    .from("lojas")
    .update({
      nome: d.nome,
      cidade: ouNulo(d.cidade),
      whatsapp,
      tema: d.tema,
      cor_personalizada: ouNulo(d.cor_personalizada),
      fonte: d.fonte,
      formato: d.formato,
      segmento: d.segmento,
      // vazia = usar as sugeridas para o segmento
      categorias: categorias.length ? categorias : null,
      logo_url: ouNulo(d.logo_url),
      capa_url: ouNulo(d.capa_url),
      // aviso do topo vazio = sem faixa (string vazia é diferente de "usar o padrão")
      aviso_topo: d.aviso_topo,
      destaque_etiqueta: ouNulo(d.destaque_etiqueta),
      destaque_titulo: ouNulo(d.destaque_titulo),
      destaque_texto: ouNulo(d.destaque_texto),
      destaque_botao: ouNulo(d.destaque_botao),
      novidades_titulo: ouNulo(d.novidades_titulo),
      sobre_titulo: ouNulo(d.sobre_titulo),
      sobre_texto: ouNulo(d.sobre_texto),
      contato_texto: ouNulo(d.contato_texto),
      instagram: ouNulo(d.instagram),
      tiktok: ouNulo(d.tiktok),
      secoes,
      vantagens,
    })
    .eq("id", loja.id);
  if (error) return { erro: erroAmigavel(error.message) };
  updateTag(tagLoja(loja.slug));
  revalidatePath("/painel", "layout");
  revalidatePath(`/${loja.slug}`, "layout");
  return { ok: "Loja salva! A vitrine já está atualizada." };
}

// ───────────────────────── senha

export async function trocarSenha(_: Estado, form: FormData): Promise<Estado> {
  const { supabase } = await getMinhaLoja();
  const senha = String(form.get("senha") ?? "");
  if (senha.length < 8) return { erro: "A senha precisa ter pelo menos 8 caracteres." };
  const { error } = await supabase.auth.updateUser({ password: senha });
  if (error) return { erro: "Não deu para trocar a senha. Peça um link novo." };
  return { ok: "Senha trocada!" };
}

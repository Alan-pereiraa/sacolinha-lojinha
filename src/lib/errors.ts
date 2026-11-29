export const FALLBACK_ERROR = "Não deu certo agora. Tente de novo.";

const RULES: [RegExp, string | ((message: string) => string)][] = [
  [/variants_store_id_barcode_key/i, "Esse código de barras já está cadastrado em outro produto."],
  [/stores_slug_key/i, "Esse endereço de vitrine já está em uso. Escolha outro."],
  [/Sem estoque/i, (message) => message.replace(/^.*Sem estoque/, "Sem estoque")],
  [/bags_one_open_per_supplier/i, "Essa empresa já tem uma sacola aberta. Feche a atual antes de abrir outra dela."],
  [/suppliers_store_id_name_key/i, "Você já tem uma empresa com esse nome."],
  [/de outra loja/i, "Essa sacola ou empresa não é da sua loja."],
  [/Caderninho: informe o nome/i, "No caderninho, informe o nome de quem vai pagar."],
  [/WhatsApp da cliente inválido/i, "WhatsApp da cliente inválido: use DDD + número, ex.: (42) 99999-0000."],
  [/duplicate key/i, "Esse código de barras já está cadastrado em outro produto."],
];

export function friendlyError(message: string) {
  for (const [pattern, result] of RULES) {
    if (pattern.test(message)) return typeof result === "string" ? result : result(message);
  }
  return FALLBACK_ERROR;
}

export class DataError extends Error {}

export function assertOk(error: { message: string } | null | undefined) {
  if (error) throw new DataError(error.message);
}

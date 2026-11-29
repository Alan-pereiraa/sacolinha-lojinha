import { addDays, installmentSchedule, todayBrazil } from "@/lib/domain/installments";
import { DEMO_STORE_ID, DEMO_USER, initialData, type Row } from "./data";

type Database = Record<string, Row[]>;
type Result = { data: unknown; error: { message: string } | null };

const store = globalThis as unknown as { __sacolinhaDemo?: Database };
function database(): Database {
  if (!store.__sacolinhaDemo) store.__sacolinhaDemo = initialData();
  return store.__sacolinhaDemo;
}

const clone = <T,>(value: T): T => structuredClone(value);
const ALL_RELATIONS = "variants products bags suppliers sale_items sales";
const mentionsBags = (select: string) => /bags(!inner)?\(/.test(select);

function attachRelations(table: string, rows: Row[], select: string) {
  const db = database();
  const bagOf = (bagId: unknown) => db.bags.find((b) => b.id === bagId) ?? null;
  return rows.map((row) => {
    const result: Row = { ...row };
    if (table === "products" && select.includes("variants")) result.variants = db.variants.filter((v) => v.product_id === row.id);
    if (table === "products" && mentionsBags(select)) result.bags = bagOf(row.bag_id);
    if (table === "variants" && select.includes("products")) {
      const product = db.products.find((p) => p.id === row.product_id);
      result.products = product ? (mentionsBags(select) ? { ...product, bags: bagOf(product.bag_id) } : product) : null;
    }
    if (table === "bags" && select.includes("suppliers")) result.suppliers = db.suppliers.find((s) => s.id === row.supplier_id) ?? null;
    if (table === "sales" && select.includes("sale_items")) result.sale_items = db.sale_items.filter((i) => i.sale_id === row.id);
    if (table === "installments" && select.includes("sales")) {
      const sale = db.sales.find((s) => s.id === row.sale_id);
      result.sales = sale ? { ...sale, sale_items: db.sale_items.filter((i) => i.sale_id === sale.id) } : null;
    }
    return result;
  });
}

function valueAt(row: Row, path: string): unknown {
  let current: unknown = row;
  for (const part of path.split(".")) {
    const value = Array.isArray(current) ? current[0] : current;
    current = (value as Row | null | undefined)?.[part];
  }
  return current;
}

function valuesAt(row: Row, path: string): unknown[] {
  let current: unknown[] = [row];
  for (const part of path.split(".")) {
    current = current.flatMap((x) => (Array.isArray(x) ? x : [x])).map((x) => (x as Row | null | undefined)?.[part]);
  }
  return current.flatMap((x) => (Array.isArray(x) ? x : [x]));
}

function uniqueViolation(table: string, rows: Row[], candidate: Row, ignoreIds: Set<unknown> = new Set()) {
  if (table === "variants" && candidate.barcode && rows.some((v) => !ignoreIds.has(v.id) && v.store_id === DEMO_STORE_ID && v.barcode === candidate.barcode))
    return "duplicate key value violates unique constraint variants_store_id_barcode_key";
  if (table === "bags" && rows.some((b) => b.supplier_id === candidate.supplier_id && b.status === "open"))
    return "duplicate key value violates unique constraint bags_one_open_per_supplier";
  if (table === "suppliers" && rows.some((s) => s.store_id === candidate.store_id && String(s.name).toLowerCase() === String(candidate.name).toLowerCase()))
    return "duplicate key value violates unique constraint suppliers_store_id_name_key";
  return null;
}

const INSERT_DEFAULTS: Record<string, Row> = {
  variants: { stock: 1, sold_count: 0 },
  products: { photos: [], visible: true, broadcast_at: null },
  bags: { status: "open", closed_at: null },
};

type Filter = (row: Row) => boolean;

class Query implements PromiseLike<Result> {
  private filters: Filter[] = [];
  private operation: "select" | "insert" | "update" | "delete" = "select";
  private columns = "*";
  private payload: Row | Row[] | null = null;
  private ordering: { column: string; ascending: boolean } | null = null;
  private max: number | null = null;
  private mode: "list" | "single" | "maybe" = "list";

  constructor(private table: string) {}

  select(columns = "*") {
    this.columns = columns;
    return this;
  }
  insert(rows: Row | Row[]) {
    this.operation = "insert";
    this.payload = rows;
    return this;
  }
  update(changes: Row) {
    this.operation = "update";
    this.payload = changes;
    return this;
  }
  delete() {
    this.operation = "delete";
    return this;
  }
  eq(column: string, value: unknown) {
    this.filters.push((row) => valueAt(row, column) === value);
    return this;
  }
  in(column: string, values: unknown[]) {
    this.filters.push((row) => values.includes(valueAt(row, column)));
    return this;
  }
  gt(column: string, value: number) {
    this.filters.push((row) => valuesAt(row, column).some((x) => Number(x) > value));
    return this;
  }
  is(column: string, value: null) {
    this.filters.push((row) => (valueAt(row, column) ?? null) === value);
    return this;
  }
  gte(column: string, value: string | number) {
    this.filters.push((row) => {
      const x = valueAt(row, column);
      return x !== null && x !== undefined && (x as string | number) >= value;
    });
    return this;
  }
  order(column: string, options?: { ascending?: boolean }) {
    this.ordering = { column, ascending: options?.ascending ?? true };
    return this;
  }
  limit(n: number) {
    this.max = n;
    return this;
  }
  range(from: number, to: number) {
    this.max = to + 1;
    this.offset = from;
    return this;
  }
  private offset = 0;
  single() {
    this.mode = "single";
    return this;
  }
  maybeSingle() {
    this.mode = "maybe";
    return this;
  }

  private run(): Result {
    const db = database();
    const rows = (db[this.table] ??= []);

    if (this.operation === "insert") {
      const created: Row[] = (Array.isArray(this.payload) ? this.payload : [this.payload!]).map((p) => ({
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
        ...(INSERT_DEFAULTS[this.table] ?? {}),
        ...p,
      }));
      for (const row of created) {
        const violation = uniqueViolation(this.table, rows, row);
        if (violation) return { data: null, error: { message: violation } };
      }
      rows.push(...created);
      return this.shape(clone(created));
    }

    const withRelations = attachRelations(this.table, rows, this.columns + (this.filters.length ? ` ${ALL_RELATIONS}` : ""));
    const targets = withRelations.filter((row) => this.filters.every((f) => f(row)));
    const ids = new Set(targets.map((t) => t.id));

    if (this.operation === "update") {
      const changes = this.payload as Row;
      if (this.table === "variants" && changes.barcode) {
        const violation = uniqueViolation(this.table, rows, changes, ids);
        if (violation) return { data: null, error: { message: violation } };
      }
      rows.forEach((row) => ids.has(row.id) && Object.assign(row, changes));
      if (this.table === "installments") syncSalesPaid();
      return { data: null, error: null };
    }
    if (this.operation === "delete") {
      db[this.table] = rows.filter((row) => !ids.has(row.id));
      if (this.table === "products") db.variants = db.variants.filter((v) => !ids.has(v.product_id));
      return { data: null, error: null };
    }

    let result = attachRelations(this.table, rows, this.columns).filter((row) => ids.has(row.id));
    if (this.ordering) {
      const { column, ascending } = this.ordering;
      result = [...result].sort((a, b) => {
        const x = a[column] as string | number, y = b[column] as string | number;
        return (x > y ? 1 : x < y ? -1 : 0) * (ascending ? 1 : -1);
      });
    }
    const total = result.length;
    if (this.max !== null) result = result.slice(this.offset, this.max);
    return { ...this.shape(clone(result)), count: total } as Result;
  }

  private shape(rows: Row[]): Result {
    if (this.mode === "list") return { data: rows, error: null };
    if (this.mode === "single" && rows.length !== 1) return { data: null, error: { message: "JSON object requested, multiple (or no) rows returned" } };
    return { data: rows[0] ?? null, error: null };
  }

  then<A = Result, B = never>(
    onFulfilled?: ((value: Result) => A | PromiseLike<A>) | null,
    onRejected?: ((reason: unknown) => B | PromiseLike<B>) | null,
  ): PromiseLike<A | B> {
    return Promise.resolve().then(() => this.run()).then(onFulfilled, onRejected);
  }
}

type FinalizeSaleArgs = {
  p_items: { variant_id: string; quantity: number }[];
  p_payment_method: string;
  p_installment_count: number;
  p_customer_name: string | null;
  p_customer_whatsapp: string | null;
  p_first_due_on: string | null;
  p_due_by_bag_return: boolean;
  p_auto_reminders: boolean;
};

function finalizeSale(args: FinalizeSaleArgs): Result {
  const db = database();
  const isTab = args.p_payment_method === "tab";
  if (isTab && !args.p_customer_name?.trim()) return { data: null, error: { message: "Caderninho: informe o nome de quem vai pagar" } };
  let whatsapp = (args.p_customer_whatsapp ?? "").replace(/\D/g, "") || null;
  if (whatsapp && whatsapp.length >= 10 && whatsapp.length <= 11) whatsapp = "55" + whatsapp;
  if (whatsapp && (whatsapp.length < 12 || whatsapp.length > 13)) return { data: null, error: { message: "WhatsApp da cliente inválido" } };

  const lines: { variant: Row; product: Row; quantity: number }[] = [];
  let total = 0;
  for (const item of args.p_items) {
    const variant = db.variants.find((v) => v.id === item.variant_id && v.store_id === DEMO_STORE_ID);
    if (!variant) return { data: null, error: { message: "Peça não encontrada" } };
    const product = db.products.find((p) => p.id === variant.product_id)!;
    if ((variant.stock as number) < item.quantity) return { data: null, error: { message: `Sem estoque: ${product.name} (${variant.size})` } };
    lines.push({ variant, product, quantity: item.quantity });
    total += Number(product.price) * item.quantity;
  }
  total = Math.round(total * 100) / 100;

  const saleId = crypto.randomUUID();
  const bagOf = (bagId: unknown) => db.bags.find((b) => b.id === bagId);
  let commission = 0;
  for (const { variant, product, quantity } of lines) {
    variant.stock = (variant.stock as number) - quantity;
    variant.sold_count = (variant.sold_count as number) + quantity;
    const itemCommission = Math.round(Number(product.price) * quantity * Number(bagOf(product.bag_id)?.commission_rate ?? 0)) / 100;
    commission += itemCommission;
    db.sale_items.push({
      id: crypto.randomUUID(), sale_id: saleId, variant_id: variant.id, product_name: product.name, size: variant.size,
      price: product.price, quantity, bag_id: product.bag_id ?? null, commission: itemCommission,
    });
  }

  const bagIds = [...new Set(lines.map((l) => l.product.bag_id).filter(Boolean))];
  const returnDates = bagIds.map(bagOf).filter((b) => b?.status === "open").map((b) => String(b!.return_by)).sort();
  const count = isTab ? Math.max(1, Math.min(12, args.p_installment_count)) : 1;
  db.sales.push({
    id: saleId, store_id: DEMO_STORE_ID, bag_id: bagIds.length === 1 ? bagIds[0] : null, total,
    commission: Math.round(commission * 100) / 100, payment_method: args.p_payment_method,
    installment_count: count, customer_name: args.p_customer_name?.trim() || null, customer_whatsapp: isTab ? whatsapp : null,
    auto_reminders: isTab && Boolean(whatsapp) && args.p_auto_reminders, paid: !isTab, created_at: new Date().toISOString(),
  });

  if (isTab) {
    const today = todayBrazil();
    const schedule = installmentSchedule({
      total,
      count,
      today,
      firstDueOn: args.p_first_due_on ?? addDays(today, 30),
      dueByBagReturn: args.p_due_by_bag_return ? returnDates[0] ?? null : null,
    });
    for (const { number, amount, dueOn } of schedule) {
      db.installments.push({
        id: crypto.randomUUID(), store_id: DEMO_STORE_ID, sale_id: saleId, number, installment_count: count, amount, due_on: dueOn,
        paid_at: null, reminder_count: 0, overdue_reminder_count: 0, last_reminder_on: null, created_at: new Date().toISOString(),
      });
    }
  }
  return { data: saleId, error: null };
}

function syncSalesPaid() {
  const db = database();
  for (const sale of db.sales) {
    if (sale.payment_method !== "tab") continue;
    sale.paid = !db.installments.some((i) => i.sale_id === sale.id && !i.paid_at);
  }
}

const ok = { data: {}, error: null };

export function createDemoClient() {
  return {
    from: (table: string) => new Query(table),
    rpc: async (name: string, args: Record<string, unknown>) => {
      if (name === "is_slug_available") return { data: !database().stores.some((s) => s.slug === args.p_slug), error: null };
      if (name === "finalize_sale") return finalizeSale(args as unknown as FinalizeSaleArgs);
      return { data: null, error: { message: `rpc ${name} unavailable in demo mode` } };
    },
    auth: {
      getUser: async () => ({ data: { user: DEMO_USER }, error: null }),
      getClaims: async () => ({
        data: { claims: { sub: DEMO_USER.id, email: DEMO_USER.email, user_metadata: DEMO_USER.user_metadata } },
        error: null,
      }),
      signInWithPassword: async () => ok,
      signOut: async () => ok,
      signUp: async () => ({ data: { session: {}, user: DEMO_USER }, error: null }),
      resetPasswordForEmail: async () => ok,
      resend: async () => ok,
      exchangeCodeForSession: async () => ok,
      verifyOtp: async () => ok,
      updateUser: async () => ok,
    },
  };
}

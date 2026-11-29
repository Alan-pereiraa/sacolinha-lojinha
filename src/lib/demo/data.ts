const id = (n: number) => `0d3a1c2e-5ac0-4000-8000-${String(n).padStart(12, "0")}`;

function ean13(base12: string) {
  const sum = base12.split("").reduce((acc, digit, i) => acc + Number(digit) * (i % 2 ? 3 : 1), 0);
  return base12 + ((10 - (sum % 10)) % 10);
}

export const DEMO_USER = {
  id: id(1),
  email: "demo@sacolinha.app",
  user_metadata: { name: "Marina" },
};

export const DEMO_STORE_ID = id(2);
const BAG_ID = id(3);
const JEWELRY_BAG_ID = id(4);
const SUPPLIER_ID = id(5);
const JEWELRY_SUPPLIER_ID = id(6);

export type Row = Record<string, unknown>;

type SampleProduct = [name: string, category: string, price: number, description: string, color: string, variants: [size: string, stock: number, sold: number][]];

const SAMPLE_PRODUCTS: SampleProduct[] = [
  ["Camisa Brasil Torcedor 2026", "Camisas de time", 149.9, "Tecido leve com tecnologia que seca rápido. Escudo bordado.", "Amarela", [["P", 1, 1], ["M", 1, 2], ["G", 0, 1], ["GG", 2, 0]]],
  ["Anel Solitário Prata 925", "Semijoias", 59.9, "Prata 925 com zircônia. Acompanha saquinho para presente.", "Prata", [["Único", 3, 2]]],
  ["Brinco Argola Dourada", "Semijoias", 39.9, "Banho de ouro 18k, antialérgico. Argola média de 3 cm.", "Dourado", [["Único", 4, 3]]],
  ["Perfume Amadeirado 100 ml", "Perfumes", 129.9, "Notas de cedro, âmbar e baunilha. Fixação longa.", "", [["Único", 2, 1]]],
  ["Tênis Corrida Leve", "Tênis", 299.9, "Solado com amortecimento e cabedal respirável.", "Preto", [["38", 1, 0], ["39", 1, 1], ["40", 0, 1], ["41", 1, 0]]],
  ["Camiseta Dry Fit Treino", "Camisetas", 69.9, "Tecido dry fit que não amassa. Ótima para treino.", "Preta", [["M", 2, 1], ["G", 2, 0], ["GG", 1, 1]]],
  ["Colar Ponto de Luz", "Semijoias", 49.9, "Corrente veneziana 45 cm com pingente de zircônia.", "Dourado", [["Único", 2, 1]]],
  ["Camisa Flamengo Home", "Camisas de time", 159.9, "Versão torcedor, gola V, escudo emborrachado.", "Vermelha e preta", [["M", 1, 0], ["G", 1, 0], ["GG", 1, 0]]],
];

export function initialData(): Record<string, Row[]> {
  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86_400_000).toISOString();
  const dateIn = (d: number) => new Date(now.getTime() + d * 86_400_000).toISOString().slice(0, 10);

  const products: Row[] = [];
  const variants: Row[] = [];
  let n = 100;
  SAMPLE_PRODUCTS.forEach(([name, category, price, description, color, sizes], i) => {
    const productId = id(10 + i);
    products.push({
      id: productId, store_id: DEMO_STORE_ID, bag_id: category === "Semijoias" ? JEWELRY_BAG_ID : BAG_ID, name, category, price, description,
      color: color || null, photos: [], visible: true, broadcast_at: i < 3 ? daysAgo(5) : null,
      created_at: daysAgo(14 - i),
    });
    sizes.forEach(([size, stock, sold]) => {
      variants.push({
        id: id(n), product_id: productId, store_id: DEMO_STORE_ID, size, stock, sold_count: sold,
        barcode: ean13(`789123${String(n).padStart(6, "0")}`),
      });
      n++;
    });
  });

  const sale = (k: number, days: number, method: string, total: number, items: [string, string][], customer: string | null = null, whatsapp: string | null = null, dueInDays: number[] = []) => ({
    sale: {
      id: id(300 + k), store_id: DEMO_STORE_ID, bag_id: BAG_ID, total, commission: Math.round(total * 30) / 100, payment_method: method,
      installment_count: Math.max(1, dueInDays.length), customer_name: customer, customer_whatsapp: whatsapp, auto_reminders: Boolean(whatsapp),
      paid: method !== "tab", created_at: daysAgo(days),
    },
    items: items.map(([product_name, size], j) => ({
      id: id(400 + k * 10 + j), sale_id: id(300 + k), variant_id: null, product_name, size, price: total / items.length, quantity: 1,
      bag_id: BAG_ID, commission: Math.round((total / items.length) * 30) / 100,
    })),
    installments: dueInDays.map((due, j) => ({
      id: id(600 + k * 10 + j), store_id: DEMO_STORE_ID, sale_id: id(300 + k), number: j + 1, installment_count: dueInDays.length,
      amount: Math.round((total / dueInDays.length) * 100) / 100, due_on: dateIn(due),
      paid_at: due < -20 ? daysAgo(-due - 25) : null, reminder_count: due < 0 ? 1 : 0, overdue_reminder_count: due < 0 ? 1 : 0,
      last_reminder_on: due < 0 ? dateIn(due) : null, created_at: daysAgo(days),
    })),
  });
  const sales = [
    sale(1, 0, "pix", 149.9, [["Camisa Brasil Torcedor 2026", "M"]]),
    sale(2, 1, "card", 119.7, [["Brinco Argola Dourada", "Único"], ["Brinco Argola Dourada", "Único"], ["Brinco Argola Dourada", "Único"]]),
    sale(3, 2, "tab", 299.9, [["Tênis Corrida Leve", "40"]], "Juliana Costa", "5542999991111", [-3, 28, 58]),
    sale(4, 3, "cash", 129.9, [["Perfume Amadeirado 100 ml", "Único"]]),
    sale(5, 4, "tab", 59.9, [["Anel Solitário Prata 925", "Único"]], "Carlos da oficina", "5542999992222", [1]),
    sale(6, 6, "pix", 189.7, [["Camiseta Dry Fit Treino", "M"], ["Colar Ponto de Luz", "Único"], ["Camiseta Dry Fit Treino", "GG"]]),
    sale(7, 9, "tab", 149.9, [["Camisa Brasil Torcedor 2026", "P"]], "Larissa Ramos", null, [12, 46]),
  ];

  return {
    stores: [{
      id: DEMO_STORE_ID, owner_id: DEMO_USER.id, name: "Mania Store", slug: "mania-store", city: "Guarapuava, PR",
      whatsapp: "5542999990000", theme: "purple", font: "modern", photo_shape: "soft",
      segment: "assorted", categories: ["Camisas de time", "Camisetas", "Tênis", "Semijoias", "Perfumes", "Outros"], logo_url: null, cover_url: null,
      whatsapp_instance: null, whatsapp_group_id: null, whatsapp_group_name: null, created_at: daysAgo(20),
      reminders_enabled: true, reminder_days_before: 1, reminder_repeat_days: 3, reminder_max_overdue: 3,
      reminder_message: null, pix_key: "maniastore@email.com",
      custom_color: null, announcement: null, hero_label: null, hero_title: null, hero_text: null,
      hero_button: null, new_arrivals_title: null, about_title: null,
      about_text: "Revendo camisas de time, tênis, semijoias e perfumes aqui em Guarapuava. Atendo pelo WhatsApp e entrego em casa.",
      contact_text: null, perks: null, sections: null, instagram: "maniastore", tiktok: null,
    }],
    suppliers: [
      { id: SUPPLIER_ID, store_id: DEMO_STORE_ID, name: "Distribuidora Center", commission_rate: 30, default_term_days: 60, created_at: daysAgo(20) },
      { id: JEWELRY_SUPPLIER_ID, store_id: DEMO_STORE_ID, name: "Brilho Semijoias", commission_rate: 35, default_term_days: 45, created_at: daysAgo(8) },
    ],
    bags: [{
      id: JEWELRY_BAG_ID, store_id: DEMO_STORE_ID, supplier_id: JEWELRY_SUPPLIER_ID, name: "Sacola de Novembro", received_on: daysAgo(8).slice(0, 10),
      return_by: dateIn(37), commission_rate: 35, status: "open", closed_at: null, created_at: daysAgo(8),
    }, {
      id: BAG_ID, store_id: DEMO_STORE_ID, supplier_id: SUPPLIER_ID, name: "Sacola de Novembro", received_on: daysAgo(14).slice(0, 10),
      return_by: dateIn(46), commission_rate: 30, status: "open", closed_at: null, created_at: daysAgo(14),
    }],
    products,
    variants,
    sales: sales.map((s) => s.sale),
    sale_items: sales.flatMap((s) => s.items),
    installments: sales.flatMap((s) => s.installments),
  };
}

import type { FontId, PhotoShapeId, ThemeId } from "@/lib/domain/themes";
import type { SegmentId } from "@/lib/domain/segments";

export type SectionId = "hero" | "perks" | "new_arrivals" | "about" | "contact";
export type Section = { id: SectionId; visible: boolean };
export type Perk = { title: string; text: string };

export type Store = {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  city: string | null;
  whatsapp: string | null;
  theme: ThemeId | string;
  font: FontId | string;
  photoShape: PhotoShapeId | string;
  logoUrl: string | null;
  coverUrl: string | null;
  customColor?: string | null;
  announcement?: string | null;
  heroLabel?: string | null;
  heroTitle?: string | null;
  heroText?: string | null;
  heroButton?: string | null;
  newArrivalsTitle?: string | null;
  aboutTitle?: string | null;
  aboutText?: string | null;
  contactText?: string | null;
  perks?: Perk[] | null;
  sections?: Section[] | null;
  instagram?: string | null;
  tiktok?: string | null;
  segment?: SegmentId | string | null;
  categories?: string[] | null;
};

export type PrivateStoreSettings = {
  whatsappInstance: string | null;
  whatsappGroupId: string | null;
  whatsappGroupName: string | null;
  remindersEnabled: boolean;
  reminderDaysBefore: number;
  reminderRepeatDays: number;
  reminderMaxOverdue: number;
  reminderMessage: string | null;
  pixKey: string | null;
};

export type OwnStore = Store & PrivateStoreSettings;

export type BagStatus = "open" | "closed";

export type Bag = {
  id: string;
  storeId: string;
  supplierId: string | null;
  name: string;
  receivedOn: string;
  returnBy: string;
  commissionRate: number;
  status: BagStatus;
  closedAt: string | null;
  supplierName: string | null;
};

export type Supplier = {
  id: string;
  name: string;
  commissionRate: number;
  defaultTermDays: number;
};

export type Variant = {
  id: string;
  productId: string;
  size: string;
  barcode: string | null;
  stock: number;
  soldCount: number;
};

export type Product = {
  id: string;
  storeId: string;
  bagId: string | null;
  name: string;
  category: string;
  description: string | null;
  color: string | null;
  price: number;
  photos: string[];
  visible: boolean;
  broadcastAt: string | null;
  createdAt: string;
  variants: Variant[];
};

export type PaymentMethod = "pix" | "card" | "cash" | "tab";

export type SaleItemSummary = { productName: string; size: string; quantity: number };

export type Sale = {
  id: string;
  total: number;
  commission: number;
  paymentMethod: PaymentMethod;
  installmentCount: number;
  customerName: string | null;
  customerWhatsapp: string | null;
  autoReminders: boolean;
  paid: boolean;
  createdAt: string;
  items: SaleItemSummary[];
};

export type Installment = {
  id: string;
  saleId: string;
  number: number;
  installmentCount: number;
  amount: number;
  dueOn: string;
  paidAt: string | null;
  reminderCount: number;
  lastReminderOn: string | null;
  sale: Pick<Sale, "customerName" | "customerWhatsapp" | "autoReminders" | "createdAt" | "items"> | null;
};

export type ActionState = { error?: string; ok?: string } | undefined;

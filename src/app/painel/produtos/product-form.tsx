"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Camera, ImagePlus, Plus, ScanBarcode, X } from "lucide-react";
import { categoryLabel } from "@/lib/domain/segments";
import { ONE_SIZE, SIZE_GRIDS, hasSizes, isOneSize, sortBySize } from "@/lib/domain/sizes";
import { uploadPhoto } from "@/lib/supabase/photo-upload";
import type { Bag, Product } from "@/lib/types";
import { BarcodeReader } from "@/components/barcode-reader";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { saveProductAction } from "./actions";

type VariantRow = { key: string; id?: string; size: string; barcode: string; stock: number; soldCount: number };

export type ProductDraft = {
  name?: string;
  category?: string;
  price?: string;
  color?: string;
  description?: string;
  photos?: string[];
  withSizes?: boolean;
  sizes?: string[];
};

const NEW_CATEGORY = "__new__";
const MAX_PHOTOS = 6;
const MAX_STOCK = 999;
let rowSequence = 0;
const newRow = (size = "", barcode = ""): VariantRow => ({ key: `new-${++rowSequence}`, size, barcode, stock: 1, soldCount: 0 });

export function ProductForm({
  storeId,
  product,
  draft,
  initialBarcode,
  openBags = [],
  initialBagId,
  categories,
  segmentHasSizes,
}: {
  storeId: string;
  product?: Product;
  draft?: ProductDraft;
  initialBarcode?: string;
  openBags?: Bag[];
  initialBagId?: string;
  categories: string[];
  segmentHasSizes: boolean;
}) {
  const currentBagId = product ? product.bagId : initialBagId;
  const canChooseBag = openBags.length > 1 && (!product || openBags.some((b) => b.id === product.bagId));
  const [state, action, saving] = useActionState(saveProductAction, undefined);
  const [photos, setPhotos] = useState<string[]>(product?.photos ?? draft?.photos ?? []);
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [scanningRow, setScanningRow] = useState<string | null>(null);

  const [withSizes, setWithSizes] = useState<boolean>(product ? hasSizes(product.variants) : (draft?.withSizes ?? segmentHasSizes));
  const [variants, setVariants] = useState<VariantRow[]>(() => {
    if (product?.variants.length) {
      return sortBySize(product.variants).map((v) => ({
        key: v.id,
        id: v.id,
        size: isOneSize(v.size) ? "" : v.size,
        barcode: v.barcode ?? "",
        stock: v.stock,
        soldCount: v.soldCount,
      }));
    }
    if (draft?.sizes?.length) return draft.sizes.map((size, i) => newRow(size, i === 0 ? (initialBarcode ?? "") : ""));
    return [newRow("", initialBarcode ?? "")];
  });

  const initialCategory = product?.category ?? draft?.category ?? categories[0] ?? "Outros";
  const categoryOptions = [...new Set([...categories, categoryLabel(initialCategory)])];
  const [category, setCategory] = useState(categoryLabel(initialCategory));
  const [newCategory, setNewCategory] = useState("");
  const finalCategory = category === NEW_CATEGORY ? newCategory.trim() : category;

  async function handlePhotos(files: FileList | null) {
    if (!files?.length) return;
    setPhotoError("");
    setUploading(true);
    try {
      for (const file of Array.from(files).slice(0, MAX_PHOTOS - photos.length)) {
        const url = await uploadPhoto(file, storeId, "product");
        setPhotos((list) => [...list, url]);
      }
    } catch (e) {
      setPhotoError((e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  const updateRow = (key: string, changes: Partial<VariantRow>) => setVariants((rows) => rows.map((r) => (r.key === key ? { ...r, ...changes } : r)));

  function switchMode(sized: boolean) {
    if (sized === withSizes) return;
    if (!sized && variants.length > 1) {
      const confirmed = window.confirm("Sem tamanhos, o produto fica só com o primeiro código e estoque. Os outros tamanhos serão removidos. Continuar?");
      if (!confirmed) return;
      setVariants((rows) => [{ ...rows[0], size: "" }]);
    }
    setWithSizes(sized);
  }

  function applyGrid(sizes: string[]) {
    setVariants((rows) => {
      const list = rows.map((r) => ({ ...r }));
      const existing = new Set(list.map((r) => r.size.toUpperCase()).filter(Boolean));
      for (const size of sizes) {
        if (existing.has(size.toUpperCase())) continue;
        const empty = list.find((r) => !r.size.trim());
        if (empty) empty.size = size;
        else list.push(newRow(size));
      }
      return list;
    });
  }

  const submittedRows = withSizes ? variants : variants.slice(0, 1).map((r) => ({ ...r, size: ONE_SIZE }));
  const singleRow = variants[0];

  const barcodeField = (row: VariantRow) => (
    <div className="flex min-w-0 flex-[1_1_200px] flex-col gap-1.5">
      <Label htmlFor={`barcode-${row.key}`}>Código de barras</Label>
      <div className="flex gap-1.5">
        <Input id={`barcode-${row.key}`} value={row.barcode} onChange={(e) => updateRow(row.key, { barcode: e.target.value.trim() })} inputMode="numeric" placeholder="789…" />
        <Button
          type="button"
          size="icon"
          aria-label="Ler código com a câmera"
          aria-pressed={scanningRow === row.key}
          onClick={() => setScanningRow(scanningRow === row.key ? null : row.key)}
        >
          <ScanBarcode />
        </Button>
      </div>
    </div>
  );

  const quantityField = (row: VariantRow) => (
    <div className="flex w-24 flex-col gap-1.5">
      <Label htmlFor={`stock-${row.key}`}>Quantidade</Label>
      <Input id={`stock-${row.key}`} type="number" min={0} max={MAX_STOCK} value={row.stock} onChange={(e) => updateRow(row.key, { stock: Math.max(0, Number(e.target.value)) })} />
    </div>
  );

  const reader = (row: VariantRow) =>
    scanningRow === row.key && (
      <BarcodeReader
        className="h-52"
        onScan={(barcode) => {
          updateRow(row.key, { barcode });
          setScanningRow(null);
        }}
      />
    );

  return (
    <form action={action} className="flex flex-wrap items-start gap-6">
      {product && <input type="hidden" name="id" value={product.id} />}
      {photos.map((photo) => <input key={photo} type="hidden" name="photos" value={photo} />)}
      <input type="hidden" name="category" value={finalCategory} />
      <input type="hidden" name="variants" value={JSON.stringify(submittedRows.map(({ id, size, barcode, stock }) => ({ id, size, barcode, stock })))} />

      <div className="flex min-w-0 flex-[2_1_460px] flex-col gap-5">
        {state?.error && (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold">Dados do produto</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {canChooseBag && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="bagId">Sacola (fornecedor)</Label>
                <NativeSelect id="bagId" name="bagId" required className="w-full" defaultValue={openBags.some((b) => b.id === currentBagId) ? (currentBagId ?? "") : ""}>
                  <option value="" disabled>Escolha a sacola</option>
                  {openBags.map((bag) => (
                    <option key={bag.id} value={bag.id}>{bag.supplierName ? `${bag.name} · ${bag.supplierName}` : bag.name} · {bag.commissionRate}% de lucro</option>
                  ))}
                </NativeSelect>
              </div>
            )}
            {!canChooseBag && openBags.length === 1 && !product && <input type="hidden" name="bagId" value={openBags[0].id} />}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name">Nome do produto</Label>
              <Input id="name" name="name" required minLength={2} maxLength={80} defaultValue={product?.name ?? draft?.name} placeholder="Ex.: Camisa Brasil 2026 · Anel Solitário Prata" autoFocus={!product} />
            </div>
            <div className="flex flex-wrap gap-4">
              <div className="flex flex-[1_1_200px] flex-col gap-1.5">
                <Label htmlFor="category-select">Categoria</Label>
                <NativeSelect id="category-select" value={category} onChange={(e) => setCategory(e.target.value)} className="w-full">
                  {categoryOptions.map((c) => <option key={c} value={c}>{c}</option>)}
                  <option value={NEW_CATEGORY}>+ Nova categoria…</option>
                </NativeSelect>
                {category === NEW_CATEGORY && (
                  <Input aria-label="Nome da nova categoria" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} maxLength={40} required autoFocus placeholder="Ex.: Camisas de time" />
                )}
              </div>
              <div className="flex flex-[1_1_140px] flex-col gap-1.5">
                <Label htmlFor="price">Preço (R$)</Label>
                <Input id="price" name="price" required inputMode="decimal" defaultValue={product ? String(product.price).replace(".", ",") : (draft?.price ?? "")} placeholder="89,90" />
              </div>
              <div className="flex flex-[1_1_140px] flex-col gap-1.5">
                <Label htmlFor="color">Cor <span className="font-normal text-muted-foreground">(opcional)</span></Label>
                <Input id="color" name="color" defaultValue={product?.color ?? draft?.color ?? ""} placeholder="Preto" />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="description">Descrição <span className="font-normal text-muted-foreground">(opcional)</span></Label>
              <Textarea id="description" name="description" rows={3} defaultValue={product?.description ?? draft?.description ?? ""} placeholder="Material, medidas, como usar…" />
            </div>
            <div className="flex items-center gap-2.5">
              <Checkbox id="visible" name="visible" defaultChecked={product?.visible ?? true} />
              <Label htmlFor="visible" className="font-normal">Mostrar na vitrine</Label>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold">Estoque e etiqueta</CardTitle>
            <CardDescription>O código de barras é o que você bipa na hora de vender.</CardDescription>
            <CardAction>
              <ToggleGroup type="single" variant="outline" aria-label="O produto tem tamanhos?" value={withSizes ? "sized" : "single"} onValueChange={(v) => v && switchMode(v === "sized")}>
                <ToggleGroupItem value="single" className="h-9 px-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">Sem tamanho</ToggleGroupItem>
                <ToggleGroupItem value="sized" className="h-9 px-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">Com tamanhos</ToggleGroupItem>
              </ToggleGroup>
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {!withSizes ? (
              <>
                <div className="flex flex-wrap items-end gap-3">
                  {barcodeField(singleRow)}
                  {quantityField(singleRow)}
                </div>
                {singleRow.soldCount > 0 && <span className="text-xs text-muted-foreground">{singleRow.soldCount} já vendidos</span>}
                {reader(singleRow)}
              </>
            ) : (
              <>
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-semibold text-muted-foreground">Grades prontas</span>
                  <div className="flex flex-wrap gap-1.5">
                    {SIZE_GRIDS.map((grid) => (
                      <Button key={grid.label} type="button" variant="outline" size="sm" className="border-border normal-case" onClick={() => applyGrid(grid.sizes)}>
                        {grid.label}
                      </Button>
                    ))}
                  </div>
                </div>
                {variants.map((row) => (
                  <div key={row.key} className="flex flex-col gap-2 rounded-lg bg-muted p-3">
                    <div className="flex flex-wrap items-end gap-2">
                      <div className="flex w-24 flex-col gap-1.5">
                        <Label htmlFor={`size-${row.key}`}>Tamanho</Label>
                        <Input id={`size-${row.key}`} value={row.size} onChange={(e) => updateRow(row.key, { size: e.target.value.toUpperCase() })} required placeholder="M / 42" />
                      </div>
                      {barcodeField(row)}
                      {quantityField(row)}
                      {variants.length > 1 && (
                        <Button type="button" variant="ghost" size="icon" aria-label={`Remover tamanho ${row.size}`} onClick={() => setVariants((rows) => rows.filter((r) => r.key !== row.key))}>
                          <X />
                        </Button>
                      )}
                    </div>
                    {row.soldCount > 0 && <span className="text-xs text-muted-foreground">{row.soldCount} já vendidos neste tamanho</span>}
                    {reader(row)}
                  </div>
                ))}
                <Button type="button" variant="outline" className="border-dashed" onClick={() => setVariants((rows) => [...rows, newRow()])}>
                  <Plus /> Adicionar tamanho
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold">Fotos</CardTitle>
            <CardDescription>A primeira aparece na vitrine e no WhatsApp. Sem foto, a vitrine mostra um desenho.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {photos.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {photos.map((photo, i) => (
                  <div key={photo} className="relative aspect-square overflow-hidden rounded-md bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo} alt={`Foto ${i + 1}`} className="h-full w-full object-cover" />
                    <Button type="button" variant="secondary" size="icon-sm" aria-label={`Remover foto ${i + 1}`} onClick={() => setPhotos((list) => list.filter((p) => p !== photo))} className="absolute right-1 bottom-1 bg-card">
                      <X />
                    </Button>
                  </div>
                ))}
              </div>
            )}
            {photos.length < MAX_PHOTOS && (
              <div className="grid grid-cols-2 gap-2">
                <Button asChild>
                  <label className="cursor-pointer">
                    <Camera />
                    {uploading ? "Enviando…" : "Tirar foto"}
                    <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={uploading} onChange={(e) => handlePhotos(e.target.files)} />
                  </label>
                </Button>
                <Button asChild variant="outline">
                  <label className="cursor-pointer">
                    <ImagePlus />
                    Da galeria
                    <input type="file" accept="image/*" multiple className="sr-only" disabled={uploading} onChange={(e) => handlePhotos(e.target.files)} />
                  </label>
                </Button>
              </div>
            )}
            {photoError && <p className="text-sm font-semibold text-destructive">{photoError}</p>}
          </CardContent>
        </Card>
        <Button size="lg" name="then" value="list" disabled={saving || uploading}>
          {saving ? "Salvando…" : product ? "Salvar alterações" : "Salvar produto"}
        </Button>
        {!product && (
          <Button size="lg" variant="outline" name="then" value="another" disabled={saving || uploading}>
            Salvar e cadastrar outro
          </Button>
        )}
        <Button asChild variant="secondary">
          <Link href="/painel/sacola">Cancelar</Link>
        </Button>
      </aside>
    </form>
  );
}

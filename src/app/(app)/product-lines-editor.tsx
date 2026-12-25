"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { MoneyField } from "@/components/ui/money-field";
import { TextField } from "@/components/ui/text-field";
import type { FieldErrors } from "@/lib/action-result";
import { formatKobo, formatNairaInput, parseNairaToKobo } from "@/lib/money";
import { formatQuantity } from "@/lib/products";
import { NewProductPanel } from "./new-product-panel";
import type { ProductOption } from "./products/actions";

export type ProductLineDraft = {
  key: string;
  productId: number | null;
  quantity: string;
  unitPrice: string;
};

export const createLineDraft = (key: string = crypto.randomUUID()): ProductLineDraft => ({
  key,
  productId: null,
  quantity: "1",
  unitPrice: "",
});

export const FIRST_LINE_KEY = "line-1";

export function withoutLineErrors(errors: FieldErrors): FieldErrors {
  return Object.fromEntries(
    Object.entries(errors).filter(([field]) => field !== "items" && !field.startsWith("items.")),
  );
}

export function withCreatedOptions<Option extends { id: number; name: string }>(
  options: Option[],
  createdOptions: Option[],
) {
  const knownIds = new Set(options.map((option) => option.id));
  return [...options, ...createdOptions.filter((option) => !knownIds.has(option.id))].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
}

export function describeProduct(product: ProductOption, hasUnitPrices = false) {
  const stock =
    product.stockQuantity === 0
      ? "Out of stock"
      : `${formatQuantity(product.stockQuantity, product.packageType)} in stock`;
  if (!hasUnitPrices) return `${formatKobo(product.salesPriceKobo)} per ${product.packageType} · ${stock}`;
  if (product.purchasePriceKobo === undefined) return `Sold per ${product.packageType} · ${stock}`;
  return `Cost price ${formatKobo(product.purchasePriceKobo)} per ${product.packageType} · ${stock}`;
}

type ProductLinesEditorProps = {
  idPrefix: string;
  quantityLabel: string;
  lines: ProductLineDraft[];
  setLines: Dispatch<SetStateAction<ProductLineDraft[]>>;
  products: ProductOption[];
  packageTypes: string[];
  onProductCreated: (product: ProductOption) => void;
  serverErrors: FieldErrors;
  findQuantityProblem?: (product: ProductOption, quantity: string) => string | undefined;
  newProductNote?: string;
  hasUnitPrices?: boolean;
};

export function ProductLinesEditor({
  idPrefix,
  quantityLabel,
  lines,
  setLines,
  products,
  packageTypes,
  onProductCreated,
  serverErrors,
  findQuantityProblem,
  newProductNote,
  hasUnitPrices = false,
}: ProductLinesEditorProps) {
  const [addingProductForLine, setAddingProductForLine] = useState<string | null>(null);
  const productsById = new Map(products.map((product) => [product.id, product]));
  const selectedProductIds = new Set(lines.map((line) => line.productId));

  function updateLine(key: string, changes: Partial<ProductLineDraft>) {
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...changes } : line)));
  }

  function chooseProduct({ key, productId }: ProductLineDraft, product: ProductOption | undefined) {
    if (product && product.id === productId) return;
    updateLine(key, {
      productId: product?.id ?? null,
      unitPrice: product?.purchasePriceKobo === undefined ? "" : formatNairaInput(product.purchasePriceKobo),
    });
  }

  return (
    <section aria-labelledby={`${idPrefix}-products-heading`} className="flex flex-col gap-5">
      <h3
        id={`${idPrefix}-products-heading`}
        className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase"
      >
        Products
      </h3>
      {lines.map((line, index) => {
        const product = line.productId ? productsById.get(line.productId) : undefined;
        const quantityError =
          (product && findQuantityProblem?.(product, line.quantity)) ??
          serverErrors[`items.${index}.quantity`];

        const unitPriceKobo = parseNairaToKobo(line.unitPrice);
        const unitPriceError =
          line.unitPrice.trim() && unitPriceKobo === null
            ? "Enter an amount like 12,500.00."
            : serverErrors[`items.${index}.unitPrice`];
        const lineTotalKobo = unitPriceKobo === null ? null : unitPriceKobo * Number(line.quantity);

        return (
          <div key={line.key} className="flex flex-col gap-5">
            <div
              className={`grid items-start gap-4 ${hasUnitPrices ? "sm:grid-cols-[1fr_7rem_11rem_auto]" : "sm:grid-cols-[1fr_9rem_auto]"}`}
            >
              <Combobox
                id={`${idPrefix}-line-${line.key}-product`}
                label={`Product ${index + 1}`}
                placeholder="Search products"
                options={products
                  .filter((option) => option.id === line.productId || !selectedProductIds.has(option.id))
                  .map((option) => ({
                    value: option.id,
                    label: option.name,
                    description: describeProduct(option, hasUnitPrices),
                  }))}
                selectedValue={line.productId}
                onSelect={(productId) => chooseProduct(line, productsById.get(productId))}
                createLabel="Add new product"
                onCreate={() => setAddingProductForLine(line.key)}
                error={serverErrors[`items.${index}.productId`]}
                hint={product ? describeProduct(product, hasUnitPrices) : undefined}
              />
              <TextField
                id={`${idPrefix}-line-${line.key}-quantity`}
                label={quantityLabel}
                inputMode="numeric"
                value={line.quantity}
                onChange={(event) => updateLine(line.key, { quantity: event.target.value })}
                error={quantityError}
              />
              {hasUnitPrices && (
                <MoneyField
                  id={`${idPrefix}-line-${line.key}-unit-price`}
                  label="Unit price"
                  value={line.unitPrice}
                  onValueChange={(unitPrice) => updateLine(line.key, { unitPrice })}
                  error={unitPriceError}
                  hint={
                    lineTotalKobo !== null && Number.isSafeInteger(lineTotalKobo) && lineTotalKobo > 0
                      ? `Comes to ${formatKobo(lineTotalKobo)}`
                      : undefined
                  }
                />
              )}
              {lines.length > 1 && (
                <button
                  type="button"
                  onClick={() => setLines((current) => current.filter((item) => item.key !== line.key))}
                  aria-label={`Remove product ${index + 1}`}
                  className="mt-2 rounded-full p-3 text-brand-espresso/60 transition-colors hover:bg-brand-espresso/5 hover:text-status-error focus-visible:outline-2 focus-visible:outline-brand-orange"
                >
                  <Trash2 className="size-5" aria-hidden />
                </button>
              )}
            </div>
            {addingProductForLine === line.key && (
              <NewProductPanel
                idPrefix={`${idPrefix}-line-${line.key}-new-product`}
                packageTypes={packageTypes}
                note={newProductNote}
                onCancel={() => setAddingProductForLine(null)}
                onCreated={(created) => {
                  onProductCreated(created);
                  chooseProduct(line, created);
                  setAddingProductForLine(null);
                }}
              />
            )}
          </div>
        );
      })}
      {serverErrors.items && <p className="text-sm text-status-error">{serverErrors.items}</p>}
      <Button
        variant="ghost"
        className="self-start"
        onClick={() => setLines((current) => [...current, createLineDraft()])}
      >
        <Plus className="size-4" aria-hidden />
        Add another product
      </Button>
    </section>
  );
}

"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { TextField } from "@/components/ui/text-field";
import type { FieldErrors } from "@/lib/action-result";
import { formatKobo } from "@/lib/money";
import { formatQuantity } from "@/lib/products";
import { NewProductPanel } from "./new-product-panel";
import type { ProductOption } from "./products/actions";

export type ProductLineDraft = {
  key: string;
  productId: number | null;
  quantity: string;
};

export const createLineDraft = (key: string = crypto.randomUUID()): ProductLineDraft => ({
  key,
  productId: null,
  quantity: "1",
});

export const FIRST_LINE_KEY = "line-1";

export function withoutLineErrors(errors: FieldErrors): FieldErrors {
  return Object.fromEntries(
    Object.entries(errors).filter(([field]) => field !== "items" && !field.startsWith("items.")),
  );
}

export function withCreatedProducts(products: ProductOption[], createdProducts: ProductOption[]) {
  const knownIds = new Set(products.map((product) => product.id));
  return [...products, ...createdProducts.filter((product) => !knownIds.has(product.id))].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
}

export type LinePrice = "selling" | "cost";

export function describeProduct(product: ProductOption, linePrice: LinePrice = "selling") {
  const stock =
    product.stockQuantity === 0
      ? "Out of stock"
      : `${formatQuantity(product.stockQuantity, product.packageType)} in stock`;
  const price =
    linePrice === "cost" && product.purchasePriceKobo !== undefined
      ? `Cost price ${formatKobo(product.purchasePriceKobo)}`
      : formatKobo(product.salesPriceKobo);
  return `${price} per ${product.packageType} · ${stock}`;
}

type ProductLinesEditorProps = {
  idPrefix: string;
  quantityLabel: string;
  lines: ProductLineDraft[];
  setLines: Dispatch<SetStateAction<ProductLineDraft[]>>;
  products: ProductOption[];
  onProductCreated: (product: ProductOption) => void;
  serverErrors: FieldErrors;
  findQuantityProblem?: (product: ProductOption, quantity: string) => string | undefined;
  newProductNote?: string;
  linePrice?: LinePrice;
};

export function ProductLinesEditor({
  idPrefix,
  quantityLabel,
  lines,
  setLines,
  products,
  onProductCreated,
  serverErrors,
  findQuantityProblem,
  newProductNote,
  linePrice,
}: ProductLinesEditorProps) {
  const [addingProductForLine, setAddingProductForLine] = useState<string | null>(null);
  const productsById = new Map(products.map((product) => [product.id, product]));
  const selectedProductIds = new Set(lines.map((line) => line.productId));

  function updateLine(key: string, changes: Partial<ProductLineDraft>) {
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...changes } : line)));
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

        return (
          <div key={line.key} className="flex flex-col gap-5">
            <div className="grid items-start gap-4 sm:grid-cols-[1fr_9rem_auto]">
              <Combobox
                id={`${idPrefix}-line-${line.key}-product`}
                label={`Product ${index + 1}`}
                placeholder="Search products"
                options={products
                  .filter((option) => option.id === line.productId || !selectedProductIds.has(option.id))
                  .map((option) => ({
                    value: option.id,
                    label: option.name,
                    description: describeProduct(option, linePrice),
                  }))}
                selectedValue={line.productId}
                onSelect={(productId) => updateLine(line.key, { productId })}
                createLabel="Add new product"
                onCreate={() => setAddingProductForLine(line.key)}
                error={serverErrors[`items.${index}.productId`]}
                hint={product ? describeProduct(product, linePrice) : undefined}
              />
              <TextField
                id={`${idPrefix}-line-${line.key}-quantity`}
                label={quantityLabel}
                inputMode="numeric"
                value={line.quantity}
                onChange={(event) => updateLine(line.key, { quantity: event.target.value })}
                error={quantityError}
              />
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
                note={newProductNote}
                onCancel={() => setAddingProductForLine(null)}
                onCreated={(created) => {
                  onProductCreated(created);
                  updateLine(line.key, { productId: created.id });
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

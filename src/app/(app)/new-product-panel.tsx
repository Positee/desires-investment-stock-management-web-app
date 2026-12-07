"use client";

import { useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import type { FieldErrors } from "@/lib/action-result";
import { formatPackageType, PACKAGE_TYPES, type PackageType } from "@/lib/products";
import { createProduct, type ProductOption } from "./products/actions";

type NewProductPanelProps = {
  idPrefix: string;
  note?: string;
  onCreated: (product: ProductOption) => void;
  onCancel: () => void;
};

export function NewProductPanel({ idPrefix, note, onCreated, onCancel }: NewProductPanelProps) {
  const [name, setName] = useState("");
  const [packageType, setPackageType] = useState("");
  const [purchasePrice, setPurchasePrice] = useState("");
  const [salesPrice, setSalesPrice] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isSaving, setIsSaving] = useState(false);

  async function save() {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const result = await createProduct({
        name,
        packageType: packageType as PackageType,
        purchasePrice,
        salesPrice,
      });
      if (!result.ok) {
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      onCreated(result.data);
    } catch {
      setFieldErrors({ name: "The product wasn't saved. Check your connection and try again." });
    } finally {
      setIsSaving(false);
    }
  }

  function saveOnEnter(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Enter" || !(event.target instanceof HTMLInputElement)) return;
    event.preventDefault();
    save();
  }

  return (
    <div
      role="group"
      aria-label="New product"
      onKeyDown={saveOnEnter}
      className="flex flex-col gap-5 rounded-3xl border border-dashed border-brand-orange/60 bg-surface-cream p-5 [--field-surface:var(--color-surface-cream)]"
    >
      <div>
        <p className="font-medium">New product</p>
        {note && <p className="text-sm text-brand-brown">{note}</p>}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          id={`${idPrefix}-name`}
          label="Product name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={fieldErrors.name}
          autoFocus
        />
        <SelectField
          id={`${idPrefix}-package`}
          label="Sold per"
          value={packageType}
          onChange={(event) => setPackageType(event.target.value)}
          error={fieldErrors.packageType}
        >
          <option value="" disabled>
            Choose a package
          </option>
          {PACKAGE_TYPES.map((type) => (
            <option key={type} value={type}>
              {formatPackageType(type)}
            </option>
          ))}
        </SelectField>
        <TextField
          id={`${idPrefix}-purchase-price`}
          label="Purchase price"
          inputMode="decimal"
          startAdornment="₦"
          placeholder="0.00"
          value={purchasePrice}
          onChange={(event) => setPurchasePrice(event.target.value)}
          error={fieldErrors.purchasePrice}
        />
        <TextField
          id={`${idPrefix}-sales-price`}
          label="Selling price"
          inputMode="decimal"
          startAdornment="₦"
          placeholder="0.00"
          value={salesPrice}
          onChange={(event) => setSalesPrice(event.target.value)}
          error={fieldErrors.salesPrice}
        />
      </div>
      <div className="flex justify-end gap-3">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={save} disabled={isSaving}>
          {isSaving ? "Saving…" : "Save product"}
        </Button>
      </div>
    </div>
  );
}

"use client";

import { useState, type ChangeEvent } from "react";
import { SelectField } from "@/components/ui/select-field";
import { saveDefaultSupplier } from "./actions";

type DefaultSupplierFormProps = {
  suppliers: { id: number; name: string }[];
  defaultSupplierId: number | null;
};

export function DefaultSupplierForm({ suppliers, defaultSupplierId }: DefaultSupplierFormProps) {
  const [supplierId, setSupplierId] = useState(defaultSupplierId);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function chooseSupplier(event: ChangeEvent<HTMLSelectElement>) {
    const previous = supplierId;
    const next = event.target.value ? Number(event.target.value) : null;
    setSupplierId(next);
    setIsSaving(true);
    setMessage(null);
    try {
      const result = await saveDefaultSupplier(next);
      if (!result.ok) setSupplierId(previous);
      setMessage(result.ok ? { text: "Default supplier saved.", isError: false } : { text: result.error, isError: true });
    } catch {
      setSupplierId(previous);
      setMessage({ text: "The default supplier wasn't saved. Check your connection and try again.", isError: true });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section
      aria-labelledby="default-supplier-heading"
      className="flex flex-col gap-6 rounded-3xl border border-brand-espresso/10 bg-surface-white p-6 [--field-surface:var(--color-surface-white)] sm:p-8"
    >
      <div>
        <h2
          id="default-supplier-heading"
          className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase"
        >
          Default supplier
        </h2>
        <p className="mt-2 text-sm text-brand-brown">
          Filled in for you on new purchases, and used for the supplier price list. Edit the supplier to add their logo.
        </p>
      </div>
      <SelectField
        id="default-supplier"
        label="Supplier"
        value={supplierId ?? ""}
        onChange={chooseSupplier}
        disabled={isSaving}
      >
        <option value="">None</option>
        {suppliers.map((supplier) => (
          <option key={supplier.id} value={supplier.id}>
            {supplier.name}
          </option>
        ))}
      </SelectField>
      {message && (
        <p
          role={message.isError ? "alert" : "status"}
          className={`rounded-2xl px-5 py-3 text-sm ${message.isError ? "bg-status-error/10 text-status-error" : "bg-status-success/10 text-status-success"}`}
        >
          {message.text}
        </p>
      )}
    </section>
  );
}

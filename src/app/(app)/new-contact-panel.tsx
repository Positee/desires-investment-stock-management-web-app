"use client";

import { useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { PhoneField } from "@/components/ui/checked-text-field";
import { TextField } from "@/components/ui/text-field";
import type { ActionResult, FieldErrors } from "@/lib/action-result";
import type { ContactInput, ContactOption } from "@/lib/contacts";

type NewContactPanelProps = {
  kind: "customer" | "supplier";
  save: (input: ContactInput) => Promise<ActionResult<ContactOption>>;
  onCreated: (contact: ContactOption) => void;
  onCancel: () => void;
};

export function NewContactPanel({ kind, save, onCreated, onCancel }: NewContactPanelProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const title = kind === "customer" ? "Customer" : "Supplier";

  async function handleSave() {
    if (isSaving) return;
    setIsSaving(true);
    setFieldErrors({});
    try {
      const result = await save({ name, phone, address });
      if (!result.ok) {
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      onCreated(result.data);
    } catch {
      setFieldErrors({ name: `The ${kind} wasn't saved. Check your connection and try again.` });
    } finally {
      setIsSaving(false);
    }
  }

  function saveOnEnter(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Enter" || !(event.target instanceof HTMLInputElement)) return;
    event.preventDefault();
    handleSave();
  }

  return (
    <div
      role="group"
      aria-label={`New ${kind}`}
      onKeyDown={saveOnEnter}
      className="flex flex-col gap-5 rounded-3xl border border-dashed border-brand-orange/60 bg-surface-cream p-5 [--field-surface:var(--color-surface-cream)]"
    >
      <p className="font-medium">New {kind}</p>
      <TextField
        id={`new-${kind}-name`}
        label={`${title} name`}
        value={name}
        onChange={(event) => setName(event.target.value)}
        error={fieldErrors.name}
        autoFocus
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <PhoneField
          id={`new-${kind}-phone`}
          label="Phone (optional)"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          error={fieldErrors.phone}
        />
        <TextField
          id={`new-${kind}-address`}
          label="Address (optional)"
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          error={fieldErrors.address}
        />
      </div>
      <div className="flex justify-end gap-3">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? "Saving…" : `Save ${kind}`}
        </Button>
      </div>
    </div>
  );
}

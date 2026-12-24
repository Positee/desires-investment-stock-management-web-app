"use client";

import { useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { EmailField, PhoneField } from "@/components/ui/checked-text-field";
import { TextField } from "@/components/ui/text-field";
import type { FieldErrors } from "@/lib/action-result";
import { DEFAULT_CUSTOMER_TYPE } from "@/lib/customers";
import { AdditionalPhonesField, type PhoneDraft } from "./additional-phones-field";
import { createCustomer, type CustomerOption } from "./actions";
import { CustomerTypePicker } from "./customer-type-picker";

type NewCustomerPanelProps = {
  onCreated: (customer: CustomerOption) => void;
  onCancel: () => void;
};

export function NewCustomerPanel({ onCreated, onCancel }: NewCustomerPanelProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [additionalPhones, setAdditionalPhones] = useState<PhoneDraft[]>([]);
  const [email, setEmail] = useState("");
  const [customerType, setCustomerType] = useState(DEFAULT_CUSTOMER_TYPE);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isSaving, setIsSaving] = useState(false);

  async function handleSave() {
    if (isSaving) return;
    setIsSaving(true);
    setFieldErrors({});
    try {
      const result = await createCustomer({
        name,
        phone,
        additionalPhones: additionalPhones.map((draft) => draft.phone),
        email,
        customerType,
      });
      if (!result.ok) {
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      onCreated(result.data);
    } catch {
      setFieldErrors({ name: "The customer wasn't saved. Check your connection and try again." });
    } finally {
      setIsSaving(false);
    }
  }

  function saveOnEnter(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Enter" || !(event.target instanceof HTMLInputElement) || event.target.type === "radio") {
      return;
    }
    event.preventDefault();
    handleSave();
  }

  return (
    <div
      role="group"
      aria-label="New customer"
      onKeyDown={saveOnEnter}
      className="flex flex-col gap-5 rounded-3xl border border-dashed border-brand-orange/60 bg-surface-cream p-5 [--field-surface:var(--color-surface-cream)]"
    >
      <div>
        <p className="font-medium">New customer</p>
        <p className="text-sm text-brand-brown">Add the address, notes and more from their profile later.</p>
      </div>
      <TextField
        id="new-customer-name"
        label="Customer name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        error={fieldErrors.name}
        autoFocus
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-4">
          <PhoneField
            id="new-customer-phone"
            label="Phone number"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            error={fieldErrors.phone}
          />
          <AdditionalPhonesField
            idPrefix="new-customer-phone"
            phones={additionalPhones}
            onChange={setAdditionalPhones}
            fieldErrors={fieldErrors}
          />
        </div>
        <EmailField
          id="new-customer-email"
          label="Email (optional)"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={fieldErrors.email}
        />
      </div>
      <CustomerTypePicker
        name="new-customer-type"
        value={customerType}
        onChange={setCustomerType}
        error={fieldErrors.customerType}
      />
      <div className="flex justify-end gap-3">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? "Saving…" : "Save customer"}
        </Button>
      </div>
    </div>
  );
}

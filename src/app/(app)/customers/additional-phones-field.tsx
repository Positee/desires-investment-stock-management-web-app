import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PhoneField } from "@/components/ui/checked-text-field";
import type { FieldErrors } from "@/lib/action-result";
import { CUSTOMER_MAX_ADDITIONAL_PHONES } from "@/lib/customers";

export type PhoneDraft = { key: string; phone: string };

type AdditionalPhonesFieldProps = {
  idPrefix: string;
  phones: PhoneDraft[];
  onChange: (phones: PhoneDraft[]) => void;
  fieldErrors: FieldErrors;
};

export function AdditionalPhonesField({ idPrefix, phones, onChange, fieldErrors }: AdditionalPhonesFieldProps) {
  return (
    <div className="flex flex-col gap-4">
      {phones.map((draft, index) => (
        <div key={draft.key} className="flex items-start gap-2 sm:max-w-sm">
          <PhoneField
            id={`${idPrefix}-${draft.key}`}
            label={`Phone number ${index + 2}`}
            className="flex-1"
            value={draft.phone}
            onChange={(event) =>
              onChange(phones.map((item) => (item.key === draft.key ? { ...item, phone: event.target.value } : item)))
            }
            error={fieldErrors[`additionalPhones.${index}`]}
          />
          <button
            type="button"
            onClick={() => onChange(phones.filter((item) => item.key !== draft.key))}
            aria-label={`Remove phone number ${index + 2}`}
            className="mt-1 rounded-full p-3 text-brand-espresso/60 transition-colors hover:bg-brand-espresso/5 hover:text-status-error focus-visible:outline-2 focus-visible:outline-brand-orange"
          >
            <Trash2 className="size-5" aria-hidden />
          </button>
        </div>
      ))}
      {phones.length < CUSTOMER_MAX_ADDITIONAL_PHONES && (
        <Button
          variant="ghost"
          className="self-start"
          onClick={() => onChange([...phones, { key: crypto.randomUUID(), phone: "" }])}
        >
          <Plus className="size-4" aria-hidden />
          Add another phone number
        </Button>
      )}
    </div>
  );
}

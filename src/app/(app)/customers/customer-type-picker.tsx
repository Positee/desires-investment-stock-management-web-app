import { fieldErrorClasses } from "@/components/ui/field-styles";
import { CUSTOMER_TYPE_LABELS, CUSTOMER_TYPES, type CustomerType } from "@/lib/customers";

type CustomerTypePickerProps = {
  name: string;
  value: CustomerType;
  onChange: (customerType: CustomerType) => void;
  error?: string;
};

export function CustomerTypePicker({ name, value, onChange, error }: CustomerTypePickerProps) {
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-2 px-1 text-xs font-medium text-brand-brown">Customer type</legend>
      <div className="flex flex-wrap gap-2">
        {CUSTOMER_TYPES.map((type) => (
          <label
            key={type}
            className="inline-flex h-11 cursor-pointer items-center rounded-full border border-brand-espresso/20 px-5 text-sm font-medium text-brand-espresso transition-colors hover:border-brand-espresso/40 has-checked:border-brand-orange has-checked:bg-brand-orange has-checked:text-brand-black has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-orange has-disabled:cursor-not-allowed has-disabled:opacity-60"
          >
            <input
              type="radio"
              name={name}
              value={type}
              checked={value === type}
              onChange={() => onChange(type)}
              className="sr-only"
            />
            {CUSTOMER_TYPE_LABELS[type]}
          </label>
        ))}
      </div>
      {error && <p className={fieldErrorClasses}>{error}</p>}
    </fieldset>
  );
}

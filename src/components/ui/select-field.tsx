import type { ComponentProps } from "react";
import { ChevronDown } from "lucide-react";
import { fieldControlClasses, fieldErrorClasses, fieldHintClasses, fieldLabelClasses } from "./field-styles";

type SelectFieldProps = ComponentProps<"select"> & {
  id: string;
  label: string;
  error?: string;
  hint?: string;
};

export function SelectField({ id, label, error, hint, className, children, ...selectProps }: SelectFieldProps) {
  const messageId = `${id}-message`;

  return (
    <div className={className}>
      <div className="relative">
        <label htmlFor={id} className={fieldLabelClasses}>
          {label}
        </label>
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? messageId : undefined}
          className={`${fieldControlClasses({ hasError: Boolean(error) })} appearance-none pr-12`}
          {...selectProps}
        >
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-5 size-5 -translate-y-1/2 text-brand-orange"
          aria-hidden
        />
      </div>
      {error ? (
        <p id={messageId} className={fieldErrorClasses}>
          {error}
        </p>
      ) : (
        hint && (
          <p id={messageId} className={fieldHintClasses}>
            {hint}
          </p>
        )
      )}
    </div>
  );
}

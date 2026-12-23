import type { ComponentProps } from "react";
import { fieldControlClasses, fieldErrorClasses, fieldHintClasses, fieldLabelClasses } from "./field-styles";

type TextAreaFieldProps = ComponentProps<"textarea"> & {
  id: string;
  label: string;
  error?: string;
  hint?: string;
};

export function TextAreaField({ id, label, error, hint, className, ...textAreaProps }: TextAreaFieldProps) {
  const messageId = `${id}-message`;

  return (
    <div className={className}>
      <div className="relative">
        <label htmlFor={id} className={fieldLabelClasses}>
          {label}
        </label>
        <textarea
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? messageId : undefined}
          className={`${fieldControlClasses({ hasError: Boolean(error) })} h-auto min-h-32 resize-y rounded-3xl! py-4`}
          {...textAreaProps}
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

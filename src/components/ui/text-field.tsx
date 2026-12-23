import type { ComponentProps, ReactNode } from "react";
import { CircleAlert, Lock } from "lucide-react";
import {
  fieldControlClasses,
  fieldErrorClasses,
  fieldHintClasses,
  fieldLabelClasses,
} from "./field-styles";

type TextFieldProps = ComponentProps<"input"> & {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  startAdornment?: ReactNode;
  endAdornment?: ReactNode;
};

export function TextField({
  id,
  label,
  error,
  hint,
  startAdornment,
  endAdornment,
  disabled,
  className,
  ...inputProps
}: TextFieldProps) {
  const messageId = `${id}-message`;
  const trailing = error ? (
    <CircleAlert className="size-5 text-status-error" aria-hidden />
  ) : disabled ? (
    <Lock className="size-5 text-brand-espresso/40" aria-hidden />
  ) : (
    endAdornment
  );

  return (
    <div className={`min-w-0 ${className ?? ""}`}>
      <div className="relative">
        <label htmlFor={id} className={fieldLabelClasses}>
          {label}
        </label>
        {startAdornment && (
          <span className="pointer-events-none absolute inset-y-0 left-5 flex items-center text-brand-espresso/60">
            {startAdornment}
          </span>
        )}
        <input
          id={id}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? messageId : undefined}
          className={`${fieldControlClasses({ hasError: Boolean(error) })} ${startAdornment ? "pl-10" : ""} ${trailing ? "pr-12" : ""}`}
          {...inputProps}
        />
        {trailing && (
          <span className="absolute inset-y-0 right-3 flex items-center">{trailing}</span>
        )}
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

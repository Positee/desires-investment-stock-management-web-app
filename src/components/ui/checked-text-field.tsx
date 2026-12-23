"use client";

import { useState, type ChangeEvent, type ComponentProps, type FocusEvent } from "react";
import { findEmailProblem } from "@/lib/email";
import { parsePhone } from "@/lib/phone";
import { TextField } from "./text-field";

type TextFieldProps = ComponentProps<typeof TextField>;

type CheckedTextFieldProps = TextFieldProps & {
  findProblem: (value: string) => string | undefined;
  findProblemWhileTyping?: (value: string) => string | undefined;
};

export function CheckedTextField({
  findProblem,
  findProblemWhileTyping,
  error,
  onChange,
  onBlur,
  ...fieldProps
}: CheckedTextFieldProps) {
  const [problem, setProblem] = useState<string>();
  const [lastError, setLastError] = useState(error);
  const [isErrorDismissed, setIsErrorDismissed] = useState(false);

  if (error !== lastError) {
    setLastError(error);
    setIsErrorDismissed(false);
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setProblem(findProblemWhileTyping?.(event.target.value));
    setIsErrorDismissed(true);
    onChange?.(event);
  }

  function handleBlur(event: FocusEvent<HTMLInputElement>) {
    const { value } = event.target;
    setProblem(value.trim() ? findProblem(value) : undefined);
    onBlur?.(event);
  }

  return (
    <TextField
      {...fieldProps}
      onChange={handleChange}
      onBlur={handleBlur}
      error={problem ?? (isErrorDismissed ? undefined : error)}
    />
  );
}

function findPhoneProblem(value: string) {
  const parsed = parsePhone(value);
  return parsed.ok ? undefined : parsed.error;
}

function findTooLongPhone(value: string) {
  const parsed = parsePhone(value);
  return !parsed.ok && parsed.isTooLong ? parsed.error : undefined;
}

export function PhoneField(props: TextFieldProps) {
  return (
    <CheckedTextField
      type="tel"
      autoComplete="off"
      placeholder="0803 123 4567"
      {...props}
      findProblem={findPhoneProblem}
      findProblemWhileTyping={findTooLongPhone}
    />
  );
}

export function EmailField(props: TextFieldProps) {
  return <CheckedTextField type="email" autoComplete="off" {...props} findProblem={findEmailProblem} />;
}

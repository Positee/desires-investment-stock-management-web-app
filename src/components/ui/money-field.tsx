"use client";

import { useState, type ChangeEvent, type ComponentProps } from "react";
import { formatMoneyInput } from "@/lib/money";
import { TextField } from "./text-field";

type MoneyFieldProps = Omit<ComponentProps<typeof TextField>, "value" | "defaultValue" | "onChange"> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
};

const withoutCommas = (text: string) => text.replaceAll(",", "");

function caretAfter(formatted: string, typedCharacters: number) {
  let caret = 0;
  for (let seen = 0; seen < typedCharacters && caret < formatted.length; caret += 1) {
    if (formatted[caret] !== ",") seen += 1;
  }
  return caret;
}

export function MoneyField({ value, defaultValue = "", onValueChange, ...fieldProps }: MoneyFieldProps) {
  const [ownValue, setOwnValue] = useState(defaultValue);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const typed = withoutCommas(input.value);
    const typedBeforeCaret = withoutCommas(input.value.slice(0, input.selectionStart ?? input.value.length)).length;
    const caret = caretAfter(formatMoneyInput(typed), typedBeforeCaret);

    setOwnValue(typed);
    onValueChange?.(typed);
    requestAnimationFrame(() => {
      if (document.activeElement === input) input.setSelectionRange(caret, caret);
    });
  }

  return (
    <TextField
      inputMode="decimal"
      startAdornment="₦"
      placeholder="0.00"
      autoComplete="off"
      {...fieldProps}
      value={formatMoneyInput(value ?? ownValue)}
      onChange={handleChange}
    />
  );
}

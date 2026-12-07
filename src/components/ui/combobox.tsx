"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { ChevronDown, CircleAlert, Plus, Search } from "lucide-react";
import {
  fieldControlClasses,
  fieldErrorClasses,
  fieldHintClasses,
  fieldLabelClasses,
} from "./field-styles";

export type ComboboxOption = {
  value: number;
  label: string;
  description?: string;
};

type ComboboxProps = {
  id: string;
  label: string;
  placeholder: string;
  options: ComboboxOption[];
  selectedValue: number | null;
  onSelect: (value: number) => void;
  createLabel: string;
  onCreate: () => void;
  error?: string;
  hint?: string;
};

const MAX_VISIBLE_OPTIONS = 50;

export function Combobox({
  id,
  label,
  placeholder,
  options,
  selectedValue,
  onSelect,
  createLabel,
  onCreate,
  error,
  hint,
}: ComboboxProps) {
  const listboxId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const selectedOption = options.find((option) => option.value === selectedValue);
  const normalizedQuery = query.trim().toLowerCase();
  const matchingOptions = options
    .filter((option) => option.label.toLowerCase().includes(normalizedQuery))
    .slice(0, MAX_VISIBLE_OPTIONS);
  const createIndex = matchingOptions.length;
  const messageId = `${id}-message`;

  function open() {
    setQuery("");
    setActiveIndex(0);
    setIsOpen(true);
  }

  function choose(index: number) {
    setIsOpen(false);
    if (index === createIndex) {
      onCreate();
      return;
    }
    onSelect(matchingOptions[index].value);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!isOpen && (event.key === "ArrowDown" || event.key === "Enter")) {
      event.preventDefault();
      open();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, createIndex));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter" && isOpen) {
      event.preventDefault();
      choose(activeIndex);
    } else if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      setIsOpen(false);
    }
  }

  const optionClasses = (index: number) =>
    `flex cursor-pointer items-center gap-3 rounded-xl px-4 py-2.5 ${index === activeIndex ? "bg-surface-cream" : ""}`;

  return (
    <div>
      <div className="relative">
        <label htmlFor={id} className={fieldLabelClasses}>
          {label}
        </label>
        <Search
          className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-brand-espresso/40"
          aria-hidden
        />
        <input
          id={id}
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={isOpen ? `${listboxId}-${activeIndex}` : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? messageId : undefined}
          autoComplete="off"
          placeholder={placeholder}
          value={isOpen ? query : (selectedOption?.label ?? "")}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
            setIsOpen(true);
          }}
          onFocus={open}
          onClick={() => !isOpen && open()}
          onBlur={() => setIsOpen(false)}
          onKeyDown={handleKeyDown}
          className={`${fieldControlClasses({ hasError: Boolean(error) })} pr-12 pl-12`}
        />
        <span className="pointer-events-none absolute inset-y-0 right-5 flex items-center">
          {error ? (
            <CircleAlert className="size-5 text-status-error" aria-hidden />
          ) : (
            <ChevronDown className="size-5 text-brand-orange" aria-hidden />
          )}
        </span>

        {isOpen && (
          <ul
            id={listboxId}
            role="listbox"
            aria-label={label}
            className="absolute inset-x-0 top-full z-20 mt-2 max-h-72 overflow-y-auto rounded-2xl border border-brand-espresso/10 bg-surface-white p-1.5 shadow-lg"
          >
            {matchingOptions.map((option, index) => (
              <li
                key={option.value}
                id={`${listboxId}-${index}`}
                role="option"
                aria-selected={option.value === selectedValue}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => choose(index)}
                className={optionClasses(index)}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-brand-espresso">{option.label}</span>
                  {option.description && (
                    <span className="block truncate text-sm text-brand-brown">{option.description}</span>
                  )}
                </span>
              </li>
            ))}
            {matchingOptions.length === 0 && (
              <li role="presentation" className="px-4 py-2.5 text-sm text-brand-brown">
                No matches for “{query.trim()}”.
              </li>
            )}
            <li
              id={`${listboxId}-${createIndex}`}
              role="option"
              aria-selected={false}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActiveIndex(createIndex)}
              onClick={() => choose(createIndex)}
              className={`${optionClasses(createIndex)} mt-1 border-t border-brand-espresso/10 font-medium text-brand-brown`}
            >
              <Plus className="size-4" aria-hidden />
              {createLabel}
            </li>
          </ul>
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

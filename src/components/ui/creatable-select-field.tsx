"use client";

import { useState, type ReactNode } from "react";
import { Button } from "./button";
import { SelectField } from "./select-field";
import { TextField } from "./text-field";

type CreatableSelectFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  itemName: string;
  newItemHint?: string;
  onCreate: (name: string) => Promise<string | undefined>;
  isRequired?: boolean;
  error?: string;
  hint?: string;
  disabled?: boolean;
};

const CREATE_VALUE = "CREATE";

export function CreatableSelectField({
  id,
  label,
  value,
  onChange,
  children,
  itemName,
  newItemHint,
  onCreate,
  isRequired = false,
  error,
  hint,
  disabled,
}: CreatableSelectFieldProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [valueBeforeAdding, setValueBeforeAdding] = useState(value);
  const [newName, setNewName] = useState("");
  const [nameError, setNameError] = useState<string | undefined>();
  const [isSaving, setIsSaving] = useState(false);

  function startAdding() {
    setValueBeforeAdding(value);
    if (isRequired) onChange("");
    setIsAdding(true);
  }

  function cancelAdding() {
    if (isRequired) onChange(valueBeforeAdding);
    close();
  }

  function close() {
    setIsAdding(false);
    setNewName("");
    setNameError(undefined);
  }

  async function save() {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const problem = await onCreate(newName);
      if (problem) setNameError(problem);
      else close();
    } catch {
      setNameError(`The ${itemName} wasn't saved. Check your connection and try again.`);
    } finally {
      setIsSaving(false);
    }
  }

  if (isAdding) {
    return (
      <div className="flex flex-col gap-3">
        <TextField
          id={`${id}-new`}
          label={`New ${itemName}`}
          value={newName}
          onChange={(event) => setNewName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            event.stopPropagation();
            save();
          }}
          error={nameError ?? error}
          hint={newItemHint}
          autoFocus
        />
        <div className="flex gap-2">
          <Button variant="ghost" className="h-10 px-4 text-sm" onClick={cancelAdding} disabled={isSaving}>
            Cancel
          </Button>
          <Button className="h-10 px-4 text-sm" onClick={save} disabled={isSaving}>
            {isSaving ? "Saving…" : `Add ${itemName}`}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <SelectField
      id={id}
      label={label}
      value={value}
      onChange={(event) => {
        if (event.target.value === CREATE_VALUE) startAdding();
        else onChange(event.target.value);
      }}
      error={error}
      hint={hint}
      disabled={disabled}
    >
      {children}
      <option value={CREATE_VALUE}>+ Add new {itemName}</option>
    </SelectField>
  );
}

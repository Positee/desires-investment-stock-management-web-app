"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { MoneyField } from "@/components/ui/money-field";
import { SelectField } from "@/components/ui/select-field";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import { useSavedForm, type SavedFormControls } from "@/components/use-saved-form";
import type { FieldErrors } from "@/lib/action-result";
import {
  EXPENSE_DESCRIPTION_MAX_LENGTH,
  EXPENSE_RECIPIENT_MAX_LENGTH,
  EXPENSE_TYPE_LABELS,
  EXPENSE_TYPES,
  expenseTotalKobo,
  parseExpenseQuantity,
} from "@/lib/expenses";
import { parseNairaToKobo } from "@/lib/money";
import { createExpense, type ExpenseInput } from "./actions";

type ExpenseFormProps = {
  today: string;
  recipients: string[];
};

function totalText(quantity: string, rate: string) {
  const quantityValue = parseExpenseQuantity(quantity);
  const rateKobo = parseNairaToKobo(rate);
  if (quantityValue === null || rateKobo === null) return "";
  return (expenseTotalKobo(quantityValue, rateKobo) / 100).toFixed(2);
}

export function ExpenseForm(props: ExpenseFormProps) {
  const { formKey, controls } = useSavedForm({ resetOnOpen: false });
  return <ExpenseFormFields key={formKey} {...props} {...controls} />;
}

function ExpenseFormFields({
  today,
  recipients,
  isSaving,
  setIsSaving,
  openAfterSave,
}: ExpenseFormProps & SavedFormControls) {
  const [quantity, setQuantity] = useState("1");
  const [rate, setRate] = useState("");
  const [total, setTotal] = useState("");
  const [totalEdited, setTotalEdited] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  function changeQuantity(next: string) {
    setQuantity(next);
    if (!totalEdited) setTotal(totalText(next, rate));
  }

  function changeRate(next: string) {
    setRate(next);
    if (!totalEdited) setTotal(totalText(quantity, next));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    const raw = Object.fromEntries(new FormData(event.currentTarget));
    const input = {
      expenseDate: String(raw.expenseDate ?? ""),
      recipient: String(raw.recipient ?? ""),
      expenseType: String(raw.expenseType ?? ""),
      description: String(raw.description ?? ""),
      quantity,
      rate,
      total,
    } as ExpenseInput;

    setIsSaving(true);
    setFormError(null);
    setFieldErrors({});
    try {
      const result = await createExpense(input);
      if (!result.ok) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        setIsSaving(false);
        return;
      }
      openAfterSave("/expenses");
    } catch {
      setFormError("We couldn't confirm the expense was saved. Check Expenses before trying again.");
      setIsSaving(false);
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit} noValidate className="flex max-w-4xl flex-col gap-6">
      <fieldset
        disabled={isSaving}
        className="grid gap-6 rounded-3xl border border-brand-espresso/10 bg-surface-white p-6 [--field-surface:var(--color-surface-white)] sm:grid-cols-2 sm:p-8"
      >
        <TextField
          id="expense-date"
          name="expenseDate"
          label="Date"
          type="date"
          max={today}
          defaultValue={today}
          error={fieldErrors.expenseDate}
        />
        <SelectField
          id="expense-type"
          name="expenseType"
          label="Expense type"
          defaultValue=""
          error={fieldErrors.expenseType}
        >
          <option value="" disabled>
            Choose a type
          </option>
          {EXPENSE_TYPES.map((type) => (
            <option key={type} value={type}>
              {EXPENSE_TYPE_LABELS[type]}
            </option>
          ))}
        </SelectField>
        <div className="sm:col-span-2">
          <TextField
            id="expense-recipient"
            name="recipient"
            label="Name of recipient / staff / supplier"
            autoComplete="off"
            list="expense-recipients"
            maxLength={EXPENSE_RECIPIENT_MAX_LENGTH}
            error={fieldErrors.recipient}
            hint="Pick a staff member or supplier from the list, or type any name."
          />
          <datalist id="expense-recipients">
            {recipients.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </div>
        <TextAreaField
          id="expense-description"
          name="description"
          label="Description detail (optional)"
          maxLength={EXPENSE_DESCRIPTION_MAX_LENGTH}
          error={fieldErrors.description}
          className="sm:col-span-2"
        />
        <TextField
          id="expense-quantity"
          name="quantity"
          label="Quantity"
          inputMode="decimal"
          value={quantity}
          onChange={(event) => changeQuantity(event.target.value)}
          error={fieldErrors.quantity}
        />
        <MoneyField
          id="expense-rate"
          name="rate"
          label="Rate"
          value={rate}
          onValueChange={changeRate}
          error={fieldErrors.rate}
        />
        <MoneyField
          id="expense-total"
          name="total"
          label="Total amount"
          value={total}
          onValueChange={(next) => {
            setTotal(next);
            setTotalEdited(next !== "");
          }}
          error={fieldErrors.total}
          hint="Worked out from quantity × rate. Type over it if the amount paid was different."
          className="sm:col-span-2"
        />
      </fieldset>
      {formError && (
        <p role="alert" className="rounded-2xl bg-status-error/10 px-5 py-3 text-sm text-status-error">
          {formError}
        </p>
      )}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <ButtonLink href="/expenses" variant="secondary">
          Cancel
        </ButtonLink>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : <Save className="size-5" aria-hidden />}
          {isSaving ? "Saving…" : "Save expense"}
        </Button>
      </div>
    </form>
  );
}

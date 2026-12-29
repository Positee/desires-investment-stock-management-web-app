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
import { businessToday } from "@/lib/dates";
import {
  calculateExpenseTotal,
  EXPENSE_DESCRIPTION_MAX_LENGTH,
  EXPENSE_RECIPIENT_MAX_LENGTH,
  EXPENSE_TYPE_LABELS,
  parseExpenseQuantity,
  type ExpenseType,
} from "@/lib/expenses";
import { formatKobo, parseNairaToKobo } from "@/lib/money";
import { createExpense } from "./actions";

type ExpenseFormProps = {
  expenseTypes: readonly ExpenseType[];
  recipients: string[];
};

export function ExpenseForm(props: ExpenseFormProps) {
  const { formKey, controls } = useSavedForm({ resetOnOpen: true });
  return <ExpenseFormFields key={formKey} {...props} {...controls} />;
}

function ExpenseFormFields({
  expenseTypes,
  recipients,
  isSaving,
  setIsSaving,
  openAfterSave,
}: ExpenseFormProps & SavedFormControls) {
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [expenseDate, setExpenseDate] = useState(businessToday);
  const [expenseType, setExpenseType] = useState("");
  const [recipient, setRecipient] = useState("");
  const [description, setDescription] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [rate, setRate] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isAwaitingRetry, setIsAwaitingRetry] = useState(false);

  const totalKobo = calculateExpenseTotal(parseExpenseQuantity(quantity) ?? 0, parseNairaToKobo(rate) ?? 0);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    setFormError(null);
    setFieldErrors({});

    try {
      const result = await createExpense({
        idempotencyKey,
        expenseDate,
        expenseType,
        recipient,
        description,
        quantity,
        rate,
      });
      setIsAwaitingRetry(false);
      if (!result.ok) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        setIsSaving(false);
        return;
      }
      openAfterSave("/expenses");
    } catch {
      setIsAwaitingRetry(true);
      setFormError("We couldn't reach the server, so the expense wasn't confirmed. Check your connection and press Save expense again. It won't be recorded twice, and the form is locked so the retry matches. If you leave instead, check Expenses before entering it again.");
      setIsSaving(false);
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit} noValidate className="flex flex-col gap-8">
      <fieldset
        disabled={isSaving || isAwaitingRetry}
        aria-label="Expense details"
        className="grid gap-6 rounded-3xl border border-brand-espresso/10 bg-surface-white p-6 [--field-surface:var(--color-surface-white)] sm:grid-cols-2 sm:p-8"
      >
        <TextField
          id="expense-date"
          label="Date"
          type="date"
          max={businessToday()}
          value={expenseDate}
          onChange={(event) => setExpenseDate(event.target.value)}
          error={fieldErrors.expenseDate}
        />
        <SelectField
          id="expense-type"
          label="Expense type"
          value={expenseType}
          onChange={(event) => setExpenseType(event.target.value)}
          error={fieldErrors.expenseType}
          hint={expenseType === "loan" ? "This doesn't change the loan on their staff record. Update it there too." : undefined}
        >
          <option value="" disabled>
            Choose a type
          </option>
          {expenseTypes.map((type) => (
            <option key={type} value={type}>
              {EXPENSE_TYPE_LABELS[type]}
            </option>
          ))}
        </SelectField>
        <TextField
          id="expense-recipient"
          label="Name of recipient, staff or supplier"
          autoComplete="off"
          list="expense-recipient-names"
          maxLength={EXPENSE_RECIPIENT_MAX_LENGTH}
          value={recipient}
          onChange={(event) => setRecipient(event.target.value)}
          error={fieldErrors.recipient}
          hint="Pick a name from the list or type any name."
          className="sm:col-span-2"
        />
        <datalist id="expense-recipient-names">
          {recipients.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        <TextAreaField
          id="expense-description"
          label="Description (optional)"
          maxLength={EXPENSE_DESCRIPTION_MAX_LENGTH}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          error={fieldErrors.description}
          className="sm:col-span-2"
        />
        <TextField
          id="expense-quantity"
          label="Quantity"
          inputMode="decimal"
          autoComplete="off"
          value={quantity}
          onChange={(event) => setQuantity(event.target.value)}
          error={fieldErrors.quantity}
        />
        <MoneyField
          id="expense-rate"
          label="Rate (price for one)"
          value={rate}
          onValueChange={setRate}
          error={fieldErrors.rate}
        />
        <div className="flex justify-between rounded-3xl bg-surface-cream p-5 font-medium sm:col-span-2">
          <span id="expense-total-label">Total amount</span>
          <output htmlFor="expense-quantity expense-rate" aria-labelledby="expense-total-label" className="tabular-nums">
            {formatKobo(totalKobo)}
          </output>
        </div>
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

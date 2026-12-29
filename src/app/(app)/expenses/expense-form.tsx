"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle, Plus, Save, Trash2 } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { MoneyField } from "@/components/ui/money-field";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { useSavedForm, type SavedFormControls } from "@/components/use-saved-form";
import type { FieldErrors } from "@/lib/action-result";
import { businessToday } from "@/lib/dates";
import {
  calculateExpenseTotal,
  EXPENSE_DESCRIPTION_MAX_LENGTH,
  EXPENSE_RECIPIENT_MAX_LENGTH,
  EXPENSE_TYPE_LABELS,
  MAX_EXPENSE_LINES,
  NOT_STAFF,
  parseExpenseQuantity,
  type ExpenseType,
} from "@/lib/expenses";
import { formatKobo, parseNairaToKobo } from "@/lib/money";
import { formatStaffCode } from "@/lib/staff";
import { createExpenses, type ExpensesInput } from "./actions";

type ExpenseFormProps = {
  expenseTypes: readonly ExpenseType[];
  recipients: string[];
  staff: { id: number; name: string }[];
};

type ExpenseLineDraft = Required<ExpensesInput["lines"][number]>;

const createLine = (expenseType = ""): ExpenseLineDraft => ({
  idempotencyKey: crypto.randomUUID(),
  expenseType,
  description: "",
  quantity: "1",
  rate: "",
  borrower: "",
});

const lineTotalKobo = ({ quantity, rate }: ExpenseLineDraft) =>
  calculateExpenseTotal(parseExpenseQuantity(quantity) ?? 0, parseNairaToKobo(rate) ?? 0);

export function ExpenseForm(props: ExpenseFormProps) {
  const { formKey, controls } = useSavedForm({ resetOnOpen: true });
  return <ExpenseFormFields key={formKey} {...props} {...controls} />;
}

function ExpenseFormFields({
  expenseTypes,
  recipients,
  staff,
  isSaving,
  setIsSaving,
  openAfterSave,
}: ExpenseFormProps & SavedFormControls) {
  const [expenseDate, setExpenseDate] = useState(businessToday);
  const [recipient, setRecipient] = useState("");
  const [lines, setLines] = useState(() => [createLine()]);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isAwaitingRetry, setIsAwaitingRetry] = useState(false);

  function changeLine(key: string, changes: Partial<ExpenseLineDraft>) {
    setLines((current) => current.map((line) => (line.idempotencyKey === key ? { ...line, ...changes } : line)));
  }

  function removeLine(key: string) {
    setLines((current) => current.filter((line) => line.idempotencyKey !== key));
    setFieldErrors({});
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    setFormError(null);
    setFieldErrors({});

    try {
      const result = await createExpenses({ expenseDate, recipient, lines });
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
      setFormError("We couldn't reach the server, so the expenses weren't confirmed. Check your connection and press Save again. Nothing will be recorded twice, and the form is locked so the retry matches. If you leave instead, check Expenses before entering them again.");
      setIsSaving(false);
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit} noValidate className="flex flex-col gap-8">
      <fieldset
        disabled={isSaving || isAwaitingRetry}
        aria-label="Expense details"
        className="flex min-w-0 flex-col gap-6 rounded-3xl border border-brand-espresso/10 bg-surface-white p-6 [--field-surface:var(--color-surface-white)] sm:p-8"
      >
        <div className="grid gap-6 sm:grid-cols-[12rem_1fr]">
          <TextField
            id="expense-date"
            label="Date"
            type="date"
            max={businessToday()}
            value={expenseDate}
            onChange={(event) => setExpenseDate(event.target.value)}
            error={fieldErrors.expenseDate}
          />
          <TextField
            id="expense-recipient"
            label="Name of recipient, staff or supplier (optional)"
            autoComplete="off"
            list="expense-recipient-names"
            maxLength={EXPENSE_RECIPIENT_MAX_LENGTH}
            value={recipient}
            onChange={(event) => setRecipient(event.target.value)}
            error={fieldErrors.recipient}
            hint="Used for the items below. Pick a name from the list or type any name."
          />
          <datalist id="expense-recipient-names">
            {recipients.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </div>

        <ul className="flex flex-col gap-6">
          {lines.map((line, index) => {
            const idPrefix = `expense-${index + 1}`;
            const errorFor = (field: keyof ExpenseLineDraft) => fieldErrors[`lines.${index}.${field}`];
            const totalKobo = lineTotalKobo(line);
            return (
              <li
                key={line.idempotencyKey}
                aria-label={`Item ${index + 1}`}
                className="grid items-start gap-4 border-t border-brand-espresso/10 pt-6 sm:grid-cols-2 lg:grid-cols-[11rem_1fr_7rem_11rem_auto]"
              >
                <SelectField
                  id={`${idPrefix}-type`}
                  label="Type"
                  value={line.expenseType}
                  onChange={(event) => changeLine(line.idempotencyKey, { expenseType: event.target.value })}
                  error={errorFor("expenseType")}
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
                <div className="flex min-w-0 flex-col gap-4">
                  <TextField
                    id={`${idPrefix}-description`}
                    label="Item or description"
                    autoComplete="off"
                    maxLength={EXPENSE_DESCRIPTION_MAX_LENGTH}
                    value={line.description}
                    onChange={(event) => changeLine(line.idempotencyKey, { description: event.target.value })}
                    error={errorFor("description")}
                  />
                  {line.expenseType === "loan" && (
                    <SelectField
                      id={`${idPrefix}-borrower`}
                      label="Who took the loan"
                      value={line.borrower}
                      onChange={(event) => changeLine(line.idempotencyKey, { borrower: event.target.value })}
                      error={errorFor("borrower")}
                      hint={
                        line.borrower && line.borrower !== NOT_STAFF
                          ? "Saved under their name and added to the loan on their staff record."
                          : undefined
                      }
                    >
                      <option value="" disabled>
                        Choose a person
                      </option>
                      {staff.map((person) => (
                        <option key={person.id} value={person.id}>
                          {person.name} ({formatStaffCode(person.id)})
                        </option>
                      ))}
                      <option value={NOT_STAFF}>Someone who isn&apos;t staff</option>
                    </SelectField>
                  )}
                </div>
                <TextField
                  id={`${idPrefix}-quantity`}
                  label="Quantity"
                  inputMode="decimal"
                  autoComplete="off"
                  value={line.quantity}
                  onChange={(event) => changeLine(line.idempotencyKey, { quantity: event.target.value })}
                  error={errorFor("quantity")}
                />
                <MoneyField
                  id={`${idPrefix}-rate`}
                  label="Rate (price for one)"
                  value={line.rate}
                  onValueChange={(rate) => changeLine(line.idempotencyKey, { rate })}
                  error={errorFor("rate")}
                  hint={totalKobo > 0 ? `Comes to ${formatKobo(totalKobo)}` : undefined}
                />
                {lines.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeLine(line.idempotencyKey)}
                    aria-label={`Remove item ${index + 1}`}
                    className="mt-1 justify-self-start rounded-full p-3 text-brand-espresso/60 transition-colors hover:bg-brand-espresso/5 hover:text-status-error focus-visible:outline-2 focus-visible:outline-brand-orange"
                  >
                    <Trash2 className="size-5" aria-hidden />
                  </button>
                )}
              </li>
            );
          })}
        </ul>

        {lines.length < MAX_EXPENSE_LINES && (
          <Button
            variant="ghost"
            className="self-start"
            onClick={() => setLines((current) => [...current, createLine(current.at(-1)?.expenseType)])}
          >
            <Plus className="size-4" aria-hidden />
            Add another item
          </Button>
        )}

        <div className="flex justify-between rounded-3xl bg-surface-cream p-5 font-medium">
          <span id="expense-total-label">Total amount</span>
          <output aria-labelledby="expense-total-label" className="tabular-nums">
            {formatKobo(lines.reduce((total, line) => total + lineTotalKobo(line), 0))}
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
          {isSaving ? "Saving…" : lines.length === 1 ? "Save expense" : `Save ${lines.length} expenses`}
        </Button>
      </div>
    </form>
  );
}

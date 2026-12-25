"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmailField, PhoneField } from "@/components/ui/checked-text-field";
import { TextAreaField } from "@/components/ui/text-area-field";
import { MoneyField } from "@/components/ui/money-field";
import { TextField } from "@/components/ui/text-field";
import { useSavedForm, type SavedFormControls } from "@/components/use-saved-form";
import type { FieldErrors } from "@/lib/action-result";
import { CUSTOMER_NOTES_MAX_LENGTH, type CustomerType } from "@/lib/customers";
import { AdditionalPhonesField, type PhoneDraft } from "./additional-phones-field";
import { createCustomer, updateCustomer } from "./actions";
import { CustomerTypePicker } from "./customer-type-picker";

export type CustomerFormValues = {
  name: string;
  phone: string;
  additionalPhones: PhoneDraft[];
  email: string;
  customerType: CustomerType;
  address: string;
  notes: string;
  creditLimit: string;
};

type CustomerFormProps = {
  initialValues: CustomerFormValues;
  cancelHref: string;
  canSetCreditLimit: boolean;
  customerId?: number;
};

export function CustomerForm(props: CustomerFormProps) {
  const { formKey, controls } = useSavedForm({ resetOnOpen: props.customerId !== undefined });
  return <CustomerFormFields key={formKey} {...props} {...controls} />;
}

function CustomerFormFields({
  initialValues,
  cancelHref,
  canSetCreditLimit,
  customerId,
  isSaving,
  setIsSaving,
  openAfterSave,
}: CustomerFormProps & SavedFormControls) {
  const [values, setValues] = useState(initialValues);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  function setValue<Field extends keyof CustomerFormValues>(field: Field, value: CustomerFormValues[Field]) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    setFormError(null);
    setFieldErrors({});

    const input = {
      ...values,
      additionalPhones: values.additionalPhones.map((draft) => draft.phone),
      creditLimit: canSetCreditLimit ? values.creditLimit : undefined,
    };

    try {
      const result = customerId ? await updateCustomer(customerId, input) : await createCustomer(input);
      if (!result.ok) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        setIsSaving(false);
        return;
      }
      openAfterSave(`/customers/${result.data.id}`);
    } catch {
      setFormError("The customer wasn't saved. Check your connection and try again.");
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-8">
      <fieldset
        disabled={isSaving}
        className="m-0 flex min-w-0 flex-col gap-6 rounded-3xl border border-brand-espresso/10 bg-surface-white p-6 [--field-surface:var(--color-surface-white)] sm:p-8"
      >
        <TextField
          id="customer-name"
          label="Name"
          value={values.name}
          onChange={(event) => setValue("name", event.target.value)}
          error={fieldErrors.name}
          autoFocus={!customerId}
        />
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="flex flex-col gap-4">
            <PhoneField
              id="customer-phone"
              label="Phone number"
              value={values.phone}
              onChange={(event) => setValue("phone", event.target.value)}
              error={fieldErrors.phone}
            />
            <AdditionalPhonesField
              idPrefix="customer-phone"
              phones={values.additionalPhones}
              onChange={(additionalPhones) => setValue("additionalPhones", additionalPhones)}
              fieldErrors={fieldErrors}
            />
          </div>
          <EmailField
            id="customer-email"
            label="Email (optional)"
            value={values.email}
            onChange={(event) => setValue("email", event.target.value)}
            error={fieldErrors.email}
          />
        </div>
        <CustomerTypePicker
          name="customer-type"
          value={values.customerType}
          onChange={(customerType) => setValue("customerType", customerType)}
          error={fieldErrors.customerType}
        />
        <TextField
          id="customer-address"
          label="Address (optional)"
          value={values.address}
          onChange={(event) => setValue("address", event.target.value)}
          error={fieldErrors.address}
        />
        {canSetCreditLimit && (
          <MoneyField
            id="customer-credit-limit"
            label="Credit limit (optional)"
            placeholder="No limit"
            value={values.creditLimit}
            onValueChange={(value) => setValue("creditLimit", value)}
            error={fieldErrors.creditLimit}
            hint="The most this customer may owe. Sales over it show a warning. Leave empty for no limit."
          />
        )}
        <TextAreaField
          id="customer-notes"
          label="Notes (optional)"
          maxLength={CUSTOMER_NOTES_MAX_LENGTH}
          value={values.notes}
          onChange={(event) => setValue("notes", event.target.value)}
          error={fieldErrors.notes}
          hint="For example: prefers delivery on Mondays, or pays at month end."
        />
      </fieldset>

      {formError && (
        <p role="alert" className="rounded-2xl bg-status-error/10 px-5 py-3 text-sm text-status-error">
          {formError}
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <ButtonLink href={cancelHref} variant="secondary">
          Cancel
        </ButtonLink>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? (
            <LoaderCircle className="size-5 animate-spin" aria-hidden />
          ) : (
            <Save className="size-5" aria-hidden />
          )}
          {isSaving ? "Saving…" : customerId ? "Save changes" : "Save customer"}
        </Button>
      </div>
    </form>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Save } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import type { FieldErrors } from "@/lib/action-result";
import { businessToday } from "@/lib/dates";
import { STAFF_ADDRESS_MAX_LENGTH, STAFF_NAME_MAX_LENGTH, STAFF_QUALIFICATION_MAX_LENGTH } from "@/lib/staff";
import { saveStaffRecord } from "./actions";
import type { StaffInput } from "./staff-input";

export type StaffFormValues = Record<keyof StaffInput, string>;

type StaffFormProps = {
  initialValues: StaffFormValues;
  staffId?: number;
};

export function StaffForm({ initialValues, staffId }: StaffFormProps) {
  const router = useRouter();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    const input = Object.fromEntries(new FormData(event.currentTarget)) as StaffFormValues;
    setIsSaving(true);
    setFormError(null);
    setFieldErrors({});

    try {
      const result = await saveStaffRecord(staffId ?? null, input);
      if (!result.ok) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        setIsSaving(false);
        return;
      }
      router.push("/staff");
    } catch {
      setFormError("We couldn't confirm the staff record was saved. Check the staff list before trying again.");
      setIsSaving(false);
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit} noValidate className="flex flex-col gap-8">
      <fieldset
        disabled={isSaving}
        aria-label="Staff details"
        className="grid gap-6 rounded-3xl border border-brand-espresso/10 bg-surface-white p-6 [--field-surface:var(--color-surface-white)] sm:grid-cols-2 sm:p-8"
      >
        <TextField
          id="staff-name"
          name="name"
          label="Name"
          defaultValue={initialValues.name}
          error={fieldErrors.name}
          maxLength={STAFF_NAME_MAX_LENGTH}
        />
        <TextField
          id="staff-salary"
          name="salary"
          label="Salary"
          defaultValue={initialValues.salary}
          error={fieldErrors.salary}
          inputMode="decimal"
          startAdornment="₦"
          placeholder="0.00"
        />
        <TextField
          id="staff-phone"
          name="phone"
          label="Phone number"
          defaultValue={initialValues.phone}
          error={fieldErrors.phone}
          type="tel"
          autoComplete="off"
        />
        <TextField
          id="staff-secondphone"
          name="secondPhone"
          label="Second phone (optional)"
          defaultValue={initialValues.secondPhone}
          error={fieldErrors.secondPhone}
          type="tel"
          autoComplete="off"
        />
        <TextField
          id="staff-qualification"
          name="qualification"
          label="Qualification (optional)"
          defaultValue={initialValues.qualification}
          error={fieldErrors.qualification}
          maxLength={STAFF_QUALIFICATION_MAX_LENGTH}
        />
        <TextField
          id="staff-dateofbirth"
          name="dateOfBirth"
          label="Date of birth (optional)"
          defaultValue={initialValues.dateOfBirth}
          error={fieldErrors.dateOfBirth}
          type="date"
          max={businessToday()}
        />
        <TextAreaField
          id="staff-address"
          name="address"
          label="Address"
          defaultValue={initialValues.address}
          error={fieldErrors.address}
          maxLength={STAFF_ADDRESS_MAX_LENGTH}
          className="sm:col-span-2"
        />
        <TextField
          id="staff-guarantorname"
          name="guarantorName"
          label="Guarantor (optional)"
          defaultValue={initialValues.guarantorName}
          error={fieldErrors.guarantorName}
          maxLength={STAFF_NAME_MAX_LENGTH}
        />
        <TextField
          id="staff-guarantorphone"
          name="guarantorPhone"
          label="Guarantor phone (optional)"
          defaultValue={initialValues.guarantorPhone}
          error={fieldErrors.guarantorPhone}
          type="tel"
          autoComplete="off"
        />
        <TextAreaField
          id="staff-guarantoraddress"
          name="guarantorAddress"
          label="Guarantor address (optional)"
          defaultValue={initialValues.guarantorAddress}
          error={fieldErrors.guarantorAddress}
          maxLength={STAFF_ADDRESS_MAX_LENGTH}
          className="sm:col-span-2"
        />
      </fieldset>

      {formError && (
        <p role="alert" className="rounded-2xl bg-status-error/10 px-5 py-3 text-sm text-status-error">
          {formError}
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <ButtonLink href="/staff" variant="secondary">
          Cancel
        </ButtonLink>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : <Save className="size-5" aria-hidden />}
          {isSaving ? "Saving…" : staffId ? "Save changes" : "Save staff record"}
        </Button>
      </div>
    </form>
  );
}

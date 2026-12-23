"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select-field";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import type { FieldErrors } from "@/lib/action-result";
import { formatStaffCode, STAFF_ADDRESS_MAX_LENGTH, STAFF_NAME_MAX_LENGTH } from "@/lib/staff";
import { createStaffAccount } from "./actions";

const NEW_STAFF = "new";

type NewAccountFormProps = {
  staffWithoutAccounts: { id: number; name: string }[];
};

export function NewAccountForm({ staffWithoutAccounts }: NewAccountFormProps) {
  const [selectedStaff, setSelectedStaff] = useState(NEW_STAFF);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [createdUsername, setCreatedUsername] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    const form = event.currentTarget;
    const formData = new FormData(form);
    const password = String(formData.get("password"));
    const confirmedPassword = String(formData.get("confirmedPassword"));
    setFormError(null);
    setFieldErrors({});
    setCreatedUsername(null);
    if (password !== confirmedPassword) {
      setFieldErrors({
        confirmedPassword: confirmedPassword ? "The passwords don't match. Type them again." : "Type the password again.",
      });
      return;
    }
    setIsSaving(true);

    try {
      const credentials = {
        username: String(formData.get("username")),
        email: String(formData.get("email")),
        password,
      };
      const result = await createStaffAccount(
        selectedStaff === NEW_STAFF
          ? {
              ...credentials,
              staff: "new",
              name: String(formData.get("name")),
              phone: String(formData.get("phone")),
              address: String(formData.get("address")),
              salary: String(formData.get("salary")),
            }
          : { ...credentials, staff: "existing", staffId: Number(selectedStaff) },
      );
      if (!result.ok) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      form.reset();
      setSelectedStaff(NEW_STAFF);
      setCreatedUsername(result.data.username);
    } catch {
      setFormError("We couldn't confirm the account was created. Refresh the page to check before trying again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit} noValidate className="flex max-w-3xl flex-col gap-6">
      <fieldset
        disabled={isSaving}
        aria-labelledby="new-account-heading"
        className="grid gap-6 rounded-3xl border border-brand-espresso/10 bg-surface-white p-6 [--field-surface:var(--color-surface-white)] sm:grid-cols-2 sm:p-8"
      >
        <div className="sm:col-span-2">
          <h2 id="new-account-heading" className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase">
            Add staff account
          </h2>
          <p className="mt-2 text-sm text-brand-brown">
            They sign in with the username and password you set here. Every account belongs to a staff record.
          </p>
        </div>
        <SelectField
          id="account-staff"
          name="staff"
          label="Staff member"
          value={selectedStaff}
          onChange={(event) => setSelectedStaff(event.target.value)}
          error={fieldErrors.staffId}
          hint={
            selectedStaff === NEW_STAFF
              ? "Their staff record is created with the account. You can add guarantor details later."
              : "Their name and phone number come from their staff record."
          }
          className="sm:col-span-2"
        >
          <option value={NEW_STAFF}>New staff member</option>
          {staffWithoutAccounts.map((person) => (
            <option key={person.id} value={person.id}>
              {person.name} ({formatStaffCode(person.id)})
            </option>
          ))}
        </SelectField>
        {selectedStaff === NEW_STAFF && (
          <>
            <TextField
              id="account-name"
              name="name"
              label="Name"
              autoComplete="off"
              maxLength={STAFF_NAME_MAX_LENGTH}
              error={fieldErrors.name}
            />
            <TextField
              id="account-phone"
              name="phone"
              label="Phone number"
              type="tel"
              autoComplete="off"
              error={fieldErrors.phone}
              hint="For example 0803 123 4567."
            />
            <TextAreaField
              id="account-address"
              name="address"
              label="Address"
              maxLength={STAFF_ADDRESS_MAX_LENGTH}
              error={fieldErrors.address}
              className="sm:col-span-2"
            />
            <TextField
              id="account-salary"
              name="salary"
              label="Salary"
              inputMode="decimal"
              startAdornment="₦"
              placeholder="0.00"
              autoComplete="off"
              error={fieldErrors.salary}
              className="sm:col-span-2"
            />
          </>
        )}
        <TextField
          id="account-username"
          name="username"
          label="Username"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          error={fieldErrors.username}
          hint="3 to 30 letters, numbers, dots, underscores or hyphens."
        />
        <TextField id="account-email" name="email" label="Email" type="email" autoComplete="off" error={fieldErrors.email} />
        <TextField
          id="account-password"
          name="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          error={fieldErrors.password}
          hint="At least 8 characters."
        />
        <TextField
          id="account-confirmed-password"
          name="confirmedPassword"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          error={fieldErrors.confirmedPassword}
          hint="Type the same password again."
        />
        <Button type="submit" disabled={isSaving} className="justify-self-start sm:col-span-2">
          {isSaving ? (
            <LoaderCircle className="size-5 animate-spin" aria-hidden />
          ) : (
            <UserPlus className="size-5" aria-hidden />
          )}
          {isSaving ? "Creating…" : "Create account"}
        </Button>
      </fieldset>

      {formError && (
        <p role="alert" className="rounded-2xl bg-status-error/10 px-5 py-3 text-sm text-status-error">
          {formError}
        </p>
      )}
      {createdUsername && (
        <p role="status" className="rounded-2xl bg-status-success/10 px-5 py-3 text-sm text-status-success">
          {createdUsername} can now sign in. Give them their password privately.
        </p>
      )}
    </form>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import type { FieldErrors } from "@/lib/action-result";
import { createStaffAccount } from "./actions";

export function NewAccountForm() {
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
      const result = await createStaffAccount({
        name: String(formData.get("name")),
        username: String(formData.get("username")),
        phone: String(formData.get("phone")),
        email: String(formData.get("email")),
        password,
      });
      if (!result.ok) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      form.reset();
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
          <p className="mt-2 text-sm text-brand-brown">They sign in with the username and password you set here.</p>
        </div>
        <TextField id="account-name" name="name" label="Name" autoComplete="off" error={fieldErrors.name} />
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
        <TextField
          id="account-phone"
          name="phone"
          label="Phone number"
          type="tel"
          autoComplete="off"
          error={fieldErrors.phone}
          hint="For example 0803 123 4567."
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

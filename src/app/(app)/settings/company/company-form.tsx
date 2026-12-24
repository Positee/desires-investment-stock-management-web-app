"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CheckedTextField, EmailField } from "@/components/ui/checked-text-field";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import type { FieldErrors } from "@/lib/action-result";
import type { CompanyDetails } from "@/lib/company";
import { findPhoneListProblem } from "@/lib/phone";
import { saveCompanySettings, type CompanyInput } from "./actions";

export function CompanyForm({ details }: { details: CompanyDetails }) {
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    const input = Object.fromEntries(new FormData(event.currentTarget)) as CompanyInput;
    setIsSaving(true);
    setIsSaved(false);
    setFormError(null);
    setFieldErrors({});

    try {
      const result = await saveCompanySettings(input);
      if (!result.ok) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      setIsSaved(true);
    } catch {
      setFormError("The company details weren't saved. Check your connection and try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit} noValidate className="flex flex-col gap-8">
      <fieldset
        disabled={isSaving}
        aria-label="Receipt details"
        className="grid gap-6 rounded-3xl border border-brand-espresso/10 bg-surface-white p-6 [--field-surface:var(--color-surface-white)] sm:grid-cols-2 sm:p-8"
      >
        <TextField
          id="company-companyname"
          name="companyName"
          label="Company name"
          defaultValue={details.companyName ?? ""}
          error={fieldErrors.companyName}
        />
        <TextField
          id="company-tagline"
          name="tagline"
          label="Tagline or division (optional)"
          defaultValue={details.tagline ?? ""}
          error={fieldErrors.tagline}
        />
        <TextAreaField
          id="company-address"
          name="address"
          label="Address (optional)"
          defaultValue={details.address ?? ""}
          error={fieldErrors.address}
          className="sm:col-span-2"
        />
        <CheckedTextField
          id="company-phone"
          findProblem={findPhoneListProblem}
          hint="Separate numbers with commas."
          name="phone"
          label="Phone numbers (optional)"
          defaultValue={details.phone ?? ""}
          error={fieldErrors.phone}
        />
        <EmailField
          id="company-email"
          name="email"
          label="Email (optional)"
          defaultValue={details.email ?? ""}
          error={fieldErrors.email}
        />
        <TextField
          id="company-website"
          name="website"
          label="Website (optional)"
          defaultValue={details.website ?? ""}
          error={fieldErrors.website}
          className="sm:col-span-2"
        />
        <TextField
          id="company-registrationnumber"
          name="registrationNumber"
          label="RC number (optional)"
          defaultValue={details.registrationNumber ?? ""}
          error={fieldErrors.registrationNumber}
        />
        <TextField
          id="company-vatnumber"
          name="vatNumber"
          label="VAT number (optional)"
          defaultValue={details.vatNumber ?? ""}
          error={fieldErrors.vatNumber}
        />
      </fieldset>

      {formError && (
        <p role="alert" className="rounded-2xl bg-status-error/10 px-5 py-3 text-sm text-status-error">
          {formError}
        </p>
      )}
      {isSaved && (
        <p role="status" className="rounded-2xl bg-status-success/10 px-5 py-3 text-sm text-status-success">
          Saved. New printouts will use these details.
        </p>
      )}

      <Button type="submit" disabled={isSaving} className="self-start sm:self-end">
        {isSaving ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : <Save className="size-5" aria-hidden />}
        {isSaving ? "Saving…" : "Save receipt details"}
      </Button>
    </form>
  );
}

"use client";

import { useActionState } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import { saveStaffAction, type StaffFormState } from "./actions";

export type StaffFormValues = {
  name: string;
  phone1: string;
  phone2: string;
  address: string;
  qualification: string;
  dateOfBirth: string;
  guarantorName: string;
  guarantorPhone: string;
  salary: string;
};

const emptyValues: StaffFormValues = {
  name: "", phone1: "", phone2: "", address: "", qualification: "", dateOfBirth: "",
  guarantorName: "", guarantorPhone: "", salary: "",
};

export function StaffForm({ staffId = null, initialValues = emptyValues }: { staffId?: number | null; initialValues?: StaffFormValues }) {
  const save = saveStaffAction.bind(null, staffId);
  const [state, formAction, isPending] = useActionState<StaffFormState, FormData>(save, {});
  const errors = state.fieldErrors ?? {};
  return <form action={formAction} className="flex max-w-4xl flex-col gap-6">
    <fieldset disabled={isPending} className="grid gap-6 rounded-3xl border border-brand-espresso/10 bg-surface-white p-6 [--field-surface:var(--color-surface-white)] sm:grid-cols-2 sm:p-8">
      <TextField id="staff-name" name="name" label="Name" required autoFocus defaultValue={initialValues.name} error={errors.name} />
      <TextField id="staff-phone1" name="phone1" label="Phone 1" type="tel" required defaultValue={initialValues.phone1} error={errors.phone1} />
      <TextField id="staff-phone2" name="phone2" label="Phone 2 (optional)" type="tel" defaultValue={initialValues.phone2} error={errors.phone2} />
      <TextField id="staff-qualification" name="qualification" label="Qualification (optional)" defaultValue={initialValues.qualification} error={errors.qualification} />
      <TextField id="staff-dob" name="dateOfBirth" label="Date of birth (optional)" type="date" defaultValue={initialValues.dateOfBirth} error={errors.dateOfBirth} />
      <TextField id="staff-salary" name="salary" label="Salary" inputMode="decimal" startAdornment="₦" placeholder="150,000.00" required defaultValue={initialValues.salary} error={errors.salary} />
      <TextField id="staff-guarantor" name="guarantorName" label="Guarantor (optional)" defaultValue={initialValues.guarantorName} error={errors.guarantorName} />
      <TextField id="staff-guarantor-phone" name="guarantorPhone" label="Guarantor phone (optional)" type="tel" defaultValue={initialValues.guarantorPhone} error={errors.guarantorPhone} />
      <TextAreaField id="staff-address" name="address" label="Address" required maxLength={500} defaultValue={initialValues.address} error={errors.address} className="sm:col-span-2" />
    </fieldset>
    {state.error && <p role="alert" className="rounded-2xl bg-status-error/10 px-5 py-3 text-sm text-status-error">{state.error}</p>}
    <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
      <ButtonLink href="/staff" variant="secondary">Cancel</ButtonLink>
      <Button type="submit" disabled={isPending}>
        {isPending ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : <Save className="size-5" aria-hidden />}
        {isPending ? "Saving…" : staffId === null ? "Save staff record" : "Save changes"}
      </Button>
    </div>
  </form>;
}

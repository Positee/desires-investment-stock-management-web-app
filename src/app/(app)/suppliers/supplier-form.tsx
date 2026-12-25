"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle, Plus, Save, Trash2 } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmailField, PhoneField } from "@/components/ui/checked-text-field";
import { Combobox } from "@/components/ui/combobox";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import { useSavedForm, type SavedFormControls } from "@/components/use-saved-form";
import type { FieldErrors } from "@/lib/action-result";
import { SUPPLIER_DESCRIPTION_MAX_LENGTH, SUPPLIER_NOTES_MAX_LENGTH } from "@/lib/suppliers";
import { NewProductPanel } from "../new-product-panel";
import { withCreatedOptions } from "../product-lines-editor";
import { PictureField, type PictureChoice } from "../products/picture-field";
import { createSupplierProfile, updateSupplier } from "./actions";

export type SupplierContactDraft = {
  key: string;
  name: string;
  phone: string;
  email: string;
};

export type SupplierFormValues = {
  name: string;
  description: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  contacts: SupplierContactDraft[];
  productIds: number[];
};

type ProductChoice = { id: number; name: string };

type SupplierFormProps = {
  initialValues: SupplierFormValues;
  products: ProductChoice[];
  packageTypes: string[];
  cancelHref: string;
  currentLogoUrl?: string | null;
  supplierId?: number;
};

const sectionHeadingClasses = "font-heading text-xs tracking-[0.15em] text-brand-brown uppercase";
const panelClasses =
  "m-0 flex min-w-0 flex-col gap-6 rounded-3xl border border-brand-espresso/10 bg-surface-white p-6 [--field-surface:var(--color-surface-white)] sm:p-8";
const removeButtonClasses =
  "rounded-full p-3 text-brand-espresso/60 transition-colors hover:bg-brand-espresso/5 hover:text-status-error focus-visible:outline-2 focus-visible:outline-brand-orange";

const emptyContactDraft = (): SupplierContactDraft => ({
  key: crypto.randomUUID(),
  name: "",
  phone: "",
  email: "",
});

export function SupplierForm(props: SupplierFormProps) {
  const { formKey, controls } = useSavedForm({ resetOnOpen: props.supplierId !== undefined });
  return <SupplierFormFields key={formKey} {...props} {...controls} />;
}

function SupplierFormFields({
  initialValues,
  products,
  packageTypes,
  cancelHref,
  currentLogoUrl = null,
  supplierId,
  isSaving,
  setIsSaving,
  openAfterSave,
}: SupplierFormProps & SavedFormControls) {
  const [values, setValues] = useState(initialValues);
  const [logo, setLogo] = useState<PictureChoice>("keep");
  const [createdProducts, setCreatedProducts] = useState<ProductChoice[]>([]);
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const productChoices = withCreatedOptions(products, createdProducts);
  const productNames = new Map(productChoices.map((product) => [product.id, product.name]));
  const selectedProductIds = new Set(values.productIds);

  function setValue<Field extends keyof SupplierFormValues>(field: Field, value: SupplierFormValues[Field]) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function updateContact(key: string, changes: Partial<SupplierContactDraft>) {
    setValues((current) => ({
      ...current,
      contacts: current.contacts.map((contact) => (contact.key === key ? { ...contact, ...changes } : contact)),
    }));
  }

  function addProduct(productId: number) {
    setValues((current) =>
      current.productIds.includes(productId) ? current : { ...current, productIds: [...current.productIds, productId] },
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    setFormError(null);
    setFieldErrors({});

    const input = {
      ...values,
      contacts: values.contacts.map(({ name, phone, email }) => ({ name, phone, email })),
      logo: typeof logo === "object" ? logo.blob : logo,
    };

    try {
      const result = supplierId ? await updateSupplier(supplierId, input) : await createSupplierProfile(input);
      if (!result.ok) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        setIsSaving(false);
        return;
      }
      openAfterSave(`/suppliers/${result.data.id}`);
    } catch {
      setFormError("The supplier wasn't saved. Check your connection and try again.");
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-8">
      <fieldset disabled={isSaving} aria-label="Supplier details" className={panelClasses}>
        <TextField
          id="supplier-name"
          label="Name"
          value={values.name}
          onChange={(event) => setValue("name", event.target.value)}
          error={fieldErrors.name}
          autoFocus={!supplierId}
        />
        <TextAreaField
          id="supplier-description"
          label="What they do (optional)"
          maxLength={SUPPLIER_DESCRIPTION_MAX_LENGTH}
          value={values.description}
          onChange={(event) => setValue("description", event.target.value)}
          error={fieldErrors.description}
          hint="For example: wholesale rice and beans distributor, delivers from Mile 12."
        />
        <div className="grid gap-6 sm:grid-cols-2">
          <PhoneField
            id="supplier-phone"
            label="Phone number (optional)"
            value={values.phone}
            onChange={(event) => setValue("phone", event.target.value)}
            error={fieldErrors.phone}
          />
          <EmailField
            id="supplier-email"
            label="Email (optional)"
            value={values.email}
            onChange={(event) => setValue("email", event.target.value)}
            error={fieldErrors.email}
          />
        </div>
        <TextField
          id="supplier-address"
          label="Address (optional)"
          value={values.address}
          onChange={(event) => setValue("address", event.target.value)}
          error={fieldErrors.address}
        />
        <div className="max-w-60">
          <PictureField
            id="supplier-logo"
            label="Logo (optional)"
            alt="Supplier logo"
            hint="Printed at the top of this supplier's price list."
            isWholePictureShown
            currentPictureUrl={currentLogoUrl}
            value={logo}
            onChange={setLogo}
            error={fieldErrors.logo}
          />
        </div>
      </fieldset>

      <fieldset disabled={isSaving} aria-labelledby="supplier-contacts-heading" className={panelClasses}>
        <h2 id="supplier-contacts-heading" className={sectionHeadingClasses}>
          Contact people
        </h2>
        {values.contacts.length === 0 && (
          <p className="text-sm text-brand-brown">No contact people yet. Add the people you deal with.</p>
        )}
        {values.contacts.map((contact, index) => (
          <div key={contact.key} className="grid items-start gap-4 sm:grid-cols-[1fr_1fr_1fr_auto]">
            <TextField
              id={`supplier-contact-${contact.key}-name`}
              label={`Contact ${index + 1} name`}
              value={contact.name}
              onChange={(event) => updateContact(contact.key, { name: event.target.value })}
              error={fieldErrors[`contacts.${index}.name`]}
            />
            <PhoneField
              id={`supplier-contact-${contact.key}-phone`}
              label="Phone (optional)"
              value={contact.phone}
              onChange={(event) => updateContact(contact.key, { phone: event.target.value })}
              error={fieldErrors[`contacts.${index}.phone`]}
            />
            <EmailField
              id={`supplier-contact-${contact.key}-email`}
              label="Email (optional)"
              value={contact.email}
              onChange={(event) => updateContact(contact.key, { email: event.target.value })}
              error={fieldErrors[`contacts.${index}.email`]}
            />
            <button
              type="button"
              onClick={() =>
                setValue(
                  "contacts",
                  values.contacts.filter((item) => item.key !== contact.key),
                )
              }
              aria-label={`Remove contact ${index + 1}`}
              className={`mt-1 justify-self-end ${removeButtonClasses}`}
            >
              <Trash2 className="size-5" aria-hidden />
            </button>
          </div>
        ))}
        {fieldErrors.contacts && <p className="text-sm text-status-error">{fieldErrors.contacts}</p>}
        <Button
          variant="ghost"
          className="self-start"
          onClick={() => setValue("contacts", [...values.contacts, emptyContactDraft()])}
        >
          <Plus className="size-4" aria-hidden />
          Add contact person
        </Button>
      </fieldset>

      <fieldset disabled={isSaving} aria-labelledby="supplier-products-heading" className={panelClasses}>
        <h2 id="supplier-products-heading" className={sectionHeadingClasses}>
          Products they supply
        </h2>
        {values.productIds.length > 0 && (
          <ul className="flex flex-col divide-y divide-brand-espresso/5">
            {values.productIds.map((productId) => (
              <li key={productId} className="flex items-center justify-between gap-4 py-2">
                <span className="font-medium">{productNames.get(productId)}</span>
                <button
                  type="button"
                  onClick={() =>
                    setValue(
                      "productIds",
                      values.productIds.filter((id) => id !== productId),
                    )
                  }
                  aria-label={`Remove ${productNames.get(productId)}`}
                  className={removeButtonClasses}
                >
                  <Trash2 className="size-5" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
        <Combobox
          id="supplier-add-product"
          label="Add a product"
          placeholder="Search products"
          options={productChoices
            .filter((product) => !selectedProductIds.has(product.id))
            .map((product) => ({ value: product.id, label: product.name }))}
          selectedValue={null}
          onSelect={addProduct}
          createLabel="Add new product"
          onCreate={() => setIsAddingProduct(true)}
          error={fieldErrors.productIds}
          hint="Products bought from this supplier show on their page automatically."
        />
        {isAddingProduct && (
          <NewProductPanel
            idPrefix="supplier-new-product"
            packageTypes={packageTypes}
            note="New products start at zero stock until a purchase is recorded."
            onCancel={() => setIsAddingProduct(false)}
            onCreated={(created) => {
              setCreatedProducts((current) => [...current, { id: created.id, name: created.name }]);
              addProduct(created.id);
              setIsAddingProduct(false);
            }}
          />
        )}
      </fieldset>

      <fieldset disabled={isSaving} aria-label="Notes" className={panelClasses}>
        <TextAreaField
          id="supplier-notes"
          label="Notes (optional)"
          maxLength={SUPPLIER_NOTES_MAX_LENGTH}
          value={values.notes}
          onChange={(event) => setValue("notes", event.target.value)}
          error={fieldErrors.notes}
          hint="Anything else worth knowing: delivery days, payment terms, minimum order."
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
          {isSaving ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : <Save className="size-5" aria-hidden />}
          {isSaving ? "Saving…" : supplierId ? "Save changes" : "Save supplier"}
        </Button>
      </div>
    </form>
  );
}

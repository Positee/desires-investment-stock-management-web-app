"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { CreatableSelectField } from "@/components/ui/creatable-select-field";
import { TextAreaField } from "@/components/ui/text-area-field";
import { MoneyField } from "@/components/ui/money-field";
import { TextField } from "@/components/ui/text-field";
import { useSavedForm, type SavedFormControls } from "@/components/use-saved-form";
import type { FieldErrors } from "@/lib/action-result";
import {
  FEED_CODE_MAX_LENGTH,
  PRODUCT_DESCRIPTION_MAX_LENGTH,
} from "@/lib/products";
import {
  createCategory,
  createProduct,
  updateProduct,
  type CategoryOption,
} from "./actions";
import { withCreatedOptions } from "../product-lines-editor";
import { PackageTypeField } from "./package-type-field";
import { PictureField, type PictureChoice } from "./picture-field";

export type ProductFormValues = {
  name: string;
  feedCode: string;
  description: string;
  categoryId: number | null;
  packageType: string;
  purchasePrice: string;
  salesPrice: string;
};

type ProductFormProps = {
  categories: CategoryOption[];
  packageTypes: string[];
  initialValues: ProductFormValues;
  cancelHref: string;
  existingProduct?: {
    id: number;
    pictureUrl: string | null;
    canChangePackage: boolean;
  };
};

export function ProductForm(props: ProductFormProps) {
  const { formKey, controls } = useSavedForm({ resetOnOpen: props.existingProduct !== undefined });
  return <ProductFormFields key={formKey} {...props} {...controls} />;
}

function ProductFormFields({
  categories,
  packageTypes,
  initialValues,
  cancelHref,
  existingProduct,
  isSaving,
  setIsSaving,
  openAfterSave,
}: ProductFormProps & SavedFormControls) {
  const [values, setValues] = useState(initialValues);
  const [picture, setPicture] = useState<PictureChoice>("keep");
  const [createdCategories, setCreatedCategories] = useState<CategoryOption[]>([]);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  function setValue<Field extends keyof ProductFormValues>(field: Field, value: ProductFormValues[Field]) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    setFormError(null);
    setFieldErrors({});

    const pictureChange = typeof picture === "object" ? picture.blob : picture;

    try {
      const result = existingProduct
        ? await updateProduct(existingProduct.id, { ...values, picture: pictureChange })
        : await createProduct({ ...values, picture: pictureChange instanceof Blob ? pictureChange : null });

      if (!result.ok) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        setIsSaving(false);
        return;
      }
      openAfterSave(`/products/${result.data.id}`);
    } catch {
      setFormError("The product wasn't saved. Check your connection and try again.");
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-8">
      <fieldset
        disabled={isSaving}
        className="m-0 grid min-w-0 gap-8 border-0 p-0 lg:grid-cols-[1fr_20rem] lg:items-start"
      >
        <div className="flex flex-col gap-6 rounded-3xl border border-brand-espresso/10 bg-surface-white p-6 [--field-surface:var(--color-surface-white)] sm:p-8">
          <TextField
            id="product-name"
            label="Product name"
            value={values.name}
            onChange={(event) => setValue("name", event.target.value)}
            error={fieldErrors.name}
            autoFocus={!existingProduct}
          />
          <TextField
            id="product-feed-code"
            label="Product code (optional)"
            maxLength={FEED_CODE_MAX_LENGTH}
            value={values.feedCode}
            onChange={(event) => setValue("feedCode", event.target.value)}
            error={fieldErrors.feedCode}
            hint="The manufacturer's code, like 101 or 205C. It shows on the price list."
          />
          <div className="grid gap-6 sm:grid-cols-2">
            <CategoryField
              categories={withCreatedOptions(categories, createdCategories)}
              value={values.categoryId}
              onChange={(categoryId) => setValue("categoryId", categoryId)}
              onCreated={(category) => {
                setCreatedCategories((current) => [...current, category]);
                setValue("categoryId", category.id);
              }}
              error={fieldErrors.categoryId}
            />
            <PackageTypeField
              id="product-package"
              packageTypes={packageTypes}
              value={values.packageType}
              onChange={(packageType) => setValue("packageType", packageType)}
              error={fieldErrors.packageType}
              isLocked={existingProduct && !existingProduct.canChangePackage}
            />
            <MoneyField
              id="product-purchase-price"
              label="Cost price"
              value={values.purchasePrice}
              onValueChange={(value) => setValue("purchasePrice", value)}
              error={fieldErrors.purchasePrice}
            />
            <MoneyField
              id="product-sales-price"
              label="Selling price"
              value={values.salesPrice}
              onValueChange={(value) => setValue("salesPrice", value)}
              error={fieldErrors.salesPrice}
            />
          </div>
          <TextAreaField
            id="product-description"
            label="Description (optional)"
            maxLength={PRODUCT_DESCRIPTION_MAX_LENGTH}
            value={values.description}
            onChange={(event) => setValue("description", event.target.value)}
            error={fieldErrors.description}
            hint="Size, brand, flavour, or anything that tells it apart."
          />
          <p className="rounded-2xl bg-surface-cream px-5 py-3 text-sm text-brand-brown">
            {existingProduct
              ? "Stock isn't edited here. It changes when you record purchases and sales."
              : "New products start with no stock. Record a purchase to add stock."}
          </p>
        </div>

        <div className="rounded-3xl border border-brand-espresso/10 bg-surface-white p-6">
          <PictureField
            id="product-picture"
            currentPictureUrl={existingProduct?.pictureUrl ?? null}
            value={picture}
            onChange={setPicture}
            error={fieldErrors.picture}
          />
        </div>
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
          {isSaving ? "Saving…" : existingProduct ? "Save changes" : "Save product"}
        </Button>
      </div>
    </form>
  );
}

type CategoryFieldProps = {
  categories: CategoryOption[];
  value: number | null;
  onChange: (categoryId: number | null) => void;
  onCreated: (category: CategoryOption) => void;
  error?: string;
};

function CategoryField({ categories, value, onChange, onCreated, error }: CategoryFieldProps) {
  async function create(name: string) {
    const result = await createCategory({ name });
    if (!result.ok) return result.fieldErrors?.name ?? result.error;
    onCreated(result.data);
  }

  return (
    <CreatableSelectField
      id="product-category"
      label="Category (optional)"
      value={value === null ? "" : String(value)}
      onChange={(categoryId) => onChange(categoryId ? Number(categoryId) : null)}
      itemName="category"
      onCreate={create}
      error={error}
    >
      <option value="">No category</option>
      {categories.map((category) => (
        <option key={category.id} value={category.id}>
          {category.name}
        </option>
      ))}
    </CreatableSelectField>
  );
}

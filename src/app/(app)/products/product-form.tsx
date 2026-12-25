"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select-field";
import { TextAreaField } from "@/components/ui/text-area-field";
import { MoneyField } from "@/components/ui/money-field";
import { TextField } from "@/components/ui/text-field";
import { useSavedForm, type SavedFormControls } from "@/components/use-saved-form";
import type { FieldErrors } from "@/lib/action-result";
import {
  FEED_CODE_MAX_LENGTH,
  formatPackageType,
  PACKAGE_TYPES,
  PRODUCT_DESCRIPTION_MAX_LENGTH,
  type PackageType,
} from "@/lib/products";
import {
  createCategory,
  createProduct,
  updateProduct,
  type CategoryOption,
} from "./actions";
import { withCreatedOptions } from "../product-lines-editor";
import { PictureField, type PictureChoice } from "./picture-field";

export type ProductFormValues = {
  name: string;
  feedCode: string;
  description: string;
  categoryId: number | null;
  packageType: PackageType | "";
  purchasePrice: string;
  salesPrice: string;
};

type ProductFormProps = {
  categories: CategoryOption[];
  initialValues: ProductFormValues;
  cancelHref: string;
  existingProduct?: {
    id: number;
    pictureUrl: string | null;
    canChangePackage: boolean;
  };
};

const NEW_CATEGORY_VALUE = "new";

export function ProductForm(props: ProductFormProps) {
  const { formKey, controls } = useSavedForm({ resetOnOpen: props.existingProduct !== undefined });
  return <ProductFormFields key={formKey} {...props} {...controls} />;
}

function ProductFormFields({
  categories,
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

    const details = { ...values, packageType: values.packageType as PackageType };
    const pictureChange = typeof picture === "object" ? picture.blob : picture;

    try {
      const result = existingProduct
        ? await updateProduct(existingProduct.id, { ...details, picture: pictureChange })
        : await createProduct({ ...details, picture: pictureChange instanceof Blob ? pictureChange : null });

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
            <SelectField
              id="product-package"
              label="Sold per"
              value={values.packageType}
              onChange={(event) => setValue("packageType", event.target.value as PackageType)}
              error={fieldErrors.packageType}
              disabled={existingProduct && !existingProduct.canChangePackage}
              hint={
                existingProduct && !existingProduct.canChangePackage
                  ? "Locked because this product has been bought or sold."
                  : undefined
              }
            >
              <option value="" disabled>
                Choose a package
              </option>
              {PACKAGE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {formatPackageType(type)}
                </option>
              ))}
            </SelectField>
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
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [nameError, setNameError] = useState<string | undefined>();
  const [isSaving, setIsSaving] = useState(false);

  async function save() {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const result = await createCategory({ name: newName });
      if (!result.ok) {
        setNameError(result.fieldErrors?.name ?? result.error);
        return;
      }
      onCreated(result.data);
      setIsAdding(false);
      setNewName("");
      setNameError(undefined);
    } catch {
      setNameError("The category wasn't saved. Check your connection and try again.");
    } finally {
      setIsSaving(false);
    }
  }

  if (isAdding) {
    return (
      <div className="flex flex-col gap-3">
        <TextField
          id="product-new-category"
          label="New category"
          value={newName}
          onChange={(event) => setNewName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            save();
          }}
          error={nameError}
          autoFocus
        />
        <div className="flex gap-2">
          <Button variant="ghost" className="h-10 px-4 text-sm" onClick={() => setIsAdding(false)}>
            Cancel
          </Button>
          <Button className="h-10 px-4 text-sm" onClick={save} disabled={isSaving}>
            {isSaving ? "Saving…" : "Add category"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <SelectField
      id="product-category"
      label="Category (optional)"
      value={value ?? ""}
      onChange={(event) => {
        if (event.target.value === NEW_CATEGORY_VALUE) {
          setIsAdding(true);
          return;
        }
        onChange(event.target.value ? Number(event.target.value) : null);
      }}
      error={error}
    >
      <option value="">No category</option>
      {categories.map((category) => (
        <option key={category.id} value={category.id}>
          {category.name}
        </option>
      ))}
      <option value={NEW_CATEGORY_VALUE}>+ Add new category</option>
    </SelectField>
  );
}

"use client";

import { useEffect, useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { LoaderCircle, PackageCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { MoneyField } from "@/components/ui/money-field";
import { TextField } from "@/components/ui/text-field";
import { withoutFieldErrors, type FieldErrors } from "@/lib/action-result";
import { splitBalance } from "@/lib/balances";
import { businessToday } from "@/lib/dates";
import { formatKobo, formatNairaInput, parseNairaToKobo } from "@/lib/money";
import { calculatePurchaseTotals, sumCostPrices } from "@/lib/purchases";
import { NewContactPanel } from "../new-contact-panel";
import {
  createLineDraft,
  FIRST_LINE_KEY,
  ProductLinesEditor,
  withCreatedProducts,
  withoutLineErrors,
  type ProductLineDraft,
} from "../product-lines-editor";
import type { ProductOption } from "../products/actions";
import type { CloseGuard } from "../record-dialog";
import { TransportChargeField } from "../transport-charge-field";
import { createSupplier, type SupplierOption } from "../suppliers/actions";
import { createPurchase, type CreatedPurchase } from "./actions";

type NewPurchaseFormProps = {
  initialSuppliers: SupplierOption[];
  initialProducts: ProductOption[];
  defaultSupplierId: number | null;
  onSaved: (purchase: CreatedPurchase) => void;
  onCancel: () => void;
  registerCloseGuard: (guard: CloseGuard) => void;
};

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);

export function NewPurchaseForm({
  initialSuppliers,
  initialProducts,
  defaultSupplierId,
  onSaved,
  onCancel,
  registerCloseGuard,
}: NewPurchaseFormProps) {
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [supplierOptions, setSupplierOptions] = useState(initialSuppliers);
  const [createdProducts, setCreatedProducts] = useState<ProductOption[]>([]);
  const [supplierId, setSupplierId] = useState(defaultSupplierId);
  const [isAddingSupplier, setIsAddingSupplier] = useState(false);
  const [purchaseDate, setPurchaseDate] = useState(businessToday);
  const [lines, setLines] = useState<ProductLineDraft[]>(() => [createLineDraft(FIRST_LINE_KEY)]);
  const [typedProductsTotal, setTypedProductsTotal] = useState<string | null>(null);
  const [transportRate, setTransportRate] = useState<string | null>(null);
  const [amountPaid, setAmountPaid] = useState("");
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isAwaitingRetry, setIsAwaitingRetry] = useState(false);

  const isDirty =
    supplierId !== defaultSupplierId ||
    isAddingSupplier ||
    lines.some((line) => line.productId !== null) ||
    Boolean(typedProductsTotal?.trim()) ||
    transportRate !== null ||
    amountPaid.trim() !== "";

  useEffect(() => {
    registerCloseGuard(
      () => !isSaving && (!isDirty || window.confirm("Discard this purchase? What you've entered will be lost.")),
    );
  }, [registerCloseGuard, isSaving, isDirty]);

  const clearErrors = (...fields: string[]) => {
    setServerErrors((current) => withoutFieldErrors(current, ...fields));
    setFormError(null);
  };

  const changeLines: Dispatch<SetStateAction<ProductLineDraft[]>> = (update) => {
    setLines(update);
    setServerErrors(withoutLineErrors);
    setFormError(null);
  };

  const productOptions = withCreatedProducts(initialProducts, createdProducts);
  const costByProductId = new Map(productOptions.map((product) => [product.id, product.purchasePriceKobo]));
  const costTotalKobo = sumCostPrices(
    lines.flatMap((line) =>
      line.productId === null
        ? []
        : [{ quantity: Number(line.quantity), purchasePriceKobo: costByProductId.get(line.productId) }],
    ),
  );
  const productsTotal = typedProductsTotal ?? (costTotalKobo === null ? "" : formatNairaInput(costTotalKobo));
  const productsTotalKobo = productsTotal.trim() ? parseNairaToKobo(productsTotal) : null;
  const totals = calculatePurchaseTotals({
    productsTotalKobo: productsTotalKobo ?? 0,
    transportRateKobo: parseNairaToKobo(transportRate ?? "") ?? 0,
    lines: lines.flatMap((line) => {
      const quantity = Number(line.quantity);
      return line.productId && Number.isInteger(quantity) && quantity > 0 ? [{ quantity }] : [];
    }),
  });
  const totalKobo = productsTotalKobo === null ? null : totals.totalKobo;
  const amountPaidKobo = amountPaid.trim() ? parseNairaToKobo(amountPaid) : null;
  const { amountDueKobo, creditKobo } = splitBalance(totalKobo ?? 0, totalKobo === null ? 0 : (amountPaidKobo ?? 0));

  const productsTotalError =
    productsTotal.trim() && productsTotalKobo === null
      ? "Enter an amount like 250,000.00."
      : serverErrors.productsTotal;
  const amountPaidError =
    amountPaid.trim() && amountPaidKobo === null
      ? "Enter an amount like 100,000.00."
      : serverErrors.amountPaid;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setFormError(null);
    setServerErrors({});

    try {
      const result = await createPurchase({
        idempotencyKey,
        supplierId: supplierId ?? 0,
        purchaseDate,
        items: lines.map((line) => ({
          productId: line.productId ?? 0,
          quantity: Number(line.quantity) || 0,
        })),
        productsTotal,
        transportRate,
        amountPaid,
      });
      setIsAwaitingRetry(false);

      if (!result.ok) {
        setFormError(result.error);
        setServerErrors(result.fieldErrors ?? {});
        return;
      }
      onSaved(result.data);
    } catch {
      setIsAwaitingRetry(true);
      setFormError("We couldn't reach the server, so the purchase wasn't confirmed. Check your connection and press Generate purchase again. It won't be recorded twice, and the form is locked so the retry matches.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-8">
      <fieldset disabled={isSaving || isAwaitingRetry} className="m-0 flex min-w-0 flex-col gap-8 border-0 p-0">
        <section className="flex flex-col gap-5">
          <div className="grid gap-5 sm:grid-cols-[1fr_12rem]">
            <Combobox
              id="purchase-supplier"
              label="Supplier"
              placeholder="Search suppliers"
              options={supplierOptions.map((supplier) => ({
                value: supplier.id,
                label: supplier.name,
                description: supplier.phone ?? undefined,
              }))}
              selectedValue={supplierId}
              onSelect={(selectedId) => {
                setSupplierId(selectedId);
                clearErrors("supplierId");
              }}
              createLabel="Add new supplier"
              onCreate={() => setIsAddingSupplier(true)}
              error={serverErrors.supplierId}
            />
            <TextField
              id="purchase-date"
              label="Date received"
              type="date"
              max={businessToday()}
              value={purchaseDate}
              onChange={(event) => {
                setPurchaseDate(event.target.value);
                clearErrors("purchaseDate");
              }}
              error={serverErrors.purchaseDate}
            />
          </div>
          {isAddingSupplier && (
            <NewContactPanel
              kind="supplier"
              save={createSupplier}
              onCancel={() => setIsAddingSupplier(false)}
              onCreated={(supplier) => {
                setSupplierOptions((current) => [...current, supplier].sort(byName));
                setSupplierId(supplier.id);
                clearErrors("supplierId");
                setIsAddingSupplier(false);
              }}
            />
          )}
        </section>

        <ProductLinesEditor
          idPrefix="purchase"
          quantityLabel="Quantity received"
          lines={lines}
          setLines={changeLines}
          products={productOptions}
          onProductCreated={(created) => setCreatedProducts((current) => [...current, created])}
          serverErrors={serverErrors}
          linePrice="cost"
          newProductNote="The quantity you record here becomes its first stock."
        />

        <section aria-labelledby="purchase-payment-heading" className="flex flex-col gap-5">
          <h3
            id="purchase-payment-heading"
            className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase"
          >
            Payment
          </h3>
          <TransportChargeField
            id="purchase-transport"
            rate={transportRate}
            onChange={(rate) => {
              setTransportRate(rate);
              clearErrors("transportRate", "amountPaid");
            }}
            serverError={serverErrors.transportRate}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <MoneyField
              id="purchase-total"
              label="Products total"
              value={productsTotal}
              onValueChange={(value) => {
                setTypedProductsTotal(value);
                clearErrors("productsTotal", "amountPaid");
              }}
              error={productsTotalError}
              hint={
                costTotalKobo === null ? (
                  "What the supplier charged for the products above, without transport."
                ) : typedProductsTotal === null ? (
                  "Worked out from cost prices. Change it if the supplier charged a different amount."
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setTypedProductsTotal(null);
                      clearErrors("productsTotal", "amountPaid");
                    }}
                    className="font-medium text-brand-brown underline-offset-4 hover:underline"
                  >
                    Use cost prices ({formatKobo(costTotalKobo)})
                  </button>
                )
              }
            />
            <MoneyField
              id="purchase-amount-paid"
              label="Amount paid"
              value={amountPaid}
              onValueChange={(value) => {
                setAmountPaid(value);
                clearErrors("amountPaid");
              }}
              error={amountPaidError}
              hint={
                totalKobo !== null &&
                totalKobo > 0 && (
                  <button
                    type="button"
                    onClick={() => setAmountPaid(formatNairaInput(totalKobo))}
                    className="font-medium text-brand-brown underline-offset-4 hover:underline"
                  >
                    Paid in full
                  </button>
                )
              }
            />
          </div>

          <dl className="flex flex-col gap-2 rounded-3xl bg-surface-cream p-5 text-sm">
            {transportRate !== null && (
              <>
                <div className="flex justify-between">
                  <dt className="text-brand-brown">Products</dt>
                  <dd className="tabular-nums">{formatKobo(productsTotalKobo ?? 0)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-brand-brown">Transport</dt>
                  <dd className="tabular-nums">{formatKobo(totals.transportKobo)}</dd>
                </div>
              </>
            )}
            <div className="flex justify-between text-base font-medium">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatKobo(totalKobo ?? 0)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-brand-brown">Amount paid</dt>
              <dd className="tabular-nums">{formatKobo(amountPaidKobo ?? 0)}</dd>
            </div>
            <div className="flex justify-between border-t border-brand-espresso/10 pt-2 text-base font-medium">
              <dt>{amountDueKobo > 0 ? "Amount due (on credit)" : "Amount due"}</dt>
              <dd className={`tabular-nums ${amountDueKobo > 0 ? "text-brand-brown" : ""}`}>
                {formatKobo(amountDueKobo)}
              </dd>
            </div>
            {creditKobo > 0 && (
              <div className="flex justify-between font-medium text-status-warning">
                <dt>Overpaid, held by the supplier</dt>
                <dd className="tabular-nums">{formatKobo(creditKobo)}</dd>
              </div>
            )}
          </dl>
        </section>
      </fieldset>

      {formError && (
        <p role="alert" className="rounded-2xl bg-status-error/10 px-5 py-3 text-sm text-status-error">
          {formError}
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 border-t border-brand-espresso/10 pt-6 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? (
            <LoaderCircle className="size-5 animate-spin" aria-hidden />
          ) : (
            <PackageCheck className="size-5" aria-hidden />
          )}
          {isSaving ? "Saving purchase…" : "Generate purchase"}
        </Button>
      </div>
    </form>
  );
}

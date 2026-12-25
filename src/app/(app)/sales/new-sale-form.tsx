"use client";

import { useEffect, useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { LoaderCircle, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { MoneyField } from "@/components/ui/money-field";
import { TextField } from "@/components/ui/text-field";
import { withoutFieldErrors, type FieldErrors } from "@/lib/action-result";
import { CUSTOMER_TYPE_LABELS, projectedCreditUse } from "@/lib/customers";
import { businessToday } from "@/lib/dates";
import { formatKobo, parseNairaToKobo, parsePercentToBasisPoints } from "@/lib/money";
import { formatQuantity } from "@/lib/products";
import { calculateSaleTotals } from "@/lib/sales";
import type { CustomerOption } from "../customers/actions";
import { NewCustomerPanel } from "../customers/new-customer-panel";
import {
  createLineDraft,
  FIRST_LINE_KEY,
  ProductLinesEditor,
  withCreatedOptions,
  withoutLineErrors,
  type ProductLineDraft,
} from "../product-lines-editor";
import type { ProductOption } from "../products/actions";
import type { CloseGuard } from "../record-dialog";
import { TransportChargeField } from "../transport-charge-field";
import { createSale, type CreatedSale } from "./actions";

type NewSaleFormProps = {
  initialCustomers: CustomerOption[];
  initialProducts: ProductOption[];
  packageTypes: string[];
  onSaved: (sale: CreatedSale) => void;
  onCancel: () => void;
  registerCloseGuard: (guard: CloseGuard) => void;
};

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);

function describeCredit(customer: CustomerOption) {
  if (customer.creditLimitKobo !== null) {
    return `Owes ${formatKobo(customer.outstandingKobo)} of a ${formatKobo(customer.creditLimitKobo)} credit limit`;
  }
  return customer.outstandingKobo > 0 ? `Owes ${formatKobo(customer.outstandingKobo)}` : undefined;
}

function findStockProblem(product: ProductOption, quantityText: string) {
  if (product.stockQuantity === 0) return `${product.name} is out of stock. Record a purchase first.`;
  if (Number(quantityText) > product.stockQuantity) {
    return `Only ${formatQuantity(product.stockQuantity, product.packageType)} left in stock.`;
  }
  return undefined;
}

export function NewSaleForm({
  initialCustomers,
  initialProducts,
  packageTypes,
  onSaved,
  onCancel,
  registerCloseGuard,
}: NewSaleFormProps) {
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [createdCustomers, setCreatedCustomers] = useState<CustomerOption[]>([]);
  const [createdProducts, setCreatedProducts] = useState<ProductOption[]>([]);
  const [customerId, setCustomerId] = useState<number | null>(null);
  const [isAddingCustomer, setIsAddingCustomer] = useState(false);
  const [saleDate, setSaleDate] = useState(businessToday);
  const [lines, setLines] = useState<ProductLineDraft[]>(() => [createLineDraft(FIRST_LINE_KEY)]);
  const [discountPercent, setDiscountPercent] = useState("");
  const [transportRate, setTransportRate] = useState<string | null>(null);
  const [amountPaid, setAmountPaid] = useState("");
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isAwaitingRetry, setIsAwaitingRetry] = useState(false);

  const isDirty =
    customerId !== null ||
    isAddingCustomer ||
    lines.some((line) => line.productId !== null) ||
    discountPercent.trim() !== "" ||
    transportRate !== null ||
    amountPaid.trim() !== "";

  useEffect(() => {
    registerCloseGuard(
      () => !isSaving && (!isDirty || window.confirm("Discard this sale? What you've entered will be lost.")),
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

  const customerOptions = [
    ...initialCustomers,
    ...createdCustomers.filter((created) => !initialCustomers.some((customer) => customer.id === created.id)),
  ].sort(byName);
  const selectedCustomer = customerOptions.find((customer) => customer.id === customerId);
  const productOptions = withCreatedOptions(initialProducts, createdProducts);
  const productsById = new Map(productOptions.map((product) => [product.id, product]));
  const discountBasisPoints = discountPercent.trim() ? parsePercentToBasisPoints(discountPercent) : 0;
  const amountPaidKobo = amountPaid.trim() ? parseNairaToKobo(amountPaid) : null;

  const totals = calculateSaleTotals({
    lines: lines.flatMap((line) => {
      const product = line.productId ? productsById.get(line.productId) : undefined;
      const quantity = Number(line.quantity);
      return product && Number.isInteger(quantity) && quantity > 0
        ? [{ unitPriceKobo: product.salesPriceKobo, quantity }]
        : [];
    }),
    discountBasisPoints: discountBasisPoints ?? 0,
    transportRateKobo: parseNairaToKobo(transportRate ?? "") ?? 0,
    amountPaidKobo: amountPaidKobo ?? 0,
  });

  const creditUse =
    selectedCustomer && totals.totalKobo > 0
      ? projectedCreditUse(selectedCustomer.outstandingKobo, totals.amountDueKobo, selectedCustomer.creditLimitKobo)
      : null;

  const discountError =
    discountBasisPoints === null ? "Enter a discount between 0 and 100%." : serverErrors.discountPercent;
  const amountPaidError =
    amountPaid.trim() && amountPaidKobo === null
      ? "Enter an amount like 25,000.00."
      : serverErrors.amountPaid;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setFormError(null);
    setServerErrors({});

    try {
      const result = await createSale({
        idempotencyKey,
        customerId: customerId ?? 0,
        saleDate,
        items: lines.map((line) => ({
          productId: line.productId ?? 0,
          quantity: Number(line.quantity) || 0,
        })),
        discountPercent,
        transportRate,
        amountPaid,
        expectedTotalKobo: totals.totalKobo,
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
      setFormError("We couldn't reach the server, so the sale wasn't confirmed. Check your connection and press Generate sale again. It won't be recorded twice, and the form is locked so the retry matches.");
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
              id="sale-customer"
              label="Customer"
              placeholder="Search customers"
              options={customerOptions.map((customer) => ({
                value: customer.id,
                label: customer.name,
                description: [customer.phone, ...customer.additionalPhones, CUSTOMER_TYPE_LABELS[customer.customerType]]
                  .filter(Boolean)
                  .join(" · "),
              }))}
              selectedValue={customerId}
              onSelect={(selectedId) => {
                setCustomerId(selectedId);
                clearErrors("customerId");
              }}
              createLabel="Add new customer"
              onCreate={() => setIsAddingCustomer(true)}
              error={serverErrors.customerId}
              hint={selectedCustomer && describeCredit(selectedCustomer)}
            />
            <TextField
              id="sale-date"
              label="Date"
              type="date"
              max={businessToday()}
              value={saleDate}
              onChange={(event) => {
                setSaleDate(event.target.value);
                clearErrors("saleDate");
              }}
              error={serverErrors.saleDate}
            />
          </div>
          {isAddingCustomer && (
            <NewCustomerPanel
              onCancel={() => setIsAddingCustomer(false)}
              onCreated={(customer) => {
                setCreatedCustomers((current) => [...current, customer]);
                setCustomerId(customer.id);
                clearErrors("customerId");
                setIsAddingCustomer(false);
              }}
            />
          )}
        </section>

        <ProductLinesEditor
          idPrefix="sale"
          quantityLabel="Quantity"
          lines={lines}
          setLines={changeLines}
          products={productOptions}
          packageTypes={packageTypes}
          onProductCreated={(created) => setCreatedProducts((current) => [...current, created])}
          serverErrors={serverErrors}
          findQuantityProblem={findStockProblem}
          newProductNote="New products start with no stock. Record a purchase before selling it."
        />

        <section aria-labelledby="sale-payment-heading" className="flex flex-col gap-5">
          <h3
            id="sale-payment-heading"
            className="font-heading text-xs tracking-[0.15em] text-brand-brown uppercase"
          >
            Payment
          </h3>
          <TransportChargeField
            id="sale-transport"
            rate={transportRate}
            onChange={(rate) => {
              setTransportRate(rate);
              clearErrors("transportRate", "amountPaid");
            }}
            serverError={serverErrors.transportRate}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              id="sale-discount"
              label="Discount (optional)"
              inputMode="decimal"
              placeholder="0"
              endAdornment={<span className="pr-2 text-brand-espresso/60">%</span>}
              value={discountPercent}
              onChange={(event) => {
                setDiscountPercent(event.target.value);
                clearErrors("discountPercent", "amountPaid");
              }}
              error={discountError}
            />
            <MoneyField
              id="sale-amount-paid"
              label="Amount paid"
              value={amountPaid}
              onValueChange={(value) => {
                setAmountPaid(value);
                clearErrors("amountPaid");
              }}
              error={amountPaidError}
              hint={
                totals.totalKobo > 0 && (
                  <button
                    type="button"
                    onClick={() => setAmountPaid((totals.totalKobo / 100).toFixed(2))}
                    className="font-medium text-brand-brown underline-offset-4 hover:underline"
                  >
                    Paid in full
                  </button>
                )
              }
            />
          </div>

          <dl className="flex flex-col gap-2 rounded-3xl bg-surface-cream p-5 text-sm">
            <div className="flex justify-between">
              <dt className="text-brand-brown">Subtotal</dt>
              <dd className="tabular-nums">{formatKobo(totals.subtotalKobo)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-brand-brown">Discount</dt>
              <dd className="tabular-nums">− {formatKobo(totals.discountKobo)}</dd>
            </div>
            {transportRate !== null && (
              <div className="flex justify-between">
                <dt className="text-brand-brown">Transport</dt>
                <dd className="tabular-nums">{formatKobo(totals.transportKobo)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-brand-espresso/10 pt-2 text-base font-medium">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatKobo(totals.totalKobo)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-brand-brown">Amount paid</dt>
              <dd className="tabular-nums">{formatKobo(amountPaidKobo ?? 0)}</dd>
            </div>
            <div className="flex justify-between text-base font-medium">
              <dt>{totals.amountDueKobo > 0 ? "Amount due (on credit)" : "Amount due"}</dt>
              <dd className={`tabular-nums ${totals.amountDueKobo > 0 ? "text-brand-brown" : ""}`}>
                {formatKobo(totals.amountDueKobo)}
              </dd>
            </div>
            {totals.creditKobo > 0 && (
              <div className="flex justify-between font-medium text-status-warning">
                <dt>Credit owed to customer</dt>
                <dd className="tabular-nums">{formatKobo(totals.creditKobo)}</dd>
              </div>
            )}
          </dl>

          {selectedCustomer && creditUse?.isOverLimit && (
            <p role="status" className="rounded-2xl bg-status-warning/10 px-5 py-3 text-sm text-status-warning">
              This sale takes {selectedCustomer.name} to {formatKobo(creditUse.owedAfterSale)} owed, over their{" "}
              {formatKobo(creditUse.creditLimitKobo)} credit limit. You can still generate it.
            </p>
          )}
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
            <Receipt className="size-5" aria-hidden />
          )}
          {isSaving ? "Saving sale…" : "Generate sale"}
        </Button>
      </div>
    </form>
  );
}

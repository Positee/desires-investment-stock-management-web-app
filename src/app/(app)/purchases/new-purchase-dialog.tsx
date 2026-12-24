"use client";

import type { ProductOption } from "../products/actions";
import { RecordDialog } from "../record-dialog";
import type { SupplierOption } from "../suppliers/actions";
import { NewPurchaseForm } from "./new-purchase-form";

type NewPurchaseDialogProps = {
  suppliers: SupplierOption[];
  products: ProductOption[];
  defaultSupplierId: number | null;
};

export function NewPurchaseDialog({ suppliers, products, defaultSupplierId }: NewPurchaseDialogProps) {
  return (
    <RecordDialog
      openPath="/purchases/new"
      closePath="/purchases"
      title="Record purchase"
      savedTitle="Purchase saved"
      againLabel="Record another purchase"
      renderForm={({ onSaved, onCancel, registerCloseGuard }) => (
        <NewPurchaseForm
          initialSuppliers={suppliers}
          initialProducts={products}
          defaultSupplierId={defaultSupplierId}
          onCancel={onCancel}
          registerCloseGuard={registerCloseGuard}
          onSaved={(purchase) =>
            onSaved({
              reference: purchase.reference,
              totalKobo: purchase.totalKobo,
              amountDueKobo: purchase.amountDueKobo,
              creditKobo: purchase.creditKobo,
            })
          }
        />
      )}
    />
  );
}

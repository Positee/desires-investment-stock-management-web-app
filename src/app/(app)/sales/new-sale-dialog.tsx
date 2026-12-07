"use client";

import type { CustomerOption } from "../customers/actions";
import type { ProductOption } from "../products/actions";
import { RecordDialog } from "../record-dialog";
import { NewSaleForm } from "./new-sale-form";

type NewSaleDialogProps = {
  customers: CustomerOption[];
  products: ProductOption[];
};

export function NewSaleDialog({ customers, products }: NewSaleDialogProps) {
  return (
    <RecordDialog
      openPath="/sales/new"
      closePath="/sales"
      title="New sale"
      savedTitle="Sale saved"
      againLabel="Record another sale"
      renderForm={({ onSaved, onCancel, registerCloseGuard }) => (
        <NewSaleForm
          initialCustomers={customers}
          initialProducts={products}
          onCancel={onCancel}
          registerCloseGuard={registerCloseGuard}
          onSaved={(sale) =>
            onSaved({
              reference: sale.saleNumber,
              totalKobo: sale.totalKobo,
              amountDueKobo: sale.amountDueKobo,
            })
          }
        />
      )}
    />
  );
}

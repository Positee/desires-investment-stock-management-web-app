"use client";

import { receiptUrl } from "@/lib/receipts";
import type { CustomerOption } from "../customers/actions";
import type { ProductOption } from "../products/actions";
import { RecordDialog } from "../record-dialog";
import { NewSaleForm } from "./new-sale-form";

type NewSaleDialogProps = {
  customers: CustomerOption[];
  products: ProductOption[];
  packageTypes: string[];
};

export function NewSaleDialog({ customers, products, packageTypes }: NewSaleDialogProps) {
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
          packageTypes={packageTypes}
          onCancel={onCancel}
          registerCloseGuard={registerCloseGuard}
          onSaved={(sale) =>
            onSaved({
              reference: sale.saleNumber,
              totalKobo: sale.totalKobo,
              amountDueKobo: sale.amountDueKobo,
              creditKobo: sale.creditKobo,
              printLinks: [
                { label: "Print A4 receipt", href: receiptUrl(sale.saleId, "a4", true) },
                { label: "Print 80 mm receipt", href: receiptUrl(sale.saleId, "80mm", true) },
              ],
            })
          }
        />
      )}
    />
  );
}

import { BusinessLetterhead } from "@/components/business-letterhead";
import { PrintDocumentActions } from "@/components/print-document-actions";
import { formatIsoDate } from "@/lib/dates";
import { formatKobo } from "@/lib/money";
import { formatPurchaseReference } from "@/lib/purchases";

type PurchaseOrder = {
  id: number;
  purchaseDate: string;
  supplierName: string;
  supplierPhone: string | null;
  supplierAddress: string | null;
  totalKobo: number;
  amountPaidKobo: number;
  amountDueKobo: number;
  status: string;
  items: { productName: string; packageType: string; quantity: number; unitPriceKobo: number }[];
};

export function PurchaseOrderDocument({ purchase }: { purchase: PurchaseOrder }) {
  return <div className="document-screen flex flex-col gap-5">
    <PrintDocumentActions backHref="/purchases" backLabel="Back to purchases" />
    <article className="document-paper" data-document-print-root>
      <BusinessLetterhead />
      <section className="document-customer">
        <p>{formatIsoDate(purchase.purchaseDate)}</p>
        <strong>{purchase.supplierName}</strong>
        {purchase.supplierAddress && <p className="document-address">{purchase.supplierAddress}</p>}
        {purchase.supplierPhone && <p>{purchase.supplierPhone}</p>}
      </section>
      <h2 className="document-order-title">PURCHASE ORDER NO: {formatPurchaseReference(purchase.id)}</h2>
      {purchase.status === "voided" && <p className="document-voided">VOIDED PURCHASE RECORD</p>}
      <p className="document-intro">Purchase order for the products listed below.</p>
      <table className="document-table">
        <thead><tr><th>S/N</th><th>Product</th><th>Unit price</th><th>Qty</th><th>Ext-Price</th></tr></thead>
        <tbody>
          {purchase.items.map((item, index) => <tr key={`${item.productName}-${index}`}>
            <td className="number">{index + 1}</td>
            <td>{item.productName}</td>
            <td className="number">{formatKobo(item.unitPriceKobo)}</td>
            <td className="number">{item.quantity.toLocaleString("en-NG")}</td>
            <td className="number">{formatKobo(item.unitPriceKobo * item.quantity)}</td>
          </tr>)}
          <tr className="document-grand-total"><td></td><td></td><td></td><td>Total</td><td className="number">{formatKobo(purchase.totalKobo)}</td></tr>
        </tbody>
      </table>
      <p className="document-intro">Amount paid: {formatKobo(purchase.amountPaidKobo)}<br />Amount due: {formatKobo(purchase.amountDueKobo)}</p>
      {purchase.items.length === 0 && <p className="mt-4 text-sm text-status-error">This purchase has no product lines to print.</p>}
    </article>
  </div>;
}

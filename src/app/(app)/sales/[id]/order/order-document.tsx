"use client";

import { useState } from "react";
import { BusinessLetterhead } from "@/components/business-letterhead";
import { PrintDocumentActions } from "@/components/print-document-actions";
import { calculateOrderDocumentTotal, calculateTransportTotal, formatDocumentNaira } from "@/lib/documents";
import { formatReceiptNumber } from "@/lib/sales";
import { parseNairaToKobo } from "@/lib/money";

type OrderData = {
  id: number;
  saleDate: string;
  dailySequence: number;
  customerName: string;
  customerPhone: string | null;
  customerAddress: string | null;
  attention?: string;
  subtotalKobo: number;
  discountKobo: number;
  totalKobo: number;
  status: string;
  items: { productName: string; packageType: string; quantity: number; unitPriceKobo: number; lineTotalKobo: number }[];
};

export function OrderDocument({ sale }: { sale: OrderData }) {
  const [transportRate, setTransportRate] = useState("300");
  const [attention, setAttention] = useState(sale.attention ?? "");
  const rateKobo = parseNairaToKobo(transportRate);
  const quantity = sale.items.reduce((total, item) => total + item.quantity, 0);
  const transportTotalKobo = calculateTransportTotal(transportRate, quantity) ?? 0;
  const grandTotalKobo = calculateOrderDocumentTotal(sale.totalKobo, transportTotalKobo);

  return <div className="document-screen flex flex-col gap-5">
    <div className="flex flex-wrap items-center justify-between gap-3" data-print-hide>
      <p className="text-sm text-brand-brown">Print the order or choose “Save as PDF” in the print window.</p>
      <label className="flex items-center gap-2 text-sm text-brand-brown" data-print-hide>Attention
        <input value={attention} onChange={(event) => setAttention(event.target.value)} className="h-10 rounded-full border border-brand-espresso/20 bg-surface-white px-4 text-brand-espresso" placeholder="Contact person (optional)" />
      </label>
      <PrintDocumentActions backHref="/sales" backLabel="Back to sales" disabled={rateKobo === null || sale.items.length === 0} />
    </div>
    <div className="document-paper" data-document-print-root>
      <BusinessLetterhead />
      <section className="document-customer">
        <p>{new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${sale.saleDate}T00:00:00Z`))}</p>
        <strong>{sale.customerName}</strong>
        {sale.customerAddress && <p className="document-address">{sale.customerAddress}</p>}
        {sale.customerPhone && <p>{sale.customerPhone}</p>}
        {attention.trim() && <p className="document-attention">Attn: {attention.trim()}</p>}
      </section>
      <h2 className="document-order-title">RECEIPT NO: {formatReceiptNumber(sale.saleDate, sale.dailySequence)}</h2>
      <p className="document-intro">Sales receipt for the products listed below.</p>
      {sale.status === "voided" && <p className="document-voided">VOIDED SALE RECORD</p>}
      <table className="document-table">
        <thead><tr><th>S/N</th><th>Product</th><th>Price</th><th>Qty</th><th>Ext-Price</th></tr></thead>
        <tbody>
          {sale.items.map((item, index) => <tr key={`${item.productName}-${index}`}>
            <td className="number">{index + 1}</td>
            <td>{item.productName}</td>
            <td className="number">{formatDocumentNaira(item.unitPriceKobo)}</td>
            <td className="number">{item.quantity.toLocaleString("en-NG")}</td>
            <td className="number">{formatDocumentNaira(item.lineTotalKobo, 2)}</td>
          </tr>)}
          <tr className="document-total-row"><td></td><td>Feed Totals</td><td></td><td className="number">{quantity.toLocaleString("en-NG")}</td><td className="number">{formatDocumentNaira(sale.subtotalKobo, 2)}</td></tr>
          {sale.discountKobo > 0 && <tr><td></td><td>Discount</td><td></td><td></td><td className="number">−{formatDocumentNaira(sale.discountKobo, 2)}</td></tr>}
          <tr>
            <td></td><td>Transport charges</td>
            <td className="number"><span className="print-value">{rateKobo === null ? "Check rate" : formatDocumentNaira(rateKobo)}</span><label className="transport-rate" data-print-hide>₦ <input aria-label="Transport charge per unit" inputMode="decimal" value={transportRate} onChange={(event) => setTransportRate(event.target.value)} /></label></td>
            <td className="number">{quantity.toLocaleString("en-NG")}</td><td className="number">{formatDocumentNaira(transportTotalKobo, 2)}</td>
          </tr>
          <tr className="document-grand-total"><td></td><td></td><td></td><td>Total</td><td className="number">{formatDocumentNaira(grandTotalKobo, 2)}</td></tr>
        </tbody>
      </table>
      {rateKobo === null && <p className="mt-2 text-sm text-status-error" data-print-hide>Enter a valid transport rate to print this order.</p>}
      <p className="document-closing">Please confirm so we can make the payment accordingly and pick up our order.<br />Thank you for your attention!</p>
      <div className="document-signature"><strong>OAT</strong><br />Olasoji Tehingbola<br />Managing Director (0802-223-8053)</div>
      <footer className="document-footer">… To meet your heart desires in excellent products and services.</footer>
      {sale.items.length === 0 && <p className="mt-4 text-sm text-status-error">This sale has no product lines to print.</p>}
    </div>
  </div>;
}

import Image from "next/image";
import { ThermalPaper } from "@/components/thermal-paper";
import type { CompanyDetails } from "@/lib/company";
import { formatLongDate } from "@/lib/dates";
import { formatBasisPoints, formatDocumentAmount, formatDocumentPrice } from "@/lib/money";
import { formatQuantity } from "@/lib/products";
import type { ThermalPaperSize } from "@/lib/receipts";
import { formatReceiptNumber } from "@/lib/sales";
import type { getSale } from "../../queries";

type ThermalReceiptProps = {
  sale: NonNullable<Awaited<ReturnType<typeof getSale>>>;
  company: CompanyDetails;
  paper: ThermalPaperSize;
  totals: { label: string; value: string }[];
};

const rowClasses = "flex justify-between gap-2";

export function ThermalReceipt({ sale, company, paper, totals }: ThermalReceiptProps) {
  const phones = [sale.customerPhone, ...sale.customerAdditionalPhones].filter(Boolean).join(", ");

  return (
    <ThermalPaper size={paper}>
      <header className="flex flex-col items-center text-center">
        <Image
          src="/brand/desires-mark.png"
          alt=""
          width={88}
          height={88}
          loading="eager"
          className="size-[10mm] grayscale print:[print-color-adjust:exact]"
        />
        <p className="mt-1 text-[1.2em] leading-tight font-bold uppercase">{company.companyName}</p>
        {company.tagline && <p className="font-bold">({company.tagline})</p>}
        {company.registrationNumber && <p>RC {company.registrationNumber}</p>}
        {company.address && <p className="whitespace-pre-line">{company.address}</p>}
        {company.phone && <p>Tel: {company.phone}</p>}
      </header>

      <section className="mt-2 border-t border-dashed border-brand-black pt-2">
        <h1 className="font-bold">Receipt No: {formatReceiptNumber(sale.saleDate, sale.dailySequence)}</h1>
        {sale.status === "voided" && <p className="font-bold uppercase">Voided</p>}
        <p>{formatLongDate(sale.saleDate)}</p>
        <p className="mt-1 font-bold break-words">{sale.customerName}</p>
        {sale.customerAddress && <p className="break-words whitespace-pre-line">{sale.customerAddress}</p>}
        {phones && <p>{phones}</p>}
      </section>

      <ul className="mt-2 border-t border-dashed border-brand-black tabular-nums">
        {sale.items.map((item) => (
          <li key={item.id} className="border-b border-dashed border-brand-black py-1">
            <p className="font-bold break-words">{item.productName}</p>
            <p className={rowClasses}>
              <span>
                {formatQuantity(item.quantity, item.packageType)} × {formatDocumentPrice(item.unitPriceKobo)}
              </span>
              <span>{formatDocumentAmount(item.lineTotalKobo)}</span>
            </p>
          </li>
        ))}
      </ul>

      <dl className="mt-1 tabular-nums">
        {sale.subtotalKobo !== sale.totalKobo && (
          <div className={rowClasses}>
            <dt>Subtotal</dt>
            <dd>{formatDocumentAmount(sale.subtotalKobo)}</dd>
          </div>
        )}
        {sale.discountKobo > 0 && (
          <div className={rowClasses}>
            <dt>Discount ({formatBasisPoints(sale.discountBasisPoints)})</dt>
            <dd>−{formatDocumentAmount(sale.discountKobo)}</dd>
          </div>
        )}
        {sale.transportKobo > 0 && (
          <div className={rowClasses}>
            <dt>Transport ({formatDocumentPrice(sale.transportRateKobo)} per item)</dt>
            <dd>{formatDocumentAmount(sale.transportKobo)}</dd>
          </div>
        )}
        {totals.map((total, index) => (
          <div key={total.label} className={`${rowClasses} font-bold ${index === 0 ? "text-[1.2em]" : ""}`}>
            <dt>{total.label} (₦)</dt>
            <dd>{total.value}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-3 text-center">Thank you for your business!</p>
    </ThermalPaper>
  );
}

import type { ReactNode } from "react";
import Image from "next/image";
import type { CompanyDetails } from "@/lib/company";
import { formatLongDate } from "@/lib/dates";

export const documentTableClasses =
  "w-full border-collapse text-left text-[10pt] tabular-nums max-md:text-[8pt] md:[&_th]:text-[11pt] print:[&_th]:text-[11pt] [&_tr]:break-inside-avoid";
export const documentCellClasses = "border border-brand-black px-1.5 py-1 max-md:px-1";
export const documentIndexHeaderClasses = `${documentCellClasses} w-[0.62in] text-center max-md:w-8`;
export const documentNumberCellClasses = `${documentCellClasses} text-right whitespace-nowrap`;

const COMPANY_LOGO_URL = "/brand/desires-mark.png";

type PrintDocumentProps = {
  company: CompanyDetails;
  logoUrl?: string | null;
  className?: string;
  children: ReactNode;
};

export function PrintDocument({
  company,
  logoUrl = COMPANY_LOGO_URL,
  className = "font-document text-[12pt]",
  children,
}: PrintDocumentProps) {
  const contactLines = [
    company.address,
    company.phone && `Tel: ${company.phone}`,
    company.email && `Email: ${company.email}`,
    company.website,
    company.vatNumber && `VAT No: ${company.vatNumber}`,
  ].filter(Boolean);

  return (
    <article
      className={`mx-auto w-full max-w-[8.5in] border border-brand-espresso/10 bg-surface-white p-5 leading-snug text-brand-black sm:px-[0.62in] sm:py-[0.55in] print:max-w-none print:border-0 print:p-0 ${className}`}
    >
      <header className="grid items-start gap-4 border-b border-brand-black/20 pb-3.5 max-md:justify-items-center max-md:text-center md:grid-cols-[0.8in_1fr_1.95in] print:grid-cols-[0.8in_1fr_1.95in]">
        {logoUrl ? (
          <Image
            src={logoUrl}
            alt=""
            width={176}
            height={176}
            loading="eager"
            unoptimized={logoUrl !== COMPANY_LOGO_URL}
            className="size-[0.72in] object-contain print:[print-color-adjust:exact]"
          />
        ) : (
          <span aria-hidden />
        )}
        <div className="text-center font-bold">
          <p className="text-[16pt] leading-tight uppercase">{company.companyName}</p>
          {company.tagline && <p className="mt-2 text-[12pt] uppercase italic">({company.tagline})</p>}
          {company.registrationNumber && <p className="mt-2 text-[8pt]">RC {company.registrationNumber}</p>}
        </div>
        <address className="font-[Arial,sans-serif] text-[7.2pt] font-semibold whitespace-pre-line not-italic">
          {contactLines.join("\n")}
        </address>
      </header>
      {children}
    </article>
  );
}

type DocumentPartyProps = {
  date: string;
  name: string;
  address: string | null;
  phone: string | null;
  children?: ReactNode;
};

export function DocumentParty({ date, name, address, phone, children }: DocumentPartyProps) {
  return (
    <section className="mt-6 max-w-[4.6in]">
      <p>{formatLongDate(date)}</p>
      <p className="mt-1 font-bold">{name}</p>
      {address && <p className="whitespace-pre-line">{address}</p>}
      {phone && <p>{phone}</p>}
      {children}
    </section>
  );
}

type DocumentTitleProps = {
  title: string;
  intro: string;
  isVoided: boolean;
};

export function DocumentTitle({ title, intro, isVoided }: DocumentTitleProps) {
  return (
    <>
      <h1 className="mt-5 text-center text-[14pt] font-bold uppercase underline">{title}</h1>
      {isVoided && <p className="my-2 text-center font-bold text-status-error uppercase">Voided</p>}
      <p className="mt-1 mb-1">{intro}</p>
    </>
  );
}

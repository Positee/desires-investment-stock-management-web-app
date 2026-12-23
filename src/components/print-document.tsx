import type { ReactNode } from "react";
import Image from "next/image";
import type { CompanyDetails } from "@/lib/company";

export const documentTableClasses = "w-full border-collapse text-left text-sm tabular-nums";
export const documentCellClasses = "border border-brand-black px-2 py-1.5";
export const documentNumberCellClasses = `${documentCellClasses} text-right whitespace-nowrap`;

type PrintDocumentProps = {
  company: CompanyDetails;
  title: string;
  isVoided?: boolean;
  children: ReactNode;
};

export function PrintDocument({ company, title, isVoided = false, children }: PrintDocumentProps) {
  const contactLines = [
    company.phone && `Tel: ${company.phone}`,
    company.email && `Email: ${company.email}`,
    company.website,
    company.registrationNumber && `RC: ${company.registrationNumber}`,
    company.vatNumber && `VAT No: ${company.vatNumber}`,
  ].filter(Boolean);

  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-6 border border-brand-espresso/10 bg-surface-white p-6 text-brand-black sm:p-10 print:max-w-none print:border-0 print:p-0">
      <header className="flex flex-wrap items-start justify-between gap-6 border-b border-brand-black pb-4 print:flex-nowrap">
        <div>
          <div aria-hidden className="inline-flex flex-col items-end">
            <span className="flex items-baseline text-3xl leading-none font-bold text-brand-orange italic">
              <Image src="/brand/desires-d.png" alt="" width={111} height={66} loading="eager" className="h-7 w-auto" />
              esires
            </span>
            <span className="text-xs font-medium text-brand-orange">Investment Limited</span>
          </div>
          <p className="mt-2 text-xl font-bold">{company.companyName}</p>
          {company.tagline && <p className="text-sm font-medium">{company.tagline}</p>}
        </div>
        <address className="max-w-xs text-xs whitespace-pre-line not-italic">
          {[company.address, ...contactLines].filter(Boolean).join("\n")}
        </address>
      </header>
      <h1 className="text-center text-lg font-bold uppercase">{title}</h1>
      {isVoided && <p className="text-center text-lg font-bold text-status-error uppercase">Voided</p>}
      {children}
    </article>
  );
}

type DocumentPartyProps = {
  label: string;
  date: string;
  name: string;
  address: string | null;
  phone: string | null;
};

export function DocumentParty({ label, date, name, address, phone }: DocumentPartyProps) {
  return (
    <div className="flex items-start justify-between gap-6 text-sm">
      <div>
        <p>{label}</p>
        <p className="font-bold">{name}</p>
        {address && <p className="whitespace-pre-line">{address}</p>}
        {phone && <p>{phone}</p>}
      </div>
      <p className="whitespace-nowrap">{date}</p>
    </div>
  );
}

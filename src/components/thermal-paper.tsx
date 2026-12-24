"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { ThermalPaperSize } from "@/lib/receipts";

const PIXELS_PER_MM = 96 / 25.4;

const PAPERS: Record<ThermalPaperSize, { widthMm: number; className: string }> = {
  "80mm": { widthMm: 80, className: "w-[80mm] px-[4mm] text-[9pt]" },
  "58mm": { widthMm: 58, className: "w-[58mm] px-[4mm] text-[8pt]" },
};

export function ThermalPaper({ size, children }: { size: ThermalPaperSize; children: ReactNode }) {
  const paperRef = useRef<HTMLElement>(null);
  const pageStyleRef = useRef<HTMLStyleElement>(null);
  const { widthMm, className } = PAPERS[size];

  useEffect(() => {
    function fitPageToReceipt() {
      if (!paperRef.current || !pageStyleRef.current) return;
      const heightMm = Math.ceil(paperRef.current.offsetHeight / PIXELS_PER_MM) + 2;
      pageStyleRef.current.textContent = `@page { size: ${widthMm}mm ${Math.max(heightMm, widthMm)}mm; margin: 0; }`;
    }

    fitPageToReceipt();
    window.addEventListener("beforeprint", fitPageToReceipt);
    return () => window.removeEventListener("beforeprint", fitPageToReceipt);
  }, [widthMm]);

  return (
    <>
      <style ref={pageStyleRef} />
      <article
        ref={paperRef}
        className={`mx-auto border border-brand-espresso/10 bg-surface-white py-[4mm] font-[Arial,sans-serif] leading-snug text-brand-black print:mx-0 print:border-0 ${className}`}
      >
        {children}
      </article>
    </>
  );
}

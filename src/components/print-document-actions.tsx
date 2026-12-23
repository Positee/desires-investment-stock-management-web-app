"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintDocumentActions({ backHref, backLabel = "Back", disabled = false }: { backHref: string; backLabel?: string; disabled?: boolean }) {
  function printDocument() {
    document.documentElement.classList.add("print-document");
    const clear = () => document.documentElement.classList.remove("print-document");
    window.addEventListener("afterprint", clear, { once: true });
    window.print();
    window.setTimeout(clear, 60_000);
  }

  return <div className="flex flex-wrap gap-3" data-print-hide>
    <Button type="button" variant="secondary" onClick={printDocument} disabled={disabled}>
      <Printer className="size-5" aria-hidden />Print / Save PDF
    </Button>
    <a href={backHref} className="inline-flex h-12 items-center justify-center rounded-full px-5 text-sm font-medium text-brand-brown hover:bg-brand-espresso/5">{backLabel}</a>
  </div>;
}

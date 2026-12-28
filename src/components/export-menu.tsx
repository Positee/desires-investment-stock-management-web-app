"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Download, FileSpreadsheet, FileText, Printer, Table } from "lucide-react";
import { Button } from "@/components/ui/button";
import { exportUrl, type ExportFormat } from "@/lib/exports";

const PANEL_WIDTH = 256;
const itemClasses =
  "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors hover:bg-surface-cream focus-visible:outline-2 focus-visible:outline-brand-orange";

type ExportMenuProps = {
  path: string;
  query?: Record<string, string>;
  printNote?: string;
  /** Which file downloads to show; defaults to Excel and CSV. */
  formats?: readonly ExportFormat[];
  /** Combine "Download PDF" and "Print" into one "PDF / Print" item. */
  compactPdf?: boolean;
};

export function ExportMenu({
  path,
  query = {},
  printNote,
  formats = ["xlsx", "csv"],
  compactPdf = false,
}: ExportMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isAlignedRight, setIsAlignedRight] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const closeOutside = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  function toggle() {
    const right = buttonRef.current?.getBoundingClientRect().right ?? PANEL_WIDTH;
    setIsAlignedRight(right > PANEL_WIDTH);
    setIsOpen(!isOpen);
  }

  function print() {
    setIsOpen(false);
    window.print();
  }

  return (
    <div ref={containerRef} className="relative print:hidden">
      <Button ref={buttonRef} variant="secondary" aria-expanded={isOpen} aria-controls={panelId} onClick={toggle}>
        <Download className="size-5" aria-hidden />
        Export
        <ChevronDown className="size-4" aria-hidden />
      </Button>
      <div
        id={panelId}
        hidden={!isOpen}
        className={`absolute top-full z-20 mt-2 w-64 rounded-2xl border border-brand-espresso/10 bg-surface-white p-1.5 text-brand-espresso shadow-lg ${isAlignedRight ? "right-0" : "left-0"}`}
      >
        {compactPdf ? (
          <button type="button" onClick={print} className={itemClasses}>
            <Printer className="size-4 shrink-0 text-brand-brown" aria-hidden />
            <span>
              PDF / Print
              <span className="block text-xs font-normal text-brand-brown">
                Choose “Save as PDF” in the print window{printNote && `. ${printNote}`}
              </span>
            </span>
          </button>
        ) : (
          <>
            <button type="button" onClick={print} className={itemClasses}>
              <FileText className="size-4 shrink-0 text-brand-brown" aria-hidden />
              <span>
                Download PDF
                <span className="block text-xs font-normal text-brand-brown">
                  Choose “Save as PDF” in the print window{printNote && `. ${printNote}`}
                </span>
              </span>
            </button>
            <button type="button" onClick={print} className={itemClasses}>
              <Printer className="size-4 shrink-0 text-brand-brown" aria-hidden />
              <span>
                Print
                {printNote && <span className="block text-xs font-normal text-brand-brown">{printNote}</span>}
              </span>
            </button>
          </>
        )}
        {formats.includes("xlsx") && (
          <a href={exportUrl(path, query, "xlsx")} download onClick={() => setIsOpen(false)} className={itemClasses}>
            <FileSpreadsheet className="size-4 shrink-0 text-brand-brown" aria-hidden />
            Export Excel
          </a>
        )}
        {formats.includes("csv") && (
          <a href={exportUrl(path, query, "csv")} download onClick={() => setIsOpen(false)} className={itemClasses}>
            <Table className="size-4 shrink-0 text-brand-brown" aria-hidden />
            Export CSV
          </a>
        )}
      </div>
    </div>
  );
}

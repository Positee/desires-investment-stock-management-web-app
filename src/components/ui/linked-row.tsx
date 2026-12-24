"use client";

import { useRouter } from "next/navigation";
import type { MouseEvent, ReactNode } from "react";
import { tableRowClasses } from "./table-styles";

type LinkedRowProps = {
  href: string;
  children: ReactNode;
};

export function LinkedRow({ href, children }: LinkedRowProps) {
  const router = useRouter();

  function openRecord(event: MouseEvent<HTMLTableRowElement>) {
    if (event.target instanceof Element && event.target.closest("a, button, dialog, [data-row-actions]")) return;
    if (window.getSelection()?.toString()) return;
    router.push(href);
  }

  return (
    <tr onClick={openRecord} className={`${tableRowClasses} cursor-pointer transition-colors hover:bg-surface-cream`}>
      {children}
    </tr>
  );
}

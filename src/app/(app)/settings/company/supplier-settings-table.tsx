"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Circle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  cellClasses,
  headerCellClasses,
  numberCellClasses,
  primaryCellClasses,
  rowLinkClasses,
  tableBodyClasses,
  tableClasses,
  tableHeadClasses,
  tableRowClasses,
  tableWrapperClasses,
} from "@/components/ui/table-styles";
import { saveDefaultSupplier } from "./actions";

type SupplierSettingsTableProps = {
  suppliers: {
    id: number;
    name: string;
    phone: string | null;
    email: string | null;
    logoUpdatedAt: Date | null;
    purchaseCount: number;
  }[];
  defaultSupplierId: number | null;
  isSearching: boolean;
};

export function SupplierSettingsTable({ suppliers, defaultSupplierId, isSearching }: SupplierSettingsTableProps) {
  const [savingId, setSavingId] = useState<number | "none" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function chooseSupplier(supplierId: number | null) {
    setSavingId(supplierId ?? "none");
    setError(null);
    try {
      const result = await saveDefaultSupplier(supplierId);
      if (!result.ok) setError(result.error);
    } catch {
      setError("The default supplier wasn't saved. Check your connection and try again.");
    } finally {
      setSavingId(null);
    }
  }

  if (suppliers.length === 0) {
    return (
      <p className="rounded-3xl border border-brand-espresso/10 bg-surface-white p-6 text-center text-brand-brown">
        {isSearching ? "No suppliers match this search." : "No suppliers yet. Add one on the Suppliers page."}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {error && (
        <p role="alert" className="rounded-2xl bg-status-error/10 px-5 py-3 text-sm text-status-error">
          {error}
        </p>
      )}
      <div className={tableWrapperClasses}>
        <table className={`${tableClasses} md:min-w-2xl`}>
          <thead className={tableHeadClasses}>
            <tr>
              <th scope="col" className={headerCellClasses}>Supplier</th>
              <th scope="col" className={headerCellClasses}>Phone</th>
              <th scope="col" className={headerCellClasses}>Email</th>
              <th scope="col" className={headerCellClasses}>Price-list logo</th>
              <th scope="col" className={`${headerCellClasses} text-right`}>Purchases</th>
              <th scope="col" className={`${headerCellClasses} text-right`}>Default for new purchases</th>
            </tr>
          </thead>
          <tbody className={tableBodyClasses}>
            {suppliers.map((supplier) => {
              const isDefault = supplier.id === defaultSupplierId;
              const Icon = isDefault ? Check : Circle;
              return (
                <tr key={supplier.id} className={`${tableRowClasses} ${isDefault ? "md:bg-brand-orange/5" : ""}`}>
                  <td className={`${primaryCellClasses} font-medium`}>
                    <Link href={`/suppliers/${supplier.id}/edit`} className={rowLinkClasses}>
                      {supplier.name}
                    </Link>
                  </td>
                  <td data-label="Phone" className={`${cellClasses} whitespace-nowrap`}>{supplier.phone ?? "—"}</td>
                  <td data-label="Email" className={cellClasses}>{supplier.email ?? "—"}</td>
                  <td data-label="Price-list logo" className={`${cellClasses} md:text-brand-brown`}>
                    {supplier.logoUpdatedAt ? "Uploaded" : "Not set"}
                  </td>
                  <td data-label="Purchases" className={numberCellClasses}>{supplier.purchaseCount}</td>
                  <td className="px-4 py-3 text-right max-md:p-0 max-md:pt-1 max-md:text-left">
                    <Button
                      variant={isDefault ? "primary" : "secondary"}
                      size="small"
                      disabled={savingId !== null}
                      aria-pressed={isDefault}
                      aria-label={`${isDefault ? "Default supplier" : "Set as default"}: ${supplier.name}`}
                      onClick={() => !isDefault && chooseSupplier(supplier.id)}
                    >
                      <Icon className="size-4" aria-hidden />
                      {savingId === supplier.id ? "Saving…" : isDefault ? "Selected" : "Set as default"}
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-brand-brown">
        The selected supplier will be preselected when you record a new purchase. Click a supplier name to edit its
        details.
      </p>
      {defaultSupplierId !== null && (
        <Button
          variant="ghost"
          size="small"
          className="self-start"
          disabled={savingId !== null}
          onClick={() => chooseSupplier(null)}
        >
          {savingId === "none" ? "Saving…" : "Remove default supplier"}
        </Button>
      )}
    </div>
  );
}

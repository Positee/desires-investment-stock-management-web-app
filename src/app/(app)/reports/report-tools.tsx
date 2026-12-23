"use client";

import { useState } from "react";

export type CsvValue = string | number;
export function ReportControls({ rows }: { rows: Record<string, CsvValue>[] }) {
  const [busy, setBusy] = useState(false);
  function download() {
    setBusy(true);
    const values = rows.length ? [Object.keys(rows[0]), ...rows.map((row) => Object.values(row))] : [];
    const csv = values.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setBusy(false);
  }
  return <button type="button" onClick={download} disabled={busy || rows.length === 0}
    className="rounded-xl border border-brand-espresso/15 px-4 py-2 text-sm font-medium text-brand-espresso hover:bg-brand-espresso/5 disabled:opacity-45">
    {busy ? "Preparing…" : "Export CSV"}
  </button>;
}

export function ReportFilters({ from, to }: { from?: string; to?: string }) {
  return <form method="get" className="flex flex-wrap items-end gap-3 rounded-2xl border border-brand-espresso/10 bg-surface-white p-4">
    <label className="grid gap-1 text-xs font-medium text-brand-brown">From
      <input type="date" name="from" defaultValue={from} className="rounded-lg border border-brand-espresso/15 px-3 py-2 text-sm text-brand-espresso" />
    </label>
    <label className="grid gap-1 text-xs font-medium text-brand-brown">To
      <input type="date" name="to" defaultValue={to} className="rounded-lg border border-brand-espresso/15 px-3 py-2 text-sm text-brand-espresso" />
    </label>
    <button className="rounded-xl bg-brand-orange px-4 py-2 text-sm font-semibold text-brand-espresso hover:brightness-95">Apply dates</button>
    {(from || to) && <a href="?" className="px-2 py-2 text-sm text-brand-brown underline">Clear</a>}
  </form>;
}

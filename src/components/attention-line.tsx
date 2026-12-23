"use client";

import { useState } from "react";

export function AttentionLine() {
  const [contactName, setContactName] = useState("");

  return (
    <>
      <label className="mt-4 flex items-center gap-2 print:hidden">
        Attn:
        <input
          value={contactName}
          onChange={(event) => setContactName(event.target.value)}
          placeholder="Contact person (optional)"
          className="h-10 min-w-0 flex-1 rounded-full border border-brand-espresso/20 bg-surface-white px-4 font-sans text-base outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/30"
        />
      </label>
      {contactName.trim() && <p className="mt-4 hidden print:block">Attn: {contactName.trim()}</p>}
    </>
  );
}

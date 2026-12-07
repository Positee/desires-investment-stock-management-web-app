"use client";

import { useState } from "react";
import { Archive, ArchiveRestore } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setProductArchived } from "./actions";

type ArchiveProductButtonProps = {
  productId: number;
  productName: string;
  isArchived: boolean;
};

export function ArchiveProductButton({ productId, productName, isArchived }: ArchiveProductButtonProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggleArchived() {
    const question = isArchived
      ? `Restore ${productName}? It will show up in new sales and purchases again.`
      : `Archive ${productName}? It will be hidden from new sales and purchases. Past records keep it.`;
    if (!window.confirm(question)) return;

    setIsSaving(true);
    setError(null);
    try {
      const result = await setProductArchived(productId, !isArchived);
      if (!result.ok) setError(result.error);
    } catch {
      setError("That didn't go through. Check your connection and try again.");
    } finally {
      setIsSaving(false);
    }
  }

  const Icon = isArchived ? ArchiveRestore : Archive;

  return (
    <div className="flex flex-col items-end gap-1">
      <Button variant="secondary" onClick={toggleArchived} disabled={isSaving}>
        <Icon className="size-5" aria-hidden />
        {isArchived ? "Restore" : "Archive"}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-status-error">
          {error}
        </p>
      )}
    </div>
  );
}

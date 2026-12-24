"use client";

import { useState } from "react";
import { Archive, ArchiveRestore } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";

type ArchiveButtonProps = {
  name: string;
  isArchived: boolean;
  usedIn: string;
  isCompact?: boolean;
  setArchived: (archive: boolean) => Promise<ActionResult<null>>;
};

export function ArchiveButton({ name, isArchived, usedIn, isCompact, setArchived }: ArchiveButtonProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggleArchived() {
    const question = isArchived
      ? `Restore ${name}? It will show up in new ${usedIn} again.`
      : `Archive ${name}? It will be hidden from new ${usedIn}. Past records keep it.`;
    if (!window.confirm(question)) return;

    setIsSaving(true);
    setError(null);
    try {
      const result = await setArchived(!isArchived);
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
      <Button
        variant="secondary"
        size={isCompact ? "small" : "regular"}
        onClick={toggleArchived}
        disabled={isSaving}
      >
        <Icon className={isCompact ? "size-4" : "size-5"} aria-hidden />
        {isArchived ? "Restore" : "Archive"}
      </Button>
      {error && (
        <p role="alert" className="max-w-xs text-right text-sm text-status-error">
          {error}
        </p>
      )}
    </div>
  );
}

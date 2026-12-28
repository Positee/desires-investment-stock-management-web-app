"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteExpense } from "./actions";

type DeleteExpenseButtonProps = {
  id: number;
  label: string;
  confirmMessage: string;
};

export function DeleteExpenseButton({ id, label, confirmMessage }: DeleteExpenseButtonProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    if (busy || !window.confirm(confirmMessage)) return;
    setBusy(true);
    setError("");
    try {
      const result = await deleteExpense(id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    } catch {
      setError(`Couldn't delete ${label}. Try again.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        variant="ghost"
        onClick={handleDelete}
        disabled={busy}
        aria-label={`Delete ${label}`}
        className="h-8 gap-1.5 px-2.5 text-xs whitespace-nowrap text-brand-brown hover:bg-status-error/10 hover:text-status-error"
      >
        <Trash2 className="size-3.5" aria-hidden />
        {busy ? "Deleting…" : "Delete"}
      </Button>
      {error && (
        <p role="alert" className="max-w-44 text-right text-xs text-status-error">
          {error}
        </p>
      )}
    </div>
  );
}

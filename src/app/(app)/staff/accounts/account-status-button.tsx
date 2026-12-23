"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { setAccountDisabled } from "./actions";

type AccountStatusButtonProps = {
  accountId: string;
  accountName: string;
  isDisabled: boolean;
};

export function AccountStatusButton({ accountId, accountName, isDisabled }: AccountStatusButtonProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggleDisabled() {
    const question = isDisabled
      ? `Enable ${accountName}'s account? They will be able to sign in again.`
      : `Disable ${accountName}'s account? They will be signed out and unable to sign in.`;
    if (!window.confirm(question)) return;

    setIsSaving(true);
    setError(null);
    try {
      const result = await setAccountDisabled({ accountId, disable: !isDisabled });
      if (!result.ok) setError(result.error);
    } catch {
      setError("That didn't go through. Check your connection and try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <Button variant="secondary" className="h-9 px-4 text-sm" onClick={toggleDisabled} disabled={isSaving}>
        {isDisabled ? "Enable" : "Disable"}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-status-error">
          {error}
        </p>
      )}
    </div>
  );
}

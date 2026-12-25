"use client";

import { useState, type FormEvent } from "react";
import { ClipboardPen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import type { FieldErrors } from "@/lib/action-result";
import { BALANCE_REASON_MAX_LENGTH } from "@/lib/balances";
import { formatQuantity } from "@/lib/products";
import { DialogForm } from "../balance-dialogs";
import { editProductStock } from "./actions";

type EditStockButtonProps = {
  product: { id: number; name: string; packageType: string; stockQuantity: number };
  isCompact?: boolean;
};

export function EditStockButton({ product, isCompact }: EditStockButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [newStock, setNewStock] = useState("");
  const [reason, setReason] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function open() {
    setNewStock("");
    setReason("");
    setFieldErrors({});
    setError(null);
    setIsOpen(true);
  }

  function close() {
    if (!isSaving) setIsOpen(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    setFieldErrors({});
    setError(null);
    try {
      const result = await editProductStock(product.id, {
        expectedStock: product.stockQuantity,
        newStock,
        reason,
      });
      if (!result.ok) {
        setFieldErrors(result.fieldErrors ?? {});
        setError(result.error);
        if (!result.fieldErrors) setNewStock("");
        return;
      }
      setIsOpen(false);
    } catch {
      setError("We couldn't confirm the stock was saved. Refresh the page and check before trying again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <Button variant="secondary" size={isCompact ? "small" : "regular"} onClick={open}>
        {!isCompact && <ClipboardPen className="size-5" aria-hidden />}
        Edit stock
      </Button>
      <Modal title={`Edit stock: ${product.name}`} isOpen={isOpen} onClose={close}>
        <DialogForm onSubmit={submit} onCancel={close} isSaving={isSaving} error={error} submitLabel="Save stock">
          <p>
            The app shows <strong>{formatQuantity(product.stockQuantity, product.packageType)}</strong>. Enter how many
            there really are. To add stock you bought, record a purchase instead.
          </p>
          <TextField
            id={`stock-${product.id}`}
            label="Correct stock"
            inputMode="numeric"
            value={newStock}
            onChange={(event) => setNewStock(event.target.value)}
            error={fieldErrors.newStock}
            disabled={isSaving}
            autoFocus
          />
          <TextAreaField
            id={`stock-reason-${product.id}`}
            label="Reason"
            maxLength={BALANCE_REASON_MAX_LENGTH}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            error={fieldErrors.reason}
            disabled={isSaving}
            hint="For example: first stock count, damaged, or counted wrong. It shows in the audit log."
          />
        </DialogForm>
      </Modal>
    </>
  );
}

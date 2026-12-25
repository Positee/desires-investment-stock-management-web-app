"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Banknote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { MoneyField } from "@/components/ui/money-field";
import { TextAreaField } from "@/components/ui/text-area-field";
import type { ActionResult } from "@/lib/action-result";
import { BALANCE_REASON_MAX_LENGTH, splitBalance } from "@/lib/balances";
import { formatKobo, formatNairaInput, parseNairaToKobo } from "@/lib/money";
import type { PaymentInput } from "@/lib/validation";

type DialogFormProps = {
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
  isSaving: boolean;
  error: string | null;
  submitLabel: string;
  children: ReactNode;
};

export function DialogForm({ onSubmit, onCancel, isSaving, error, submitLabel, children }: DialogFormProps) {
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      {children}
      {error && (
        <p role="alert" className="rounded-2xl bg-status-error/10 px-5 py-3 text-sm text-status-error">
          {error}
        </p>
      )}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}

type RecordPaymentButtonProps = {
  amountDueKobo: number;
  creditLabel: string;
  isCompact?: boolean;
  recordPayment: (input: PaymentInput) => Promise<ActionResult<null>>;
};

export function RecordPaymentButton({ amountDueKobo, creditLabel, isCompact, recordPayment }: RecordPaymentButtonProps) {
  const router = useRouter();
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [amountError, setAmountError] = useState<string>();
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isAwaitingRetry, setIsAwaitingRetry] = useState(false);
  const [wasRefused, setWasRefused] = useState(false);

  const amountKobo = parseNairaToKobo(amount);
  const { amountDueKobo: remainingKobo, creditKobo } = splitBalance(amountDueKobo, amountKobo ?? 0);

  function open() {
    setIdempotencyKey(crypto.randomUUID());
    setAmount("");
    setAmountError(undefined);
    setError(null);
    setWasRefused(false);
  }

  function close() {
    if (isSaving) return;
    if (isAwaitingRetry) {
      if (!window.confirm("This payment wasn't confirmed. Check the payment list before recording it again.")) return;
      setIsAwaitingRetry(false);
    }
    if (isAwaitingRetry || wasRefused) router.refresh();
    setIdempotencyKey(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving || !idempotencyKey) return;
    setIsSaving(true);
    setError(null);
    setAmountError(undefined);
    try {
      const result = await recordPayment({ idempotencyKey, expectedAmountDueKobo: amountDueKobo, amount });
      setIsAwaitingRetry(false);
      if (!result.ok) {
        setError(result.error);
        setAmountError(result.fieldErrors?.amount);
        setWasRefused(true);
        return;
      }
      setIdempotencyKey(null);
    } catch {
      setIsAwaitingRetry(true);
      setError("We couldn't reach the server, so the payment wasn't confirmed. Press Record payment again. It won't be recorded twice, and the amount is locked so the retry matches.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <Button onClick={open} size={isCompact ? "small" : "regular"}>
        {!isCompact && <Banknote className="size-5" aria-hidden />}
        Record payment
      </Button>
      <Modal title="Record payment" isOpen={idempotencyKey !== null} onClose={close}>
        <DialogForm
          onSubmit={submit}
          onCancel={close}
          isSaving={isSaving}
          error={error}
          submitLabel="Record payment"
        >
          <MoneyField
            id="payment-amount"
            label="Amount paid"
            value={amount}
            onValueChange={(value) => {
              setAmount(value);
              setAmountError(undefined);
            }}
            error={amountError}
            disabled={isSaving || isAwaitingRetry}
            autoFocus
            hint={
              <button
                type="button"
                disabled={isSaving || isAwaitingRetry}
                onClick={() => setAmount(formatNairaInput(amountDueKobo))}
                className="font-medium text-brand-brown underline-offset-4 hover:underline"
              >
                Pay the full {formatKobo(amountDueKobo)}
              </button>
            }
          />
          <dl className="flex flex-col gap-2 rounded-3xl bg-surface-cream p-5 text-sm">
            <div className="flex justify-between">
              <dt className="text-brand-brown">Due now</dt>
              <dd className="tabular-nums">{formatKobo(amountDueKobo)}</dd>
            </div>
            <div className="flex justify-between text-base font-medium">
              <dt>Due after this payment</dt>
              <dd className="tabular-nums">{formatKobo(remainingKobo)}</dd>
            </div>
            {creditKobo > 0 && (
              <div className="flex justify-between font-medium text-status-warning">
                <dt>{creditLabel}</dt>
                <dd className="tabular-nums">{formatKobo(creditKobo)}</dd>
              </div>
            )}
          </dl>
        </DialogForm>
      </Modal>
    </>
  );
}

type ReasonDialogButtonProps = {
  title: string;
  description: string;
  reasonHint: string;
  isCompact?: boolean;
  submit: (reason: string) => Promise<ActionResult<null>>;
};

export function ReasonDialogButton({ title, description, reasonHint, isCompact, submit }: ReasonDialogButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function open() {
    setReason("");
    setError(null);
    setIsOpen(true);
  }

  function close() {
    if (!isSaving) setIsOpen(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    setError(null);
    try {
      const result = await submit(reason);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setIsOpen(false);
    } catch {
      setError("We couldn't confirm that went through. Refresh the page and check before trying again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <Button variant="secondary" size={isCompact ? "small" : "regular"} onClick={open}>
        {title}
      </Button>
      <Modal title={title} isOpen={isOpen} onClose={close}>
        <DialogForm onSubmit={handleSubmit} onCancel={close} isSaving={isSaving} error={error} submitLabel={title}>
          <p>{description}</p>
          <TextAreaField
            id="balance-reason"
            label="Reason"
            maxLength={BALANCE_REASON_MAX_LENGTH}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            hint={reasonHint}
          />
        </DialogForm>
      </Modal>
    </>
  );
}

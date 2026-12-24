"use client";

import { useCallback, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CircleCheck, Printer } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { formatKobo } from "@/lib/money";

export type SavedRecord = {
  reference: string;
  totalKobo: number;
  amountDueKobo: number;
  creditKobo: number;
  printLinks?: { label: string; href: string }[];
};

export type CloseGuard = () => boolean;

type RecordFormProps = {
  onSaved: (record: SavedRecord) => void;
  onCancel: () => void;
  registerCloseGuard: (guard: CloseGuard) => void;
};

type RecordDialogProps = {
  openPath: string;
  closePath: string;
  title: string;
  savedTitle: string;
  againLabel: string;
  renderForm: (props: RecordFormProps) => ReactNode;
};

export function RecordDialog({
  openPath,
  closePath,
  title,
  savedTitle,
  againLabel,
  renderForm,
}: RecordDialogProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [formKey, setFormKey] = useState(0);
  const [savedRecord, setSavedRecord] = useState<SavedRecord | null>(null);
  const [closeGuard, setCloseGuard] = useState<CloseGuard>(() => () => true);
  const registerCloseGuard = useCallback((guard: CloseGuard) => {
    setCloseGuard(() => guard);
  }, []);

  function close() {
    if (!savedRecord && !closeGuard()) return;
    setSavedRecord(null);
    router.push(closePath);
  }

  return (
    <Modal title={savedRecord ? savedTitle : title} isOpen={pathname === openPath} onClose={close}>
      {savedRecord ? (
        <div className="flex flex-col items-center gap-6 py-6 text-center">
          <CircleCheck className="size-14 text-status-success" aria-hidden />
          <div>
            <p className="font-heading text-2xl">{savedRecord.reference}</p>
            <p className="mt-2 text-brand-brown">Total {formatKobo(savedRecord.totalKobo)}</p>
            {savedRecord.amountDueKobo > 0 && (
              <p className="mt-1 font-medium text-brand-brown">
                {formatKobo(savedRecord.amountDueKobo)} on credit
              </p>
            )}
            {savedRecord.creditKobo > 0 && (
              <p className="mt-1 font-medium text-status-warning">Overpaid by {formatKobo(savedRecord.creditKobo)}</p>
            )}
          </div>
          {savedRecord.printLinks && (
            <div className="flex flex-col gap-3 sm:flex-row">
              {savedRecord.printLinks.map((link) => (
                <ButtonLink key={link.href} href={link.href} target="_blank" prefetch={false} variant="secondary">
                  <Printer className="size-5" aria-hidden />
                  {link.label}
                </ButtonLink>
              ))}
            </div>
          )}
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button variant="secondary" onClick={close}>
              Done
            </Button>
            <Button
              onClick={() => {
                setSavedRecord(null);
                setFormKey((key) => key + 1);
              }}
            >
              {againLabel}
            </Button>
          </div>
        </div>
      ) : (
        <div key={formKey}>
          {renderForm({ onSaved: setSavedRecord, onCancel: close, registerCloseGuard })}
        </div>
      )}
    </Modal>
  );
}

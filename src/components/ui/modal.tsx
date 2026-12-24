"use client";

import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

type ModalProps = {
  title: string;
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
};

export function Modal({ title, isOpen, onClose, children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !isOpen) return;
    dialog.showModal();
    return () => dialog.close();
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-3xl rounded-3xl bg-surface-white p-0 text-left text-base whitespace-normal text-brand-espresso shadow-2xl [--field-surface:var(--color-surface-white)] backdrop:bg-brand-black/50"
    >
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-brand-espresso/10 bg-surface-white px-6 py-4 sm:px-8">
        <h2 id={titleId} className="font-heading text-2xl">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="rounded-full p-2 text-brand-espresso/70 transition-colors hover:bg-brand-espresso/5 hover:text-brand-espresso focus-visible:outline-2 focus-visible:outline-brand-orange"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>
      {isOpen && <div className="px-6 py-6 sm:px-8">{children}</div>}
    </dialog>
  );
}

"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export type SavedFormControls = {
  isSaving: boolean;
  setIsSaving: (isSaving: boolean) => void;
  openAfterSave: (href: string) => void;
};

export function useSavedForm({ resetOnOpen }: { resetOnOpen: boolean }) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [saveCount, setSaveCount] = useState(0);
  const isShown = useRef(false);
  const isSaved = useRef(false);

  function resetForm() {
    isSaved.current = false;
    setIsSaving(false);
    setSaveCount((current) => current + 1);
  }

  useLayoutEffect(() => {
    isShown.current = true;
    return () => {
      isShown.current = false;
      if (isSaved.current) resetForm();
    };
  }, []);

  function openAfterSave(href: string) {
    if (isShown.current) {
      isSaved.current = true;
      router.push(href);
    } else {
      resetForm();
    }
    router.refresh();
  }

  const controls: SavedFormControls = { isSaving, setIsSaving, openAfterSave };
  return { formKey: resetOnOpen ? `${router.bfcacheId}-${saveCount}` : saveCount, controls };
}

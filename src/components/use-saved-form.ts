"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export type SavedFormControls = {
  isSaving: boolean;
  setIsSaving: (isSaving: boolean) => void;
  openAfterSave: (href: string) => void;
};

type SaveStatus = "idle" | "saving" | "saved" | "failedWhileAway";

export function useSavedForm({ resetOnOpen }: { resetOnOpen: boolean }) {
  const { bfcacheId, push, refresh } = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [openedId, setOpenedId] = useState(bfcacheId);
  const [saveCount, setSaveCount] = useState(0);
  const isShown = useRef(false);
  const saveStatus = useRef<SaveStatus>("idle");

  function resetForm() {
    saveStatus.current = "idle";
    setIsSaving(false);
    setSaveCount((current) => current + 1);
  }

  useLayoutEffect(() => {
    isShown.current = true;
    if (saveStatus.current === "idle") setOpenedId(bfcacheId);
    if (saveStatus.current === "failedWhileAway") saveStatus.current = "idle";
    return () => {
      isShown.current = false;
      if (saveStatus.current === "saved") resetForm();
    };
  }, [bfcacheId]);

  function changeSaving(nextIsSaving: boolean) {
    if (nextIsSaving) saveStatus.current = "saving";
    else saveStatus.current = isShown.current ? "idle" : "failedWhileAway";
    setIsSaving(nextIsSaving);
  }

  function openAfterSave(href: string) {
    if (isShown.current) {
      saveStatus.current = "saved";
      push(href);
    } else {
      resetForm();
    }
    refresh();
  }

  const controls: SavedFormControls = { isSaving, setIsSaving: changeSaving, openAfterSave };
  return { formKey: resetOnOpen ? `${openedId}-${saveCount}` : saveCount, controls };
}

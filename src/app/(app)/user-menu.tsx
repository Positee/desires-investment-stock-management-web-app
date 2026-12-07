"use client";

import { ChevronDown, LogOut } from "lucide-react";
import { authClient } from "@/lib/auth-client";

type UserMenuProps = {
  userName: string;
  userEmail: string;
  roleLabel: string;
};

const panelId = "user-menu-panel";

export function UserMenu({ userName, userEmail, roleLabel }: UserMenuProps) {
  const initials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((namePart) => namePart[0].toUpperCase())
    .join("");

  async function handleSignOut() {
    await authClient.signOut();
    window.location.reload();
  }

  return (
    <>
      <button
        type="button"
        popoverTarget={panelId}
        aria-label={`Account menu for ${userName}`}
        className="flex items-center gap-3 rounded-full py-1 pr-2 pl-1 text-brand-espresso transition-colors hover:bg-brand-espresso/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange"
      >
        <span
          aria-hidden
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-tan text-sm font-bold text-brand-black"
        >
          {initials}
        </span>
        <span className="hidden text-left sm:block">
          <span className="block text-sm leading-tight font-medium">{userName}</span>
          <span className="block text-xs text-brand-brown">{roleLabel}</span>
        </span>
        <ChevronDown className="hidden size-4 text-brand-brown sm:block" aria-hidden />
      </button>

      <div
        id={panelId}
        popover="auto"
        className="inset-auto top-18 right-4 m-0 w-64 max-w-[calc(100vw-2rem)] rounded-md border border-brand-espresso/10 bg-surface-white p-0 text-brand-espresso shadow-lg lg:right-10"
      >
        <div className="border-b border-brand-espresso/10 px-4 py-3">
          <p className="truncate font-medium">{userName}</p>
          <p className="truncate text-sm text-brand-brown">{userEmail}</p>
          <p className="mt-2 inline-block rounded-full bg-surface-cream px-2 py-0.5 text-xs font-medium">
            {roleLabel}
          </p>
        </div>
        <div className="p-2">
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors hover:bg-surface-cream focus-visible:outline-2 focus-visible:outline-brand-orange"
          >
            <LogOut className="size-4" aria-hidden />
            Sign out
          </button>
        </div>
      </div>
    </>
  );
}

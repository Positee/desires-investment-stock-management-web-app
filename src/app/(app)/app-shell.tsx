"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { mainNavItems, superAdminNavItems, type NavItem, type NavLink } from "./navigation";
import { NotificationsButton } from "./notifications-button";
import { UserMenu } from "./user-menu";

type AppShellProps = {
  userName: string;
  userEmail: string;
  roleLabel: string;
  isSuperAdmin: boolean;
  children: ReactNode;
};

type SidebarContentProps = {
  isSuperAdmin: boolean;
  isCollapsed: boolean;
  onNavigate?: () => void;
  onClose?: () => void;
  onToggleCollapse?: () => void;
};

const collapsedStorageKey = "sidebar-collapsed";
const collapseListeners = new Set<() => void>();

function subscribeToCollapse(listener: () => void) {
  collapseListeners.add(listener);
  return () => collapseListeners.delete(listener);
}

function readIsCollapsed() {
  return localStorage.getItem(collapsedStorageKey) === "true";
}

function saveIsCollapsed(isCollapsed: boolean) {
  localStorage.setItem(collapsedStorageKey, String(isCollapsed));
  collapseListeners.forEach((listener) => listener());
}

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange";

export function AppShell({
  userName,
  userEmail,
  roleLabel,
  isSuperAdmin,
  children,
}: AppShellProps) {
  const isCollapsed = useSyncExternalStore(subscribeToCollapse, readIsCollapsed, () => false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsMobileMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isMobileMenuOpen]);

  return (
    <>
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            aria-hidden
            onClick={closeMobileMenu}
            className="absolute inset-0 bg-brand-black/50"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Main menu"
            className="absolute inset-y-0 left-0 w-72 max-w-[85vw]"
          >
            <SidebarContent
              isSuperAdmin={isSuperAdmin}
              isCollapsed={false}
              onNavigate={closeMobileMenu}
              onClose={closeMobileMenu}
            />
          </div>
        </div>
      )}

      <aside
        className={`sticky top-0 hidden h-dvh shrink-0 transition-[width] duration-200 lg:block print:hidden ${isCollapsed ? "w-20" : "w-64"}`}
      >
        <SidebarContent
          isSuperAdmin={isSuperAdmin}
          isCollapsed={isCollapsed}
          onToggleCollapse={() => saveIsCollapsed(!isCollapsed)}
        />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-brand-espresso/10 bg-surface-cream px-4 lg:px-10 print:hidden">
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={isMobileMenuOpen}
            className={`rounded-md p-2 text-brand-espresso lg:hidden ${focusRing}`}
          >
            <Menu className="size-6" aria-hidden />
          </button>
          <div className="sm:hidden">
            <CompanyLogo isCollapsed />
          </div>
          <div className="hidden sm:block lg:hidden">
            <CompanyLogo isCollapsed={false} textColor="text-brand-espresso" />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <NotificationsButton />
            <span aria-hidden className="h-6 w-px bg-brand-espresso/10" />
            <UserMenu userName={userName} userEmail={userEmail} roleLabel={roleLabel} />
          </div>
        </header>
        <main className="flex-1">
          <div className="mx-auto max-w-[90rem] px-4 py-6 sm:px-6 lg:px-8 lg:py-8 print:max-w-none print:p-0">{children}</div>
        </main>
      </div>
    </>
  );
}

function SidebarContent({
  isSuperAdmin,
  isCollapsed,
  onNavigate,
  onClose,
  onToggleCollapse,
}: SidebarContentProps) {
  const CollapseIcon = isCollapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <div className="flex h-full flex-col bg-brand-espresso text-surface-cream">
      <div
        className={`flex h-16 shrink-0 items-center px-4 ${isCollapsed ? "justify-center" : "justify-between"}`}
      >
        <CompanyLogo isCollapsed={isCollapsed} onNavigate={onNavigate} />
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            autoFocus
            className={`rounded-md p-2 text-surface-cream/75 hover:text-surface-cream ${focusRing}`}
          >
            <X className="size-5" aria-hidden />
          </button>
        )}
      </div>

      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-4">
        <NavList items={mainNavItems} isCollapsed={isCollapsed} onNavigate={onNavigate} />
        {isSuperAdmin && (
          <>
            {isCollapsed ? (
              <hr className="mx-3 my-4 border-surface-cream/15" />
            ) : (
              <p className="mt-8 mb-2 px-3 font-heading text-xs tracking-[0.15em] text-surface-cream/50 uppercase">
                Management
              </p>
            )}
            <NavList
              items={superAdminNavItems}
              isCollapsed={isCollapsed}
              onNavigate={onNavigate}
            />
          </>
        )}
      </nav>

      {onToggleCollapse && (
        <div className="shrink-0 border-t border-surface-cream/10 p-3">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? "Expand menu" : "Collapse menu"}
            title={isCollapsed ? "Expand menu" : undefined}
            className={`flex h-10 w-full items-center gap-3 rounded-md px-3 text-sm text-surface-cream/75 transition-colors hover:bg-surface-cream/5 hover:text-surface-cream ${isCollapsed ? "justify-center" : ""} ${focusRing}`}
          >
            <CollapseIcon className="size-5 shrink-0" aria-hidden />
            {!isCollapsed && "Collapse"}
          </button>
        </div>
      )}
    </div>
  );
}

function matchesPath(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

function findActiveHref(pathname: string, links: NavLink[]) {
  return links
    .filter((link) => matchesPath(pathname, link.href))
    .reduce<string | undefined>(
      (longest, link) => (!longest || link.href.length > longest.length ? link.href : longest),
      undefined,
    );
}

const navRowBase = `flex h-11 items-center gap-3 rounded-md px-3 text-sm transition-colors ${focusRing}`;
const navRowActive = "bg-brand-orange font-medium text-brand-black";
const navRowIdle = "text-surface-cream/75 hover:bg-surface-cream/5 hover:text-surface-cream";

function NavList({
  items,
  isCollapsed,
  onNavigate,
}: {
  items: NavItem[];
  isCollapsed: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const [openGroupOverrides, setOpenGroupOverrides] = useState<Record<string, boolean>>({});

  return (
    <ul className="flex flex-col gap-1">
      {items.map((item) => {
        const Icon = item.icon;

        if (!item.children) {
          const isActive = matchesPath(pathname, item.href);
          return (
            <li key={item.label}>
              <Link
                href={item.href}
                onClick={onNavigate}
                aria-current={isActive ? "page" : undefined}
                title={isCollapsed ? item.label : undefined}
                className={`${navRowBase} ${isCollapsed ? "justify-center" : ""} ${isActive ? navRowActive : navRowIdle}`}
              >
                <Icon className="size-5 shrink-0" aria-hidden />
                {isCollapsed ? <span className="sr-only">{item.label}</span> : item.label}
              </Link>
            </li>
          );
        }

        const activeChildHref = findActiveHref(pathname, item.children);

        if (isCollapsed) {
          return (
            <li key={item.label}>
              <Link
                href={item.children[0].href}
                title={item.label}
                className={`${navRowBase} justify-center ${activeChildHref ? navRowActive : navRowIdle}`}
              >
                <Icon className="size-5 shrink-0" aria-hidden />
                <span className="sr-only">{item.label}</span>
              </Link>
            </li>
          );
        }

        const isOpen = openGroupOverrides[item.label] ?? Boolean(activeChildHref);
        const groupId = `nav-group-${item.label.toLowerCase().replaceAll(" ", "-")}`;

        return (
          <li key={item.label}>
            <button
              type="button"
              onClick={() =>
                setOpenGroupOverrides((overrides) => ({ ...overrides, [item.label]: !isOpen }))
              }
              aria-expanded={isOpen}
              aria-controls={groupId}
              className={`${navRowBase} w-full ${activeChildHref ? "font-medium text-surface-cream" : navRowIdle} hover:bg-surface-cream/5`}
            >
              <Icon className="size-5 shrink-0" aria-hidden />
              {item.label}
              <ChevronRight
                className={`ml-auto size-4 shrink-0 opacity-60 transition-transform duration-200 motion-reduce:transition-none ${isOpen ? "rotate-90" : ""}`}
                aria-hidden
              />
            </button>
            <div
              id={groupId}
              inert={!isOpen}
              className={`grid transition-[grid-template-rows] duration-200 motion-reduce:transition-none ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
            >
              <div className="overflow-hidden">
                <ul className="relative flex flex-col gap-1 py-1 pl-8">
                  <li
                    aria-hidden
                    className="pointer-events-none absolute inset-y-1 left-5.5 w-px bg-surface-cream/15"
                  />
                  {item.children.map((child) => {
                    const isActive = child.href === activeChildHref;
                    return (
                      <li key={child.href}>
                        <Link
                          href={child.href}
                          onClick={onNavigate}
                          aria-current={isActive ? "page" : undefined}
                          className={`flex h-9 items-center rounded-md px-3 text-sm transition-colors ${focusRing} ${isActive ? navRowActive : navRowIdle}`}
                        >
                          {child.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function CompanyLogo({
  isCollapsed,
  textColor = "text-surface-cream",
  onNavigate,
}: {
  isCollapsed: boolean;
  textColor?: string;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href="/"
      onClick={onNavigate}
      aria-label="Desires Investment Limited, go to dashboard"
      className={`flex items-center gap-1 rounded-md ${focusRing}`}
    >
      <Image
        src="/brand/desires-mark.png"
        alt=""
        width={176}
        height={176}
        className="size-9 shrink-0"
      />
      {!isCollapsed && (
        <span className={`text-[15px] font-medium whitespace-nowrap ${textColor}`}>
          esires Investment Limited
        </span>
      )}
    </Link>
  );
}

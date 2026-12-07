export const fieldLabelClasses =
  "pointer-events-none absolute -top-2.5 left-4 z-10 bg-(--field-surface) px-1 text-xs font-medium text-brand-brown";

export function fieldControlClasses({ hasError }: { hasError: boolean }) {
  const stateClasses = hasError
    ? "border-status-error focus:border-status-error focus:ring-status-error/20"
    : "border-brand-espresso/20 hover:border-brand-espresso/40 focus:border-brand-orange focus:ring-brand-orange/25";

  return `h-14 w-full rounded-full border bg-transparent px-5 text-base text-brand-espresso placeholder:text-brand-espresso/40 transition-colors focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:border-transparent disabled:bg-brand-espresso/5 disabled:text-brand-espresso/50 ${stateClasses}`;
}

export const fieldErrorClasses = "mt-1.5 px-5 text-sm text-status-error";
export const fieldHintClasses = "mt-1.5 px-5 text-sm text-brand-brown";

export const tableWrapperClasses =
  "overflow-x-auto rounded-3xl border border-brand-espresso/10 bg-surface-white";
export const tableHeadClasses = "border-b border-brand-espresso/10";
export const tableBodyClasses = "divide-y divide-brand-espresso/5";
export const headerCellClasses =
  "px-4 py-3 font-heading text-xs tracking-[0.12em] text-brand-brown uppercase";
export const cellClasses = "px-4 py-3";
export const numberCellClasses = "px-4 py-3 text-right tabular-nums";
export const amountDueCellClasses = (amountDueKobo: number) =>
  `${numberCellClasses} ${amountDueKobo > 0 ? "font-medium text-brand-brown" : "text-brand-espresso/40"}`;
export const rowLinkClasses =
  "rounded-md hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange";

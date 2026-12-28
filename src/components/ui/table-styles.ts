const labelledCardCellClasses =
  "max-md:flex max-md:items-baseline max-md:justify-between max-md:gap-4 max-md:p-0 max-md:before:shrink-0 max-md:before:font-normal max-md:before:text-brand-brown max-md:before:content-[attr(data-label)]";

export const tableWrapperClasses =
  "md:overflow-x-auto md:rounded-3xl md:border md:border-brand-espresso/10 md:bg-surface-white md:shadow-[0_1px_2px_rgb(66_31_5/0.04)]";
export const tableClasses = "w-full text-left text-sm max-md:block";
export const denseTableClasses = "md:[&_td]:px-3 md:[&_th]:px-3";
export const tableHeadClasses = "border-b border-brand-espresso/10 bg-surface-cream/70 max-md:hidden";
export const tableBodyClasses =
  "md:divide-y md:divide-brand-espresso/[0.07] md:[&>tr]:transition-colors md:[&>tr:hover]:bg-surface-cream/60 max-md:flex max-md:flex-col max-md:gap-3";
export const tableRowClasses =
  "max-md:flex max-md:flex-col max-md:gap-2 max-md:rounded-3xl max-md:border max-md:border-brand-espresso/10 max-md:bg-surface-white max-md:p-4";
export const headerCellClasses =
  "px-4 py-3.5 font-heading text-[11px] font-bold tracking-[0.1em] text-brand-brown uppercase whitespace-nowrap";
export const primaryCellClasses = "px-4 py-3.5 align-middle max-md:p-0 max-md:text-base";
export const cellClasses = `px-4 py-3.5 align-middle ${labelledCardCellClasses}`;
export const numberCellClasses = `${cellClasses} text-right tabular-nums whitespace-nowrap`;
export const desktopOnlyCellClasses = "px-4 py-3.5 align-middle max-md:hidden";
export const amountDueCellClasses = (amountDueKobo: number) =>
  `${numberCellClasses} ${amountDueKobo > 0 ? "font-medium text-brand-brown" : "text-brand-espresso/40"}`;
export const rowLinkClasses =
  "rounded-md hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange";
export const tableFootClasses =
  "border-t border-brand-espresso/10 bg-surface-cream/50 tabular-nums max-md:mt-3 max-md:block max-md:rounded-3xl max-md:border max-md:bg-surface-white max-md:py-2";
export const tableFootRowClasses = "max-md:flex max-md:items-baseline max-md:justify-between";

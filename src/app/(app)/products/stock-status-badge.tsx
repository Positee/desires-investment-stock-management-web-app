type StockStatusBadgeProps = {
  stockQuantity: number;
  isArchived: boolean;
};

const badgeClasses = "inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap";

export function StockStatusBadge({ stockQuantity, isArchived }: StockStatusBadgeProps) {
  if (isArchived) {
    return <span className={`${badgeClasses} bg-brand-espresso/10 text-brand-espresso`}>Archived</span>;
  }
  if (stockQuantity === 0) {
    return <span className={`${badgeClasses} bg-status-error/10 text-status-error`}>Out of stock</span>;
  }
  return <span className={`${badgeClasses} bg-status-success/10 text-status-success`}>In stock</span>;
}

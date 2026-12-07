export function formatPurchaseReference(purchaseId: number) {
  return `PUR-${String(purchaseId).padStart(6, "0")}`;
}

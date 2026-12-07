import type { Metadata } from "next";
import { PurchasesPage } from "./purchases-page";

export const metadata: Metadata = { title: "Purchase history" };

export const instant = false;

export default function PurchaseHistoryPage({ searchParams }: PageProps<"/purchases">) {
  return <PurchasesPage searchParams={searchParams} />;
}

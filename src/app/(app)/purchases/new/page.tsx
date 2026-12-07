import type { Metadata } from "next";
import { PurchasesPage } from "../purchases-page";

export const metadata: Metadata = { title: "Record purchase" };

export const instant = false;

export default function RecordPurchasePage({ searchParams }: PageProps<"/purchases/new">) {
  return <PurchasesPage searchParams={searchParams} />;
}

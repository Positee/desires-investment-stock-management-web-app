import type { Metadata } from "next";
import { SalesPage } from "./sales-page";

export const metadata: Metadata = { title: "Sales history" };

export const instant = false;

export default function SalesHistoryPage({ searchParams }: PageProps<"/sales">) {
  return <SalesPage searchParams={searchParams} />;
}

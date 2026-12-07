import type { Metadata } from "next";
import { SalesPage } from "../sales-page";

export const metadata: Metadata = { title: "New sale" };

export const instant = false;

export default function NewSalePage({ searchParams }: PageProps<"/sales/new">) {
  return <SalesPage searchParams={searchParams} />;
}

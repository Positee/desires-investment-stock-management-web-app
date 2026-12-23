import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { getSaleOrder } from "../../queries";
import { OrderDocument } from "./order-document";

export const metadata: Metadata = { title: "Print feed order" };
export const instant = false;

type SaleOrderPageProps = { params: Promise<{ id: string }> };

export default async function SaleOrderPage({ params }: SaleOrderPageProps) {
  await getCurrentUser();
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id < 1) notFound();
  const sale = await getSaleOrder(id);
  if (!sale) notFound();
  return <OrderDocument sale={sale} />;
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { getPurchaseOrder } from "../../queries";
import { PurchaseOrderDocument } from "./purchase-order-document";

export const metadata: Metadata = { title: "Print purchase order" };
export const instant = false;

export default async function PurchaseOrderPage({ params }: PageProps<"/purchases/[id]/order">) {
  await getCurrentUser();
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id < 1) notFound();
  const purchase = await getPurchaseOrder(id);
  if (!purchase) notFound();
  return <PurchaseOrderDocument purchase={purchase} />;
}

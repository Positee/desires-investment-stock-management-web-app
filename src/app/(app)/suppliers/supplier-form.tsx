"use client";

import { useRouter } from "next/navigation";
import { NewContactPanel } from "../new-contact-panel";
import { createSupplier } from "./actions";

export function SupplierForm() {
  const router = useRouter();

  return (
    <NewContactPanel
      kind="supplier"
      save={createSupplier}
      onCancel={() => router.push("/suppliers")}
      onCreated={() => router.replace("/suppliers")}
    />
  );
}

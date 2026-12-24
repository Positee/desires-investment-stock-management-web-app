import type { NextRequest } from "next/server";
import { getSupplierLogo } from "@/app/(app)/suppliers/queries";
import { PICTURE_CONTENT_TYPE } from "@/lib/products";
import { getCurrentUser } from "@/lib/session";

export async function GET(_request: NextRequest, context: RouteContext<"/api/suppliers/[id]/logo">) {
  await getCurrentUser();
  const supplierId = Number((await context.params).id);
  if (!Number.isSafeInteger(supplierId) || supplierId < 1) return new Response(null, { status: 404 });

  const logo = await getSupplierLogo(supplierId);
  if (!logo) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(logo), {
    headers: {
      "Content-Type": PICTURE_CONTENT_TYPE,
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}

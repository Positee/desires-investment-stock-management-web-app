import type { NextRequest } from "next/server";
import { getProductPicture } from "@/app/(app)/products/queries";
import { PICTURE_CONTENT_TYPE } from "@/lib/products";
import { getCurrentUser } from "@/lib/session";

export async function GET(_request: NextRequest, context: RouteContext<"/api/products/[id]/picture">) {
  await getCurrentUser();
  const productId = Number((await context.params).id);
  if (!Number.isSafeInteger(productId) || productId < 1) return new Response(null, { status: 404 });

  const picture = await getProductPicture(productId);
  if (!picture) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(picture), {
    headers: {
      "Content-Type": PICTURE_CONTENT_TYPE,
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}

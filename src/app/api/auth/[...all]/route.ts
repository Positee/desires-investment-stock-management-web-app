import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

const ALLOWED_PATHS = new Set(["/api/auth/sign-in/username", "/api/auth/sign-out"]);

const handler = toNextJsHandler(auth);

export async function POST(request: Request) {
  if (!ALLOWED_PATHS.has(new URL(request.url).pathname)) return new Response("Not Found", { status: 404 });
  return handler.POST(request);
}

import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) {
    return NextResponse.next();
  }
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  matcher: [
    "/((?!login|forgot-password|api/auth|_next/static|_next/image|brand|icon.png|apple-icon.png|manifest.webmanifest|favicon.ico).*)",
  ],
};

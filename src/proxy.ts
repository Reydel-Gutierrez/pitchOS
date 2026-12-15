import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/** Fast redirect for signed-out visitors. Real authorization still happens on the server in every page and action. */
export function proxy(request: NextRequest) {
  if (!request.cookies.has("pitchos_session")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/manage/:path*", "/account"] };

import { NextRequest, NextResponse } from "next/server";
import { adminSiteUrl } from "@/lib/admin-site";

export function GET(request: NextRequest) {
  const target = adminSiteUrl(request.nextUrl.pathname, request.nextUrl.search);
  if (!target || target.host === request.headers.get("host")) {
    return new NextResponse("The administrator site is unavailable.", { status: 503 });
  }
  // The browser carries the fragment from existing invitation and password reset links.
  return NextResponse.redirect(target, 307);
}

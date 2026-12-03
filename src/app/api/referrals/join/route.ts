import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const origin = request.nextUrl.protocol + "//" + request.headers.get("host");
  if (request.headers.get("origin") !== origin) {
    return NextResponse.json({ message: "This action requires a same-origin request." }, { status: 403 });
  }

  const base = process.env.NEXT_PUBLIC_API_BASE;
  if (!base) return NextResponse.json({ message: "Referral sign-up is unavailable." }, { status: 503 });

  try {
    const response = await fetch(new URL("/admin/referrals/join", base), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: await request.text(),
      cache: "no-store",
      redirect: "error",
    });
    return NextResponse.json(await response.json(), {
      status: response.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ message: "Could not reach referral sign-up. Try again." }, { status: 502 });
  }
}

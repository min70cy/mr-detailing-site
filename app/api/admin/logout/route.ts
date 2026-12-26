import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");

  if (
    !origin ||
    (origin !== request.nextUrl.origin &&
      origin !== `https://${host}`)
  ) {
    return NextResponse.json(
      { error: "Invalid request origin." },
      { status: 403 }
    );
  }

  const response = NextResponse.redirect(
    new URL("/admin/login", origin),
    303
  );

  response.cookies.set("mr_admin_session", "", {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });

  response.headers.set(
    "Cache-Control",
    "private, no-store, max-age=0"
  );

  return response;
}

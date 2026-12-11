import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_PUBLISHABLE_KEY;

    if (!url || !key) {
      return NextResponse.json(
        { error: "Server configuration unavailable." },
        { status: 500 }
      );
    }

    const response = await fetch(
      `${url}/auth/v1/token?grant_type=password`,
      {
        method: "POST",
        headers: {
          apikey: key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
        cache: "no-store",
      }
    );

    const data = await response.json();

    if (!response.ok || !data.access_token) {
      return NextResponse.json(
        { error: "Invalid login credentials." },
        { status: 401 }
      );
    }

    if (data.user?.app_metadata?.role !== "admin") {
      return NextResponse.json(
        { error: "Access denied." },
        { status: 403 }
      );
    }

    const result = NextResponse.json({
      success: true,
    });

    result.cookies.set(
      "mr_admin_session",
      data.access_token,
      {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
        path: "/",
        maxAge: Math.min(data.expires_in || 3600, 3600),
      }
    );

    result.headers.set("Cache-Control", "no-store");

    return result;
  } catch {
    return NextResponse.json(
      { error: "Unable to sign in." },
      { status: 500 }
    );
  }
}

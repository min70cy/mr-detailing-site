import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const authorization = request.headers.get("authorization");

    if (!authorization || !authorization.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Unauthorized request." },
        { status: 401 }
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

    const body = await request.json();

    const password =
      typeof body?.password === "string"
        ? body.password
        : "";

    if (password.length < 12 || password.length > 128) {
      return NextResponse.json(
        { error: "Password must contain 12 to 128 characters." },
        { status: 400 }
      );
    }

    // Verify the authenticated user with Supabase
    const userResponse = await fetch(
      `${url}/auth/v1/user`,
      {
        method: "GET",
        headers: {
          apikey: key,
          Authorization: authorization,
        },
        cache: "no-store",
      }
    );

    if (!userResponse.ok) {
      return NextResponse.json(
        { error: "Invalid or expired session." },
        { status: 401 }
      );
    }

    const user = await userResponse.json();

    // Only allow administrators
    if (user?.app_metadata?.role !== "admin") {
      return NextResponse.json(
        { error: "Access denied." },
        { status: 403 }
      );
    }

    // Update the authenticated administrator's password
    const updateResponse = await fetch(
      `${url}/auth/v1/user`,
      {
        method: "PUT",
        headers: {
          apikey: key,
          Authorization: authorization,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          password,
        }),
        cache: "no-store",
      }
    );

    if (!updateResponse.ok) {
      return NextResponse.json(
        { error: "Unable to update password." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Password updated successfully.",
      },
      { status: 200 }
    );

  } catch {
    return NextResponse.json(
      { error: "Unable to process request." },
      { status: 500 }
    );
  }
}


import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const fullName =
      typeof body.fullName === "string"
        ? body.fullName.trim()
        : "";

    let phone =
      typeof body.phone === "string"
        ? body.phone.replace(/\D/g, "")
        : "";

    if (phone.length === 11 && phone.startsWith("1")) {
      phone = phone.slice(1);
    }

    if (
      fullName.length < 2 ||
      fullName.length > 100 ||
      phone.length !== 10
    ) {
      return NextResponse.json(
        { error: "Please enter a valid name and phone number." },
        { status: 400 }
      );
    }

    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !key) {
      return NextResponse.json(
        { error: "Server configuration unavailable." },
        { status: 500 }
      );
    }

    const response = await fetch(
      `${url}/rest/v1/customers`,
      {
        method: "POST",
        headers: {
          apikey: key,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          full_name: fullName,
          phone: `+1${phone}`,
        }),
      }
    );

    if (response.status === 409 || response.ok) {
      return NextResponse.json({
        success: true,
        message: "Registration request received.",
      });
    }

    return NextResponse.json(
      { error: "Registration unavailable. Please try again." },
      { status: 500 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to process registration." },
      { status: 400 }
    );
  }
}

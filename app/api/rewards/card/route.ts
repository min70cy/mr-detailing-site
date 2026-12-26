import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const COOKIE_NAME = "mr_rewards_card";
const COOKIE_PATH = "/api/rewards/card";

function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "Referrer-Policy": "no-referrer",
    },
  });
}

function isValidToken(token: unknown): token is string {
  return (
    typeof token === "string" &&
    /^[0-9a-f]{64}$/.test(token)
  );
}

function validOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");

  return (
    origin !== null &&
    (origin === request.nextUrl.origin ||
      origin === `https://${host}`)
  );
}

async function getCustomerCard(token: string) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error("Server configuration unavailable.");
  }

  const tokenHash = createHash("sha256")
    .update(token)
    .digest("hex");

  const params = new URLSearchParams({
    select: "customers!inner(member_number,full_name,points,created_at)",
    token_hash: `eq.${tokenHash}`,
    limit: "1",
  });

  const headers: Record<string, string> = {
    apikey: key,
  };

  if (key.startsWith("eyJ")) {
    headers.Authorization = `Bearer ${key}`;
  }

  const response = await fetch(
    `${url}/rest/v1/customer_card_access?${params.toString()}`,
    {
      method: "GET",
      headers,
      cache: "no-store",
      redirect: "error",
    }
  );

  if (!response.ok) {
    throw new Error("Unable to retrieve membership card.");
  }

  const data = await response.json();

  if (!Array.isArray(data) || !data[0]) {
    return null;
  }

  const customer = Array.isArray(data[0].customers)
    ? data[0].customers[0]
    : data[0].customers;

  if (!customer) return null;

  const memberNumber = Number(customer.member_number);
  const points = Number(customer.points);

  if (
    !Number.isSafeInteger(memberNumber) ||
    memberNumber < 1 ||
    !Number.isSafeInteger(points) ||
    points < 0 ||
    typeof customer.full_name !== "string" ||
    typeof customer.created_at !== "string"
  ) {
    throw new Error("Invalid membership information.");
  }

  // Return only customer-facing membership information
  return {
    member_number: memberNumber,
    full_name: customer.full_name,
    points,
    created_at: customer.created_at,
  };
}

// Open a private membership link
export async function POST(request: NextRequest) {
  try {
    if (!validOrigin(request)) {
      return json({ error: "Invalid request origin." }, 403);
    }

    const body = await request.json().catch(() => null);
    const token = body?.token;

    if (!isValidToken(token)) {
      return json({ error: "Invalid membership link." }, 401);
    }

    const card = await getCustomerCard(token);

    if (!card) {
      return json(
        { error: "Membership link is invalid or has been revoked." },
        401
      );
    }

    const result = json({
      success: true,
      card,
    });

    result.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      path: COOKIE_PATH,
      maxAge: 60 * 60 * 24 * 30,
    });

    return result;

  } catch {
    return json(
      { error: "Unable to open membership card." },
      500
    );
  }
}

// Retrieve saved membership card
export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get(COOKIE_NAME)?.value;

    if (!isValidToken(token)) {
      return json({ error: "Membership link required." }, 401);
    }

    const card = await getCustomerCard(token);

    if (!card) {
      const result = json(
        { error: "Membership access has been revoked." },
        401
      );

      result.cookies.set(COOKIE_NAME, "", {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
        path: COOKIE_PATH,
        maxAge: 0,
      });

      return result;
    }

    return json({
      success: true,
      card,
    });

  } catch {
    return json(
      { error: "Unable to load membership card." },
      500
    );
  }
}

// Remove the saved card session from this browser
export async function DELETE(request: NextRequest) {
  if (!validOrigin(request)) {
    return json({ error: "Invalid request origin." }, 403);
  }

  const result = json({ success: true });

  result.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: COOKIE_PATH,
    maxAge: 0,
  });

  return result;
}

import { NextRequest, NextResponse } from "next/server";
import { randomBytes, createHash } from "node:crypto";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "Referrer-Policy": "no-referrer",
    },
  });
}

function isUuid(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  );
}

export async function POST(request: NextRequest) {
  try {
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");

    if (
      !origin ||
      (origin !== request.nextUrl.origin &&
        origin !== `https://${host}`)
    ) {
      return json({ error: "Invalid request origin." }, 403);
    }

    const url = process.env.SUPABASE_URL;
    const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !publishableKey || !serviceKey) {
      return json(
        { error: "Server configuration unavailable." },
        500
      );
    }

    // Verify administrator session
    const session = request.cookies.get("mr_admin_session")?.value;

    if (!session) {
      return json({ error: "Unauthorized." }, 401);
    }

    const authResponse = await fetch(`${url}/auth/v1/user`, {
      method: "GET",
      headers: {
        apikey: publishableKey,
        Authorization: `Bearer ${session}`,
      },
      cache: "no-store",
      redirect: "error",
    });

    if (!authResponse.ok) {
      return json({ error: "Invalid or expired session." }, 401);
    }

    const user = await authResponse.json();

    if (
      !isUuid(user?.id) ||
      user?.app_metadata?.role !== "admin"
    ) {
      return json({ error: "Access denied." }, 403);
    }

    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return json({ error: "Invalid request." }, 400);
    }

    const { customerId, action } = body;

    if (
      !isUuid(customerId) ||
      !["issue", "revoke"].includes(action)
    ) {
      return json({ error: "Invalid request." }, 400);
    }

    const headers: Record<string, string> = {
      apikey: serviceKey,
      "Content-Type": "application/json",
    };

    if (serviceKey.startsWith("eyJ")) {
      headers.Authorization = `Bearer ${serviceKey}`;
    }

    // Revoke existing card access
    if (action === "revoke") {
      const params = new URLSearchParams({
        customer_id: `eq.${customerId}`,
      });

      const response = await fetch(
        `${url}/rest/v1/customer_card_access?${params.toString()}`,
        {
          method: "DELETE",
          headers,
          cache: "no-store",
          redirect: "error",
        }
      );

      if (!response.ok) {
        return json(
          { error: "Unable to revoke membership link." },
          500
        );
      }

      return json({
        success: true,
        message: "Membership link revoked.",
      });
    }

    // Generate a private card token
    const token = randomBytes(32).toString("hex");

    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    // Only store the hash in Supabase
    const response = await fetch(
      `${url}/rest/v1/customer_card_access?on_conflict=customer_id`,
      {
        method: "POST",
        headers: {
          ...headers,
          Prefer: "resolution=merge-duplicates,return=minimal",
        },
        body: JSON.stringify({
          customer_id: customerId,
          token_hash: tokenHash,
          issued_at: new Date().toISOString(),
          issued_by: user.id,
        }),
        cache: "no-store",
        redirect: "error",
      }
    );

    if (!response.ok) {
      return json(
        { error: "Unable to create membership link." },
        500
      );
    }

    const cardUrl = new URL("/rewards/card", origin);
    cardUrl.hash = `token=${token}`;

    return json({
      success: true,
      link: cardUrl.toString(),
      message: "Membership link created successfully.",
    });

  } catch {
    return json(
      { error: "Unable to process membership card request." },
      500
    );
  }
}

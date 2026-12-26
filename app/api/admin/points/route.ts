import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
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
    const token = request.cookies.get("mr_admin_session")?.value;

    if (!token) {
      return json({ error: "Unauthorized." }, 401);
    }

    const authResponse = await fetch(`${url}/auth/v1/user`, {
      method: "GET",
      headers: {
        apikey: publishableKey,
        Authorization: `Bearer ${token}`,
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

    // Validate transaction details
    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return json({ error: "Invalid request." }, 400);
    }

    const {
      customerId,
      requestId,
      type,
      pointsChange,
      description,
    } = body;

    if (
      !isUuid(customerId) ||
      !isUuid(requestId) ||
      !["earn", "adjustment", "redemption"].includes(type) ||
      typeof pointsChange !== "number" ||
      !Number.isSafeInteger(pointsChange) ||
      pointsChange === 0 ||
      Math.abs(pointsChange) > 100000 ||
      typeof description !== "string" ||
      description.trim().length < 1 ||
      description.trim().length > 200
    ) {
      return json({ error: "Invalid transaction details." }, 400);
    }

    if (type === "earn" && pointsChange <= 0) {
      return json({ error: "Earned points must be positive." }, 400);
    }

    if (type === "redemption" && pointsChange !== -500) {
      return json({ error: "Invalid reward redemption." }, 400);
    }

    const headers: Record<string, string> = {
      apikey: serviceKey,
      "Content-Type": "application/json",
    };

    if (serviceKey.startsWith("eyJ")) {
      headers.Authorization = `Bearer ${serviceKey}`;
    }

    // Execute the atomic database transaction
    const transactionResponse = await fetch(
      `${url}/rest/v1/rpc/apply_reward_transaction`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          p_customer_id: customerId,
          p_admin_id: user.id,
          p_request_id: requestId,
          p_type: type,
          p_points_change: pointsChange,
          p_description: description.trim(),
        }),
        cache: "no-store",
        redirect: "error",
      }
    );

    const result = await transactionResponse.json();

    if (!transactionResponse.ok) {
      if (result?.message === "Insufficient points") {
        return json(
          { error: "Customer has insufficient points." },
          409
        );
      }

      if (result?.message === "Customer not found") {
        return json({ error: "Customer not found." }, 404);
      }

      if (result?.message === "Conflicting transaction request") {
        return json({ error: "Conflicting transaction." }, 409);
      }

      return json(
        { error: "Unable to update customer points." },
        500
      );
    }

    if (!Number.isSafeInteger(result) || result < 0) {
      return json(
        { error: "Unexpected transaction response." },
        500
      );
    }

    return json({
      success: true,
      points: result,
      message: "Customer points updated successfully.",
    });

  } catch {
    return json(
      { error: "Unable to process transaction." },
      500
    );
  }
}

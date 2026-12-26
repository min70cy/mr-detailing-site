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

export async function GET(request: NextRequest) {
  try {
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
      return json(
        { error: "Invalid or expired session." },
        401
      );
    }

    const user = await authResponse.json();

    if (!user?.id || user?.app_metadata?.role !== "admin") {
      return json({ error: "Access denied." }, 403);
    }

    // Validate customer ID
    const customerId =
      request.nextUrl.searchParams.get("customerId") || "";

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!uuidPattern.test(customerId)) {
      return json({ error: "Invalid customer ID." }, 400);
    }

    const page = Number(
      request.nextUrl.searchParams.get("page") || "1"
    );

    if (
      !Number.isSafeInteger(page) ||
      page < 1 ||
      page > 100000
    ) {
      return json({ error: "Invalid page." }, 400);
    }

    const limit = 25;

    const params = new URLSearchParams({
      select: "id,transaction_type,points_change,description,created_at",
      customer_id: `eq.${customerId}`,
      order: "created_at.desc,id.desc",
      limit: String(limit),
      offset: String((page - 1) * limit),
    });

    const headers: Record<string, string> = {
      apikey: serviceKey,
      Prefer: "count=exact",
    };

    if (serviceKey.startsWith("eyJ")) {
      headers.Authorization = `Bearer ${serviceKey}`;
    }

    const response = await fetch(
      `${url}/rest/v1/reward_transactions?${params.toString()}`,
      {
        method: "GET",
        headers,
        cache: "no-store",
        redirect: "error",
      }
    );

    const contentRange = response.headers.get("content-range");
    const count = contentRange?.split("/")[1];

    const total =
      count && /^\d+$/.test(count)
        ? Number(count)
        : null;

    if (response.status === 416) {
      return json({
        success: true,
        transactions: [],
        total,
        page,
        limit,
      });
    }

    if (!response.ok) {
      return json(
        { error: "Unable to retrieve transaction history." },
        500
      );
    }

    const transactions = await response.json();

    return json({
      success: true,
      transactions,
      total,
      page,
      limit,
    });

  } catch {
    return json(
      { error: "Unable to load transaction history." },
      500
    );
  }
}

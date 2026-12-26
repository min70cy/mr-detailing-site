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
    const publishableKey =
      process.env.SUPABASE_PUBLISHABLE_KEY;
    const serviceKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !publishableKey || !serviceKey) {
      return json(
        { error: "Server configuration unavailable." },
        500
      );
    }

    // Verify administrator session
    const token = request.cookies.get(
      "mr_admin_session"
    )?.value;

    if (!token) {
      return json({ error: "Unauthorized." }, 401);
    }

    const authResponse = await fetch(
      `${url}/auth/v1/user`,
      {
        headers: {
          apikey: publishableKey,
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      }
    );

    if (!authResponse.ok) {
      return json(
        { error: "Invalid or expired session." },
        401
      );
    }

    const user = await authResponse.json();

    // Only administrators can access customer records
    if (user?.app_metadata?.role !== "admin") {
      return json({ error: "Access denied." }, 403);
    }

    // Customer search and pagination
    const search = (
      request.nextUrl.searchParams.get("search") || ""
    ).trim();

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

    const limit = 50;

    const params = new URLSearchParams({
      select:
        "id,member_number,full_name,phone,points,created_at",
      order: "created_at.desc,id.desc",
      limit: String(limit),
      offset: String((page - 1) * limit),
    });

    if (search) {
      if (
        search.length > 80 ||
        !/^[\p{L}\p{M}\p{N} '+-]+$/u.test(search)
      ) {
        return json(
          { error: "Invalid search characters." },
          400
        );
      }

      const filters = [
        `full_name.ilike.*${search}*`,
        `phone.ilike.*${search}*`,
      ];

      if (
        /^\d{1,18}$/.test(search)
      ) {
        filters.push(
          `member_number.eq.${search}`
        );
      }

      params.set("or", `(${filters.join(",")})`);
    }

    // Retrieve customer records
    const headers: Record<string, string> = {
      apikey: serviceKey,
      Prefer: "count=exact",
    };

    // Support legacy Supabase service-role JWT keys
    if (serviceKey.startsWith("eyJ")) {
      headers.Authorization = `Bearer ${serviceKey}`;
    }

    const customersResponse = await fetch(
      `${url}/rest/v1/customers?${params.toString()}`,
      {
        method: "GET",
        headers,
        cache: "no-store",
      }
    );

    if (!customersResponse.ok) {
      return json(
        { error: "Unable to retrieve customers." },
        500
      );
    }

    const customers = await customersResponse.json();

    const contentRange =
      customersResponse.headers.get("content-range");

    const count = contentRange?.split("/")[1];

    const total =
      count && /^\d+$/.test(count)
        ? Number(count)
        : null;

    return json({
      success: true,
      customers,
      total,
      page,
      limit,
    });
  } catch {
    return json(
      { error: "Unable to load customer information." },
      500
    );
  }
}

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import CustomerList from "./CustomerList";

export const dynamic = "force-dynamic";

type RewardsStats = {
  total_members: number;
  points_issued: number;
  rewards_redeemed: number;
  new_members: number;
};

async function verifyAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("mr_admin_session")?.value;

  if (!token) {
    redirect("/admin/login");
  }

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error("Server configuration unavailable.");
  }

  const response = await fetch(`${url}/auth/v1/user`, {
    method: "GET",
    headers: {
      apikey: key,
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
    redirect: "error",
  });

  if (!response.ok) {
    redirect("/admin/login");
  }

  const user = await response.json();

  if (!user?.id || user?.app_metadata?.role !== "admin") {
    redirect("/admin/login");
  }

  return user;
}

async function getRewardsStats(): Promise<RewardsStats | null> {
  try {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !key) return null;

    const headers: Record<string, string> = {
      apikey: key,
      "Content-Type": "application/json",
    };

    if (key.startsWith("eyJ")) {
      headers.Authorization = `Bearer ${key}`;
    }

    const response = await fetch(
      `${url}/rest/v1/rpc/get_rewards_stats`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({}),
        cache: "no-store",
        redirect: "error",
      }
    );

    if (!response.ok) return null;

    const result = await response.json();

    if (!Array.isArray(result) || !result[0]) {
      return null;
    }

    const row = result[0];

    const stats = {
      total_members: Number(row.total_members),
      points_issued: Number(row.points_issued),
      rewards_redeemed: Number(row.rewards_redeemed),
      new_members: Number(row.new_members),
    };

    if (
      !Object.values(stats).every(
        (value) => Number.isSafeInteger(value) && value >= 0
      )
    ) {
      return null;
    }

    return stats;

  } catch {
    return null;
  }
}

export default async function AdminDashboard() {
  await verifyAdmin();

  const rewardsStats = await getRewardsStats();

  const stats = [
    {
      title: "Total Members",
      value: rewardsStats?.total_members,
      color: "text-purple-400",
    },
    {
      title: "Points Issued",
      value: rewardsStats?.points_issued,
      color: "text-pink-400",
    },
    {
      title: "Rewards Redeemed",
      value: rewardsStats?.rewards_redeemed,
      color: "text-orange-400",
    },
    {
      title: "New Members (30 Days)",
      value: rewardsStats?.new_members,
      color: "text-emerald-400",
    },
  ];

  return (
    <main className="min-h-screen bg-black text-white px-5 py-10">
      <div className="max-w-6xl mx-auto">

        <header className="mb-10 border-b border-zinc-800 pb-7">
          <p className="text-sm tracking-[0.25em] text-pink-500 mb-3">
            MR DETAILING
          </p>

          <h1 className="text-3xl md:text-5xl font-bold bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 bg-clip-text text-transparent w-fit">
            Admin Dashboard
          </h1>

          <p className="text-zinc-400 mt-3">
            Rewards Management System
          </p>

          <div className="flex items-center gap-2 mt-4">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />

            <span className="text-sm text-emerald-400">
              Administrator authenticated
            </span>
          </div>
          <form action="/api/admin/logout" method="POST" className="mt-5">
  <button
    type="submit"
    className="px-5 py-2 rounded-lg border border-red-500/50 text-red-400 hover:bg-red-500/10"
  >
    Sign Out
  </button>
</form>
        </header>

        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {stats.map((stat) => (
            <div
              key={stat.title}
              className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5"
            >
              <p className="text-zinc-400 text-sm">
                {stat.title}
              </p>

              <p className={`text-3xl font-bold mt-3 ${stat.color}`}>
                {stat.value !== undefined
                  ? stat.value.toLocaleString()
                  : "—"}
              </p>
            </div>
          ))}
        </section>

        {!rewardsStats && (
          <p className="text-amber-400 text-sm mb-6">
            Statistics temporarily unavailable.
          </p>
        )}

        <CustomerList />

        <footer className="text-center mt-10">
          <p className="text-emerald-400 text-sm">
            Protected administrator session
          </p>

          <p className="text-zinc-500 text-xs mt-4">
            MR Detailing — Private Administration Portal
          </p>

          <p className="text-zinc-600 text-xs mt-2">
            First Impressions Start With Your Car.
          </p>
        </footer>

      </div>
    </main>
  );
}

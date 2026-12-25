import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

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

export default async function AdminDashboard() {
  await verifyAdmin();

  const stats = [
    {
      title: "Total Members",
      color: "text-purple-400",
    },
    {
      title: "Points Issued",
      color: "text-pink-400",
    },
    {
      title: "Rewards Redeemed",
      color: "text-orange-400",
    },
    {
      title: "New Members",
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
                —
              </p>
            </div>
          ))}
        </section>

        <section className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6">
          <h2 className="text-xl font-bold mb-2">
            Customer Management
          </h2>

          <p className="text-zinc-400 text-sm mb-6">
            Manage your members, loyalty points and rewards.
          </p>

          <input
            type="search"
            placeholder="Search by name, phone or member ID"
            disabled
            className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-4 text-white placeholder-zinc-500 cursor-not-allowed"
          />

          <div className="text-center py-16">
            <p className="text-zinc-300 font-medium">
              Customer management coming next
            </p>

            <p className="text-zinc-500 text-sm mt-2">
              Your administrator session has been verified.
            </p>
          </div>
        </section>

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

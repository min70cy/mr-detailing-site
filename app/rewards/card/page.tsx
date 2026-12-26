"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

type MembershipCard = {
  member_number: number;
  full_name: string;
  points: number;
  created_at: string;
};

export default function RewardsCardPage() {
  const [card, setCard] = useState<MembershipCard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const tokenRef = useRef<string | null>(null);
  const requestLock = useRef(false);

  const loadCard = useCallback(async () => {
    if (requestLock.current) return;

    requestLock.current = true;
    setLoading(true);
    setError("");

    try {
      const token = tokenRef.current;

      const response = await fetch("/api/rewards/card", {
        method: token !== null ? "POST" : "GET",
        headers:
          token !== null
            ? { "Content-Type": "application/json" }
            : undefined,
        body:
          token !== null
            ? JSON.stringify({ token })
            : undefined,
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success || !result.card) {
        setCard(null);

        throw new Error(
          result.error || "Unable to open your membership card."
        );
      }

      tokenRef.current = null;
      setCard(result.card);

    } catch (err) {
      setCard(null);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your membership card."
      );
    } finally {
      requestLock.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(
      window.location.hash.substring(1)
    );

    if (params.has("token")) {
      tokenRef.current = params.get("token");

      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname + window.location.search
      );
    }

    void loadCard();
  }, [loadCard]);

  async function forgetCard() {
    if (requestLock.current) return;

    if (!window.confirm("Remove this card from your browser?")) {
      return;
    }

    requestLock.current = true;
    setLoading(true);

    try {
      const response = await fetch("/api/rewards/card", {
        method: "DELETE",
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Unable to remove card.");
      }

      tokenRef.current = null;
      setCard(null);
      setError(
        "Card removed from this browser. Reopen your private membership link to access it again."
      );

    } catch {
      setError("Unable to remove card. Please try again.");
    } finally {
      requestLock.current = false;
      setLoading(false);
    }
  }

  const points = card?.points ?? 0;
  const availableRewards = Math.floor(points / 500);
  const remaining = Math.max(0, 500 - points);
  const progress = Math.min((points / 500) * 100, 100);

  return (
    <main className="min-h-screen bg-black text-white px-4 py-10 md:py-16 flex justify-center">

      <div className="w-full max-w-xl">

        <header className="text-center mb-8">
          <p className="text-xs tracking-[0.3em] text-pink-400">
            MR DETAILING
          </p>

          <h1 className="text-3xl font-bold mt-3">
            Your Rewards Card
          </h1>
        </header>

        {loading && (
          <div className="border border-zinc-800 rounded-2xl p-10 text-center">
            <p role="status" className="text-zinc-400">
              Loading your membership...
            </p>
          </div>
        )}

        {!loading && !card && (
          <div className="border border-zinc-800 rounded-2xl p-8 text-center space-y-5">

            <h2 className="text-xl font-bold">
              Membership Card
            </h2>

            <p role="alert" className="text-zinc-400 text-sm">
              {error || "Open your private MR Detailing membership link."}
            </p>

            <button
              onClick={() => loadCard()}
              className="w-full p-3 rounded-xl font-bold bg-gradient-to-r from-purple-600 to-pink-600"
            >
              Try Again
            </button>

            <a
              href="/rewards"
              className="block text-pink-400 text-sm"
            >
              Join MR Detailing Rewards
            </a>

          </div>
        )}

        {card && !loading && (
          <>
            <div className="overflow-hidden bg-zinc-950 border border-purple-500/40 rounded-3xl shadow-[0_0_35px_rgba(168,85,247,0.15)]">

              <Image
                src="/mr-detailing-header.png"
                alt="MR Detailing Rewards — Porsche membership artwork"
                width={966}
                height={422}
                priority
                className="w-full h-auto block"
              />

              <div className="p-5 sm:p-7">

                <p className="text-xs tracking-widest text-zinc-400">
                  MEMBER
                </p>

                <h2 className="text-xl sm:text-2xl font-bold mt-2 break-words">
                  {card.full_name}
                </h2>

                <div className="grid grid-cols-2 gap-4 mt-6">

                  <div>
                    <p className="text-xs tracking-widest text-zinc-400">
                      POINTS
                    </p>

                    <p className="text-4xl font-extrabold mt-2 bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">
                      {points.toLocaleString()}
                    </p>
                  </div>

                  <div className="border-l border-zinc-800 pl-4">
                    <p className="text-xs tracking-widest text-zinc-400">
                      MEMBER ID
                    </p>

                    <p className="text-lg sm:text-xl font-bold mt-3">
                      MR-{String(card.member_number).padStart(6, "0")}
                    </p>
                  </div>

                </div>

                <div className="mt-8">

                  <div className="flex justify-between items-center gap-2 mb-3">

                    <p className="text-xs tracking-wider text-zinc-400">
                      PROGRESS TO REWARD
                    </p>

                    <p className="font-bold text-sm text-pink-400">
                      {Math.min(points, 500)} / 500 PTS
                    </p>

                  </div>

                  <div
                    role="progressbar"
                    aria-label="Progress toward 500-point reward"
                    aria-valuemin={0}
                    aria-valuemax={500}
                    aria-valuenow={Math.min(points, 500)}
                    className="h-3 rounded-full bg-zinc-800 overflow-hidden"
                  >
                    <div
                      style={{ width: `${progress}%` }}
                      className="h-full bg-gradient-to-r from-purple-600 via-pink-500 to-orange-400 rounded-full transition-all"
                    />
                  </div>

                  <div className="mt-5 text-center">

                    {availableRewards > 0 ? (
                      <p className="text-emerald-400 font-bold">
                        {availableRewards} rewards available — $25 off each
                      </p>
                    ) : (
                      <p className="text-zinc-300 text-sm">
                        <span className="font-bold text-pink-400">
                          {remaining} more points
                        </span>
                        {" "}until your $25 reward
                      </p>
                    )}

                  </div>

                </div>

                <div className="mt-7 border border-zinc-700 rounded-xl p-4 text-center">
                  <p className="text-xs tracking-widest text-zinc-500">
                    MEMBERSHIP NUMBER
                  </p>

                  <p className="text-xl font-bold mt-2 tracking-wider">
                    MR-{String(card.member_number).padStart(6, "0")}
                  </p>
                </div>

                <p className="text-center text-zinc-500 text-xs mt-5">
                  Member since{" "}
                  {new Date(card.created_at).toLocaleDateString(
                    "en-CA",
                    {
                      month: "long",
                      year: "numeric",
                      timeZone: "America/Toronto",
                    }
                  )}
                </p>

                <p className="text-center text-xs mt-6 font-medium text-pink-400">
                  First Impressions Start With Your Car.
                </p>

              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-5">

              <button
                onClick={() => loadCard()}
                className="rounded-xl border border-zinc-700 px-4 py-3 text-sm font-medium"
              >
                Refresh Points
              </button>

              <a
                href="https://mrdetailing.store"
                className="text-center rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 px-4 py-3 text-sm font-bold"
              >
                Visit MR Detailing
              </a>

            </div>

            {error && (
              <p role="alert" className="text-red-400 text-sm text-center mt-4">
                {error}
              </p>
            )}

            <button
              onClick={forgetCard}
              className="block mx-auto text-zinc-500 text-xs mt-6"
            >
              Remove card from this browser
            </button>

          </>
        )}

        <p className="text-center text-zinc-600 text-xs mt-8">
          MR Detailing Rewards • Ottawa, Ontario
        </p>

      </div>
    </main>
  );
}

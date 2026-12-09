
"use client";

import { useState, type FormEvent } from "react";

export default function RewardsPage() {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleRegister(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setMessage("");
    setSuccess(false);

    try {
      const response = await fetch("/api/rewards/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error || "Registration failed. Please try again.");
        return;
      }

      setSuccess(true);
      setMessage("Welcome to MR Detailing Rewards!");
      setFullName("");
      setPhone("");
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-black text-white flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-md">

        <div className="text-center mb-10">
          <p className="text-pink-500 tracking-widest text-sm">
            MR DETAILING
          </p>

          <h1 className="text-4xl font-bold mt-3 bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">
            REWARDS
          </h1>

          <p className="text-gray-400 mt-4">
            Where Clean Meets Luxury
          </p>
        </div>

        <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-8">

          <h2 className="text-2xl font-bold mb-2">
            Become a Member
          </h2>

          <p className="text-gray-400 mb-6">
            Join for free. Earn points with every detail
            and unlock exclusive rewards.
          </p>

          <form onSubmit={handleRegister} className="space-y-5">

            <div>
              <label htmlFor="fullName" className="text-sm text-gray-300">
                Full Name
              </label>
              <input
                id="fullName"
                type="text"
                placeholder="Enter your name"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                maxLength={100}
                className="w-full mt-2 p-4 rounded-xl bg-zinc-900 border border-zinc-700 text-white"
              />
            </div>

            <div>
              <label htmlFor="phone" className="text-sm text-gray-300">
                Phone Number
              </label>
              <input
                id="phone"
                type="tel"
                placeholder="(613) 000-0000"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                maxLength={25}
                className="w-full mt-2 p-4 rounded-xl bg-zinc-900 border border-zinc-700 text-white"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-xl font-bold bg-gradient-to-r from-purple-600 via-pink-600 to-orange-400 hover:opacity-90 transition disabled:opacity-50"
            >
              {loading
                ? "Creating your membership..."
                : "Join MR Detailing Rewards"}
            </button>

            {message && (
              <p
                role="status"
                className={`text-center text-sm ${
                  success ? "text-green-400" : "text-red-400"
                }`}
              >
                {message}
              </p>
            )}

          </form>
        </div>

        <div className="grid grid-cols-2 gap-4 mt-6 text-center">

          <div className="border border-zinc-800 rounded-2xl p-5">
            <p className="text-2xl font-bold text-pink-500">
              $1 = 1 PT
            </p>
            <p className="text-sm text-gray-400 mt-2">
              Earn with every detail
            </p>
          </div>

          <div className="border border-zinc-800 rounded-2xl p-5">
            <p className="text-2xl font-bold text-pink-500">
              $25 OFF
            </p>
            <p className="text-sm text-gray-400 mt-2">
              Every 500 points
            </p>
          </div>

        </div>

        <p className="text-center text-gray-500 text-xs mt-8">
          Free membership. No payment required.
        </p>

      </div>
    </main>
  );
}

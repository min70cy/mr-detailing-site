"use client";

import { useState, type FormEvent } from "react";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        setError("Unable to sign in. Check your credentials.");
        return;
      }

      window.location.href = "/admin/dashboard";
    } catch {
      setError("Something went wrong. Please try again.");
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
            ADMIN PORTAL
          </h1>

          <p className="text-gray-400 mt-4">
            Rewards Management System
          </p>
        </div>

        <form
          onSubmit={handleLogin}
          className="bg-zinc-950 border border-zinc-800 rounded-3xl p-8 space-y-5"
        >
          <h2 className="text-2xl font-bold">
            Admin Login
          </h2>

          <p className="text-gray-400 text-sm">
            Authorized personnel only.
          </p>

          <div>
            <label htmlFor="email" className="text-sm text-gray-300">
              Email Address
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              autoComplete="username"
              required
              className="w-full mt-2 p-4 rounded-xl bg-zinc-900 border border-zinc-700 text-white"
            />
          </div>

          <div>
            <label htmlFor="password" className="text-sm text-gray-300">
              Password
            </label>

            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              className="w-full mt-2 p-4 rounded-xl bg-zinc-900 border border-zinc-700 text-white"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-xl font-bold bg-gradient-to-r from-purple-600 via-pink-600 to-orange-400 disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Secure Login"}
          </button>

          {error && (
            <p role="alert" className="text-red-400 text-sm text-center">
              {error}
            </p>
          )}
        </form>

        <p className="text-center text-gray-500 text-xs mt-8">
          MR Detailing — Private Administration Portal
        </p>

      </div>
    </main>
  );
}

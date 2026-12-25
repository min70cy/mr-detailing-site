"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [ready, setReady] = useState(false);

  const token = useRef("");
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const params = new URLSearchParams(
      window.location.hash.substring(1)
    );

    const accessToken = params.get("access_token");
    const type = params.get("type");

    window.history.replaceState(
      null,
      "",
      window.location.pathname
    );

    if (!accessToken || type !== "recovery") {
      setMessage(
        "Invalid or expired recovery link. Please request a new one."
      );
      return;
    }

    token.current = accessToken;
    setReady(true);
  }, []);

  async function handleReset(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading || !token.current) return;

    if (password.length < 12) {
      setMessage("Password must be at least 12 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token.current}`,
        },
        body: JSON.stringify({ password }),
      });

      if (!response.ok) {
        setMessage(
          "Unable to reset password. Please request a new recovery link."
        );
        return;
      }

      token.current = "";
      setPassword("");
      setConfirmPassword("");
      setSuccess(true);
      setReady(false);
      setMessage("Your password has been reset successfully.");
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
            ADMIN PORTAL
          </h1>

          <p className="text-gray-400 mt-4">
            Rewards Management System
          </p>
        </div>

        <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-8">

          <h2 className="text-2xl font-bold mb-4">
            Reset Password
          </h2>

          <p className="text-gray-400 mb-6 text-sm">
            Create a new secure password for your admin account.
          </p>

          {ready && !success && (
            <form onSubmit={handleReset} className="space-y-5">

              <div>
                <label
                  htmlFor="password"
                  className="text-sm text-gray-300"
                >
                  New Password
                </label>

                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter new password"
                  autoComplete="new-password"
                  minLength={12}
                  required
                  className="w-full mt-2 p-4 rounded-xl bg-zinc-900 border border-zinc-700 text-white focus:outline-none focus:border-pink-500"
                />
              </div>

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="text-sm text-gray-300"
                >
                  Confirm Password
                </label>

                <input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  autoComplete="new-password"
                  minLength={12}
                  required
                  className="w-full mt-2 p-4 rounded-xl bg-zinc-900 border border-zinc-700 text-white focus:outline-none focus:border-pink-500"
                />
              </div>

              <p className="text-xs text-gray-500">
                Minimum 12 characters.
              </p>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 rounded-xl font-bold bg-gradient-to-r from-purple-600 via-pink-600 to-orange-400 disabled:opacity-50 cursor-pointer"
              >
                {loading ? "Updating password..." : "Reset Password"}
              </button>

            </form>
          )}

          {message && (
            <p
              role="status"
              className={`text-center text-sm mt-5 ${
                success ? "text-emerald-400" : "text-red-400"
              }`}
            >
              {message}
            </p>
          )}

          <a
            href="/admin/login"
            className="block text-center text-pink-500 text-sm mt-6 hover:underline"
          >
            Back to Admin Login
          </a>

        </div>

        <p className="text-center text-gray-500 text-xs mt-8">
          MR Detailing — Private Administration Portal
        </p>

      </div>
    </main>
  );
}

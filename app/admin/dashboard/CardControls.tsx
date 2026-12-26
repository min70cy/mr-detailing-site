"use client";

import { useRef, useState } from "react";

type Props = {
  customerId: string;
  customerName: string;
  disabled?: boolean;
};

export default function CardControls({
  customerId,
  customerName,
  disabled = false,
}: Props) {
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);

  const [message, setMessage] = useState<{
    text: string;
    success: boolean;
  } | null>(null);

  const requestLock = useRef(false);

  async function manageCard(action: "issue" | "revoke") {
    if (requestLock.current || disabled) return;

    const confirmation =
      action === "issue"
        ? `Generate a membership link for ${customerName}? Any previous link will stop working.`
        : `Revoke membership card access for ${customerName}?`;

    if (!window.confirm(confirmation)) return;

    requestLock.current = true;
    setBusy(true);
    setMessage(null);
    setLink("");

    try {
      const response = await fetch("/api/admin/cards", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customerId,
          action,
        }),
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error || "Unable to manage membership link."
        );
      }

      if (action === "issue") {
        if (typeof result.link !== "string") {
          throw new Error("Unable to retrieve the membership link.");
        }

        const cardUrl = new URL(result.link);

        if (
          cardUrl.origin !== window.location.origin ||
          cardUrl.pathname !== "/rewards/card"
        ) {
          throw new Error("Unexpected membership link.");
        }

        setLink(result.link);

        setMessage({
          text: "Membership link created. Copy it and send it privately to your customer.",
          success: true,
        });
      } else {
        setMessage({
          text: "Membership link revoked successfully.",
          success: true,
        });
      }

    } catch (err) {
      setMessage({
        text:
          err instanceof Error
            ? err.message
            : "Unable to manage membership link.",
        success: false,
      });
    } finally {
      requestLock.current = false;
      setBusy(false);
    }
  }

  async function copyLink() {
    if (!link) return;

    try {
      await navigator.clipboard.writeText(link);

      setMessage({
        text: "Membership link copied!",
        success: true,
      });
    } catch {
      window.prompt("Copy this private membership link:", link);
    }
  }

  return (
    <div className="mt-4 border-t border-zinc-800 pt-4">

      <h3 className="text-sm font-medium text-zinc-400 mb-3">
        Digital Membership Card
      </h3>

      <div className="flex flex-wrap gap-3">

        <button
          type="button"
          disabled={disabled || busy}
          onClick={() => manageCard("issue")}
          className="rounded-lg px-4 py-2 font-medium bg-gradient-to-r from-purple-600 to-pink-600 disabled:opacity-40"
        >
          {busy ? "Please wait..." : "Generate Membership Link"}
        </button>

        <button
          type="button"
          disabled={disabled || busy}
          onClick={() => manageCard("revoke")}
          className="rounded-lg px-4 py-2 border border-red-500/50 text-red-400 disabled:opacity-40"
        >
          Revoke Link
        </button>

      </div>

      {link && (
        <div className="flex flex-wrap gap-3 mt-4">

          <button
            type="button"
            onClick={copyLink}
            className="rounded-lg border border-zinc-700 px-4 py-2 text-sm"
          >
            Copy Membership Link
          </button>

          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium"
          >
            Open Membership Card
          </a>

        </div>
      )}

      {message && (
        <p
          role="status"
          className={`text-sm mt-3 ${
            message.success
              ? "text-emerald-400"
              : "text-red-400"
          }`}
        >
          {message.text}
        </p>
      )}

    </div>
  );
}

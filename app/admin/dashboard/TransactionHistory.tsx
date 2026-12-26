"use client";

import { useEffect, useState } from "react";

type RewardTransaction = {
  id: string;
  transaction_type: string;
  points_change: number;
  description: string;
  created_at: string;
};

type HistoryResult = {
  transactions: RewardTransaction[];
  total: number | null;
  page: number;
  limit: number;
};

type Props = {
  customerId: string;
  points: number;
  disabled?: boolean;
};

export default function TransactionHistory({
  customerId,
  points,
  disabled = false,
}: Props) {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);

  const [result, setResult] = useState<{
    key: string;
    data: HistoryResult | null;
    error: string;
  } | null>(null);

  const requestKey = `${customerId}:${page}:${points}:${refresh}`;

  useEffect(() => {
    if (!open) return;

    const controller = new AbortController();

    async function loadHistory() {
      try {
        const params = new URLSearchParams({
          customerId,
          page: String(page),
        });

        const response = await fetch(
          `/api/admin/transactions?${params.toString()}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            response.status === 401
              ? "Session expired. Please sign in again."
              : data.error || "Unable to load history."
          );
        }

        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,
            data,
            error: "",
          });
        }

      } catch (err) {
        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,
            data: null,
            error:
              err instanceof Error
                ? err.message
                : "Unable to load history.",
          });
        }
      }
    }

    loadHistory();

    return () => controller.abort();
  }, [open, customerId, page, requestKey]);

  const current = result?.key === requestKey ? result : null;
  const data = current?.data;

  const hasNext =
    data &&
    (data.total !== null
      ? page * data.limit < data.total
      : data.transactions.length === data.limit);

  function transactionLabel(type: string) {
    if (type === "earn") return "Points Earned";
    if (type === "redemption") return "Reward Redeemed";
    return "Manual Adjustment";
  }

  return (
    <div className="mt-3">

      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          setOpen(!open);

          if (!open) {
            setPage(1);
            setRefresh((value) => value + 1);
          }
        }}
        className="px-4 py-2 rounded-lg border border-zinc-600 text-zinc-300 hover:border-pink-500 disabled:opacity-40"
      >
        {open ? "Hide History" : "Transaction History"}
      </button>

      {open && (
        <div className="mt-4 bg-black border border-zinc-800 rounded-xl p-4">

          <div className="flex items-center justify-between gap-3 mb-4">
            <h3 className="font-bold text-lg">
              Transaction History
            </h3>

            <button
              type="button"
              onClick={() => setRefresh((value) => value + 1)}
              className="text-sm text-pink-400"
            >
              Refresh
            </button>
          </div>

          {!current && (
            <p role="status" className="text-zinc-400 text-sm py-5">
              Loading transactions...
            </p>
          )}

          {current?.error && (
            <p role="alert" className="text-red-400 text-sm">
              {current.error}
            </p>
          )}

          {data && data.transactions.length === 0 && (
            <p className="text-zinc-400 text-sm py-5">
              No transactions found.
            </p>
          )}

          {data && (
            <>
              <div className="space-y-3">

                {data.transactions.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="flex justify-between items-start gap-4 bg-zinc-900 rounded-lg p-4"
                  >
                    <div className="min-w-0">

                      <p className="text-xs text-purple-400">
                        {transactionLabel(transaction.transaction_type)}
                      </p>

                      <p className="text-sm font-medium mt-1 break-words">
                        {transaction.description}
                      </p>

                      <p className="text-xs text-zinc-500 mt-2">
                        {new Date(
                          transaction.created_at
                        ).toLocaleString("en-CA", {
                          timeZone: "America/Toronto",
                        })}
                      </p>

                    </div>

                    <p
                      className={`font-bold shrink-0 ${
                        transaction.points_change > 0
                          ? "text-emerald-400"
                          : "text-red-400"
                      }`}
                    >
                      {transaction.points_change > 0 ? "+" : ""}
                      {transaction.points_change} PTS
                    </p>
                  </div>
                ))}

              </div>

              <div className="flex justify-between items-center mt-4">

                <button
                  disabled={page === 1}
                  onClick={() => setPage((value) => value - 1)}
                  className="border border-zinc-700 rounded-lg px-3 py-2 text-sm disabled:opacity-30"
                >
                  Previous
                </button>

                <span className="text-zinc-400 text-sm">
                  Page {page}
                </span>

                <button
                  disabled={!hasNext}
                  onClick={() => setPage((value) => value + 1)}
                  className="border border-zinc-700 rounded-lg px-3 py-2 text-sm disabled:opacity-30"
                >
                  Next
                </button>

              </div>
            </>
          )}

        </div>
      )}
    </div>
  );
}

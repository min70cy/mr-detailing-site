"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import TransactionHistory from "./TransactionHistory";
import CardControls from "./CardControls";
type Customer = {
  id: string;
  member_number: number;
  full_name: string;
  phone: string;
  points: number;
  created_at: string;
};

type CustomerResult = {
  customers: Customer[];
  total: number | null;
  page: number;
  limit: number;
};

type PointType = "earn" | "adjustment" | "redemption";

type Transaction = {
  customerId: string;
  requestId: string;
  type: PointType;
  pointsChange: number;
  description: string;
};

export default function CustomerList() {
    const router = useRouter();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState({ search: "", page: 1 });
  const [data, setData] = useState<CustomerResult | null>(null);
  const [error, setError] = useState("");

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [pending, setPending] = useState<Transaction | null>(null);

  const [message, setMessage] = useState<{
    text: string;
    success: boolean;
  } | null>(null);

  const requestLock = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCustomers() {
      try {
        const params = new URLSearchParams({
          search: query.search,
          page: String(query.page),
        });

        const response = await fetch(
          `/api/admin/customers?${params.toString()}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        if (response.status === 401) {
          window.location.replace("/admin/login");
          return;
        }

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Unable to load customers.");
        }

        if (!controller.signal.aborted) {
          setData(result);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load customers."
          );
        }
      }
    }

    loadCustomers();

    return () => controller.abort();
  }, [query]);

  function loadPage(searchValue: string, page: number) {
    if (pending || requestLock.current) return;

    setData(null);
    setError("");
    setSelectedId(null);
    setMessage(null);
    setQuery({ search: searchValue, page });
  }

  function handleSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    let value = search.trim();

    if (/^[+\d().\s-]+$/.test(value)) {
      value = value.replace(/\D/g, "");
    }

    loadPage(value, 1);
  }

  async function submitTransaction(transaction: Transaction) {
    if (requestLock.current) return;

    requestLock.current = true;
    setSaving(true);
    setPending(transaction);
    setMessage(null);

    try {
      const response = await fetch("/api/admin/points", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(transaction),
        cache: "no-store",
      });

      const result = await response.json();

      if (
        response.ok &&
        result.success &&
        Number.isSafeInteger(result.points) &&
        result.points >= 0
      ) {
        setData((previous) =>
          previous
            ? {
                ...previous,
                customers: previous.customers.map((customer) =>
                  customer.id === transaction.customerId
                    ? { ...customer, points: result.points }
                    : customer
                ),
              }
            : previous
        );

        setPending(null);
        setAmount("");
        setReason("");

        setMessage({
          text: "Points updated successfully!",
          success: true,
        });
router.refresh();
        return;
      }

      if ([400, 403, 404, 409].includes(response.status)) {
        setPending(null);

        setMessage({
          text: result.error || "Transaction rejected.",
          success: false,
        });

        return;
      }

      if (response.status === 401) {
        setMessage({
          text: "Session expired. Sign in again in another tab, then retry here.",
          success: false,
        });

        return;
      }

      setMessage({
        text: "Transaction result could not be confirmed. Retry the same request.",
        success: false,
      });

    } catch {
      setMessage({
        text: "Connection interrupted. Retry the same request without leaving this page.",
        success: false,
      });
    } finally {
      requestLock.current = false;
      setSaving(false);
    }
  }

  function beginTransaction(
    customer: Customer,
    type: PointType,
    deduct = false
  ) {
    if (requestLock.current || pending) return;

    let pointsChange: number;
    let description: string;

    if (type === "redemption") {
      pointsChange = -500;
      description = "Redeemed $25 detailing reward";
    } else {
      const value = Number(amount);

      if (
        !Number.isSafeInteger(value) ||
        value <= 0 ||
        value > 100000
      ) {
        setMessage({
          text: "Enter a valid number of points.",
          success: false,
        });
        return;
      }

      pointsChange = deduct ? -value : value;
      description = reason.trim();

      if (!description) {
        setMessage({
          text: "Please enter a reason for this transaction.",
          success: false,
        });
        return;
      }
    }

    if (customer.points + pointsChange < 0) {
      setMessage({
        text: "Customer has insufficient points.",
        success: false,
      });
      return;
    }

    const action =
      type === "redemption"
        ? "Redeem 500 points for a $25 reward"
        : `${pointsChange > 0 ? "Add" : "Deduct"} ${Math.abs(pointsChange)} points`;

    if (!window.confirm(`${action} for ${customer.full_name}?`)) {
      return;
    }

    void submitTransaction({
      customerId: customer.id,
      requestId: crypto.randomUUID(),
      type,
      pointsChange,
      description,
    });
  }

  const locked = saving || pending !== null;

  const hasNextPage =
    data !== null &&
    (data.total !== null
      ? data.page * data.limit < data.total
      : data.customers.length === data.limit);

  return (
    <section className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5 md:p-6">

      <h2 className="text-xl font-bold mb-2">
        Customer Management
      </h2>

      <p className="text-zinc-400 text-sm mb-6">
        Manage members, loyalty points and rewards.
      </p>

      <form
        onSubmit={handleSearch}
        className="flex flex-col sm:flex-row gap-3 mb-6"
      >
        <input
          type="search"
          aria-label="Search customers"
          value={search}
          disabled={locked}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, phone or member ID"
          maxLength={80}
          className="flex-1 min-w-0 bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white"
        />

        <button
          type="submit"
          disabled={locked}
          className="px-6 py-3 font-bold rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 disabled:opacity-40"
        >
          Search
        </button>

        <button
          type="button"
          disabled={locked}
          onClick={() => {
            setSearch("");
            loadPage("", 1);
          }}
          className="px-5 py-3 rounded-xl border border-zinc-700 disabled:opacity-40"
        >
          Clear
        </button>
      </form>

      {error && (
        <p role="alert" className="text-red-400 py-5">
          {error}
        </p>
      )}

      {!data && !error && (
        <p role="status" className="text-zinc-400 text-center py-10">
          Loading customers...
        </p>
      )}

      {data && (
        <>
          <p className="text-zinc-400 text-sm mb-4">
            {data.total ?? data.customers.length}
            {data.total === null ? " members on this page" : " members found"}
          </p>

          {data.customers.length === 0 && (
            <p className="text-zinc-400 text-center py-10">
              No customers found.
            </p>
          )}

          <div className="space-y-3">

            {data.customers.map((customer) => (
              <div
                key={customer.id}
                className="bg-zinc-900 border border-zinc-800 rounded-xl p-5"
              >
                <div className="flex justify-between items-start gap-4">

                  <div className="min-w-0">
                    <p className="text-xs text-purple-400 mb-2">
                      MEMBER #{String(customer.member_number).padStart(4, "0")}
                    </p>

                    <h3 className="font-bold text-lg break-words">
                      {customer.full_name}
                    </h3>

                    <p className="text-zinc-400 text-sm mt-1">
                      {customer.phone}
                    </p>

                    <p className="text-zinc-500 text-xs mt-3">
                      Joined{" "}
                      {new Date(customer.created_at).toLocaleDateString(
                        "en-CA",
                        { timeZone: "America/Toronto" }
                      )}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-2xl font-bold text-pink-400">
                      {customer.points.toLocaleString()}
                    </p>

                    <p className="text-xs text-zinc-400">
                      POINTS
                    </p>
                  </div>

                </div>

                <button
                  disabled={locked}
                  onClick={() => {
                    setSelectedId(
                      selectedId === customer.id ? null : customer.id
                    );
                    setAmount("");
                    setReason("");
                    setMessage(null);
                  }}
                  className="mt-5 px-4 py-2 rounded-lg border border-purple-500 text-purple-400 disabled:opacity-40"
                >
                  {selectedId === customer.id
                    ? "Close"
                    : "Manage Points"}
                </button>
<TransactionHistory
  customerId={customer.id}
  points={customer.points}
  disabled={locked}
/>
                <CardControls
  customerId={customer.id}
  customerName={customer.full_name}
  disabled={locked}
/>
                {selectedId === customer.id && (
                  <div className="mt-5 pt-5 border-t border-zinc-700 space-y-4">

                    <label className="block text-sm text-zinc-300">
                      Points
                      <input
                        type="number"
                        min="1"
                        max="100000"
                        step="1"
                        value={amount}
                        disabled={locked}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="Enter points"
                        className="block w-full mt-2 bg-black border border-zinc-700 rounded-lg p-3"
                      />
                    </label>

                    <label className="block text-sm text-zinc-300">
                      Transaction reason
                      <input
                        type="text"
                        value={reason}
                        disabled={locked}
                        onChange={(e) => setReason(e.target.value)}
                        maxLength={200}
                        placeholder="Example: Gold detailing package"
                        className="block w-full mt-2 bg-black border border-zinc-700 rounded-lg p-3"
                      />
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                      <button
                        disabled={locked}
                        onClick={() =>
                          beginTransaction(customer, "earn")
                        }
                        className="bg-emerald-600 hover:bg-emerald-700 rounded-lg p-3 font-bold disabled:opacity-40"
                      >
                        + Add Points
                      </button>

                      <button
                        disabled={locked}
                        onClick={() =>
                          beginTransaction(customer, "adjustment", true)
                        }
                        className="bg-red-600 hover:bg-red-700 rounded-lg p-3 font-bold disabled:opacity-40"
                      >
                        − Deduct Points
                      </button>

                    </div>

                    <button
                      disabled={locked || customer.points < 500}
                      onClick={() =>
                        beginTransaction(customer, "redemption")
                      }
                      className="w-full bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg p-3 font-bold disabled:opacity-40"
                    >
                      Redeem $25 Reward — 500 Points
                    </button>

                    {saving && (
                      <p role="status" className="text-zinc-400 text-sm">
                        Updating points...
                      </p>
                    )}

                    {message && (
                      <p
                        role="status"
                        className={`text-sm ${
                          message.success
                            ? "text-emerald-400"
                            : "text-red-400"
                        }`}
                      >
                        {message.text}
                      </p>
                    )}

                    {pending && !saving && (
                      <div className="space-y-3">
                        <button
                          onClick={() => submitTransaction(pending)}
                          className="w-full rounded-lg bg-orange-600 p-3 font-bold"
                        >
                          Retry Same Transaction
                        </button>

                        <a
                          href="/admin/login"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block text-sm text-pink-400"
                        >
                          Sign in again if your session expired
                        </a>
                      </div>
                    )}

                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center mt-6 gap-3">

            <button
              disabled={locked || query.page === 1}
              onClick={() =>
                loadPage(query.search, query.page - 1)
              }
              className="border border-zinc-700 rounded-lg px-4 py-2 disabled:opacity-30"
            >
              Previous
            </button>

            <p className="text-sm text-zinc-400">
              Page {query.page}
            </p>

            <button
              disabled={locked || !hasNextPage}
              onClick={() =>
                loadPage(query.search, query.page + 1)
              }
              className="border border-zinc-700 rounded-lg px-4 py-2 disabled:opacity-30"
            >
              Next
            </button>

          </div>
        </>
      )}
    </section>
  );
}

"use client";

import { useEffect, useState, type FormEvent } from "react";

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

export default function CustomerList() {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState({
    search: "",
    page: 1,
  });

  const [data, setData] = useState<CustomerResult | null>(null);
  const [error, setError] = useState("");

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
          throw new Error(
            result.error || "Unable to load customers."
          );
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
    setData(null);
    setError("");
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
        View and search your registered rewards members.
      </p>

      <form
        onSubmit={handleSearch}
        className="flex flex-col sm:flex-row gap-3 mb-6"
      >
        <input
          type="search"
          aria-label="Search customers"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, phone or member ID"
          maxLength={80}
          className="flex-1 min-w-0 bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-white"
        />

        <button
          type="submit"
          className="px-6 py-3 font-bold rounded-xl bg-gradient-to-r from-purple-600 to-pink-600"
        >
          Search
        </button>

        <button
          type="button"
          onClick={() => {
            setSearch("");
            loadPage("", 1);
          }}
          className="px-5 py-3 rounded-xl border border-zinc-700"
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
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center mt-6 gap-3">
            <button
              disabled={query.page === 1}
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
              disabled={!hasNextPage}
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

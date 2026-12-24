"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, ChevronRight as Go, Search, UserPlus, Users } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { EmptyState, ErrorPanel, PageHeader, PageLoader } from "../(component)/ui";
import { formatCount } from "../libs/format";
import { IEmployee } from "../types";

type Show = "people" | "shared" | "left" | "all";

const TABS: { id: Show; label: string }[] = [
  { id: "people", label: "People" },
  { id: "shared", label: "Teams and stores" },
  { id: "left", label: "Left" },
  { id: "all", label: "All" },
];

const PAGE_SIZE = 25;
const COLS = "lg:grid-cols-[minmax(0,1fr)_200px_90px_90px_16px]";

function Directory() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const isStaff = user?.role === "admin" || user?.role === "engineer";

  // The URL holds the search, so Back from a person returns to the same list.
  const show = (TABS.some((t) => t.id === params.get("show")) ? params.get("show") : "people") as Show;
  const sort = params.get("sort") === "assets" ? "assets" : "name";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const urlQuery = params.get("q") ?? "";

  const [query, setQuery] = useState(urlQuery);
  const [employees, setEmployees] = useState<IEmployee[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reviewCount, setReviewCount] = useState<number | null>(null);

  const setParams = (next: Record<string, string | number | null>) => {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v === null || v === "" || (k === "page" && v === 1) || (k === "show" && v === "people") || (k === "sort" && v === "name")) sp.delete(k);
      else sp.set(k, String(v));
    }
    const qs = sp.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
  }, [authLoading, user, router]);

  // Typing updates the URL after a pause.
  useEffect(() => {
    if (query === urlQuery) return;
    const t = setTimeout(() => setParams({ q: query.trim() || null, page: 1 }), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  useEffect(() => {
    if (!user || !isStaff) return;
    const ctrl = new AbortController();
    setLoading(true);
    setError("");
    const qs = new URLSearchParams({ show, sort, page: String(page), limit: String(PAGE_SIZE) });
    if (urlQuery.trim()) qs.set("q", urlQuery.trim());
    fetch(`/api/employees?${qs}`, { credentials: "include", cache: "no-store", signal: ctrl.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        setEmployees(data.employees);
        setTotal(data.total);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setError("The directory could not load. Check your connection and try again.");
        setLoading(false);
      });
    return () => ctrl.abort();
  }, [user, isStaff, show, sort, page, urlQuery]);

  useEffect(() => {
    if (!isStaff) return;
    fetch("/api/employees/review", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setReviewCount(d ? d.pairs.length : null))
      .catch(() => setReviewCount(null));
  }, [isStaff]);

  if (authLoading || !user) return <PageLoader />;

  if (!isStaff) {
    return (
      <ErrorPanel
        title="The staff directory is for IT staff"
        body="Your own equipment is listed under Assets."
        action={
          <Link href="/assets" className="btn">
            My equipment
          </Link>
        }
      />
    );
  }

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const start = (page - 1) * PAGE_SIZE;

  return (
    <div className="page">
      <PageHeader
        title="Employees"
        subtitle="Everyone who holds company equipment, including staff without an app login."
        action={
          <>
            {reviewCount ? (
              <Link href="/employees/review" className="btn-secondary flex-1 sm:flex-none">
                <Users className="h-4 w-4" aria-hidden />
                Possible duplicates
                <span className="pill bg-amber-50 px-2 py-0.5 text-amber-800">{reviewCount}</span>
              </Link>
            ) : null}
            <Link href="/employees/new" className="btn flex-1 sm:flex-none">
              <UserPlus className="h-4 w-4" aria-hidden />
              Add person
            </Link>
          </>
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar flex gap-1 overflow-x-auto rounded-xl bg-gray-100 p-1 sm:self-start" role="tablist" aria-label="Show">
          {TABS.map((t) => {
            const active = show === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setParams({ show: t.id, page: 1 })}
                className={`flex h-10 shrink-0 items-center justify-center rounded-lg px-4 text-sm font-medium transition-colors ${
                  active ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="relative sm:w-80">
            <span className="sr-only">Search people</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 mt-[3px] h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Name, code, site or job title"
              className="!pl-10"
            />
          </label>
          <label className="sm:w-44">
            <span className="sr-only">Sort</span>
            <select value={sort} onChange={(e) => setParams({ sort: e.target.value, page: 1 })}>
              <option value="name">By name</option>
              <option value="assets">Most assets first</option>
            </select>
          </label>
        </div>
      </div>

      {error ? (
        <div className="surface mt-4 p-8 text-center">
          <p className="text-gray-600">{error}</p>
        </div>
      ) : (
        <div className="surface mt-4 overflow-hidden">
          <div className={`hidden border-b border-gray-100 px-5 py-3 text-xs font-medium text-gray-500 lg:grid lg:gap-6 ${COLS}`}>
            <span>Name</span>
            <span>Usual site</span>
            <span className="text-right">Assets</span>
            <span className="text-right">Licences</span>
            <span />
          </div>

          {loading ? (
            <div className="space-y-px" aria-busy="true">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-[68px] animate-pulse border-b border-gray-50 bg-gray-50/60" />
              ))}
            </div>
          ) : employees.length === 0 ? (
            urlQuery ? (
              <EmptyState
                icon={<Search className="h-5 w-5" />}
                title="No one matches"
                body="Try part of the name, the employee code or the site. Other tabs may have them."
                action={
                  <button type="button" onClick={() => setQuery("")} className="btn-secondary">
                    Clear search
                  </button>
                }
              />
            ) : (
              <EmptyState title="No one here yet" body="People are added when an asset is handed to them, or with Add person." />
            )
          ) : (
            <ul className="divide-y divide-gray-100">
              {employees.map((e) => (
                <li key={e._id}>
                  <Link
                    href={`/employees/${e._id}`}
                    className={`group block px-4 py-4 transition-colors hover:bg-gray-50 sm:px-5 lg:grid lg:items-center lg:gap-6 ${COLS}`}
                  >
                    <div className="min-w-0">
                      <p className="flex items-center gap-2">
                        <span className="truncate text-[15px] font-medium text-gray-900 group-hover:text-blue-700">{e.fullName}</span>
                        {e.loginEmail && <span className="pill bg-blue-50 text-blue-700">Has login</span>}
                        {!e.active && <span className="pill bg-gray-100 text-gray-600">Left</span>}
                      </p>
                      <p className="mt-0.5 truncate text-sm text-gray-500">
                        {[e.employeeCode, e.designation].filter(Boolean).join(" · ") || "No employee code"}
                      </p>
                    </div>
                    <p className="mt-1 truncate text-sm text-gray-700 lg:mt-0">
                      <span className="lg:hidden">
                        {[e.location, `${e.assetCount} asset${e.assetCount === 1 ? "" : "s"}`, e.licenceCount ? `${e.licenceCount} licence${e.licenceCount === 1 ? "" : "s"}` : ""]
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                      <span className="hidden lg:inline">{e.location || <span className="text-gray-400">Not recorded</span>}</span>
                    </p>
                    <span className={`tabular hidden text-right text-sm lg:block ${e.assetCount ? "text-gray-900" : "text-gray-400"}`}>{e.assetCount}</span>
                    <span className={`tabular hidden text-right text-sm lg:block ${e.licenceCount ? "text-gray-900" : "text-gray-400"}`}>{e.licenceCount}</span>
                    <Go className="hidden h-4 w-4 text-gray-300 transition-transform group-hover:translate-x-0.5 group-hover:text-gray-500 lg:block" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {!loading && total > 0 && (
        <div className="mt-3 flex items-center justify-between gap-4">
          <p className="tabular text-sm text-gray-500">
            {formatCount(start + 1)}–{formatCount(Math.min(start + PAGE_SIZE, total))} of {formatCount(total)}
          </p>
          {pages > 1 && (
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => setParams({ page: page - 1 })} disabled={page === 1} className="btn-ghost w-11 px-0">
                <ChevronLeft className="h-4 w-4" aria-hidden />
                <span className="sr-only">Previous page</span>
              </button>
              <span className="tabular px-2 text-sm text-gray-600">
                Page {page} of {pages}
              </span>
              <button type="button" onClick={() => setParams({ page: page + 1 })} disabled={page >= pages} className="btn-ghost w-11 px-0">
                <ChevronRight className="h-4 w-4" aria-hidden />
                <span className="sr-only">Next page</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function EmployeesPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Directory />
    </Suspense>
  );
}

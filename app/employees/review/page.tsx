"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, GitMerge } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { EmptyState, ErrorPanel, PageHeader, PageLoader } from "../../(component)/ui";
import { IEmployee } from "../../types";

interface Pair {
  reason: string;
  similarity: number;
  a: IEmployee;
  b: IEmployee;
}

const key = (p: Pair) => `${p.a._id}:${p.b._id}`;

function Person({ e }: { e: IEmployee }) {
  const holds = [
    `${e.assetCount} asset${e.assetCount === 1 ? "" : "s"}`,
    e.licenceCount ? `${e.licenceCount} licence${e.licenceCount === 1 ? "" : "s"}` : "",
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <div className="min-w-0 flex-1 rounded-xl border border-gray-200 px-4 py-3">
      <Link href={`/employees/${e._id}`} className="block truncate text-[15px] font-medium text-gray-900 hover:text-blue-700">
        {e.fullName}
      </Link>
      <p className="tabular mt-0.5 truncate text-sm text-gray-500">
        {[e.employeeCode || "No code", e.location].filter(Boolean).join(" · ")}
      </p>
      <p className="mt-1 text-sm text-gray-700">{holds}</p>
      {e.otherNames.length > 0 && <p className="mt-1 truncate text-xs text-gray-500">Also {e.otherNames.join(", ")}</p>}
    </div>
  );
}

/**
 * Rows in the directory that may be one person: the same employee code on
 * two names, or look-alike names. Merging keeps one record and moves the
 * other's devices, history and licences onto it.
 */
const ReviewPage: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const isStaff = user?.role === "admin" || user?.role === "engineer";
  const isAdmin = user?.role === "admin";

  const [pairs, setPairs] = useState<Pair[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
  }, [authLoading, user, router]);

  const load = async () => {
    try {
      const res = await fetch("/api/employees/review", { credentials: "include", cache: "no-store" });
      if (!res.ok) throw new Error();
      setPairs((await res.json()).pairs);
    } catch {
      setError("The list could not load. Check your connection and try again.");
    }
  };

  useEffect(() => {
    if (isStaff) load();
  }, [isStaff]);

  const merge = async (pair: Pair, keep: IEmployee, remove: IEmployee) => {
    const ok = window.confirm(
      `Merge “${remove.fullName}” into “${keep.fullName}”?\n\nTheir ${remove.assetCount} asset(s), history and licences move to ${keep.fullName}, and “${remove.fullName}” is kept as another spelling. This cannot be undone.`
    );
    if (!ok) return;
    setBusy(key(pair));
    setActionError("");
    try {
      const res = await fetch("/api/employees/merge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ keepId: keep._id, removeId: remove._id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "The two records could not be merged.");
      setNotice(`Merged into ${keep.fullName}.`);
      await load();
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setBusy(null);
    }
  };

  if (authLoading || !user) return <PageLoader />;
  if (!isStaff) return <ErrorPanel title="This page is for IT staff" body="Your own equipment is listed under Assets." />;
  if (error) return <ErrorPanel title="Possible duplicates did not load" body={error} />;
  if (!pairs) return <PageLoader label="Loading" />;

  const sameCode = pairs.filter((p) => p.reason === "Same employee code");
  const similar = pairs.filter((p) => p.reason !== "Same employee code");

  const group = (title: string, body: string, list: Pair[]) =>
    list.length > 0 && (
      <section className="space-y-3">
        <div>
          <h2 className="section-title">
            {title} <span className="tabular font-normal text-gray-500">{list.length}</span>
          </h2>
          <p className="mt-1 text-sm text-gray-500">{body}</p>
        </div>
        <ul className="space-y-3">
          {list.map((p) => (
            <li key={key(p)} className="surface p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row">
                <Person e={p.a} />
                <Person e={p.b} />
              </div>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="tabular text-xs text-gray-500">Names {Math.round(p.similarity * 100)}% alike</p>
                {isAdmin && (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <button type="button" onClick={() => merge(p, p.a, p.b)} disabled={!!busy} className="btn-secondary h-10">
                      <GitMerge className="h-4 w-4" aria-hidden />
                      Keep {p.a.fullName.split(" ")[0]}
                      <span className="sr-only">, merge {p.b.fullName} into it</span>
                    </button>
                    <button type="button" onClick={() => merge(p, p.b, p.a)} disabled={!!busy} className="btn-secondary h-10">
                      <GitMerge className="h-4 w-4" aria-hidden />
                      Keep {p.b.fullName.split(" ")[0]}
                      <span className="sr-only">, merge {p.a.fullName} into it</span>
                    </button>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
    );

  return (
    <div className="page-narrow">
      <Link href="/employees" className="-ml-2 mb-4 inline-flex h-10 items-center gap-1.5 rounded-lg px-2 text-sm text-gray-600 hover:text-gray-900">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Employees
      </Link>
      <PageHeader
        title="Possible duplicates"
        subtitle={
          isAdmin
            ? "Check each pair. If it is one person, keep the better record; the other's equipment moves onto it."
            : "An admin can merge pairs that turn out to be one person."
        }
      />

      {notice && (
        <p className="alert-success mb-4 flex items-center gap-2" role="status">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
          {notice}
        </p>
      )}
      {actionError && (
        <p className="alert-error mb-4" role="alert">
          {actionError}
        </p>
      )}

      {pairs.length === 0 ? (
        <div className="surface">
          <EmptyState icon={<CheckCircle2 className="h-5 w-5" />} title="Nothing to check" body="No shared codes or look-alike names in the directory." />
        </div>
      ) : (
        <div className="space-y-10">
          {group("Same employee code", "One code on two names. Often a typo, sometimes a reused code.", sameCode)}
          {group("Similar names", "Look-alike spellings where the codes do not rule it out.", similar)}
        </div>
      )}
    </div>
  );
};

export default ReviewPage;

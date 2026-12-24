"use client";

import React, { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, CheckCircle2, KeyRound, LogIn, Pencil } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import EmployeeForm from "../../(component)/EmployeeForm";
import { AssetStatusBadge, assetName } from "../../(component)/AssetTable";
import { ErrorPanel, PageLoader } from "../../(component)/ui";
import { daysBetween, formatDate, formatDuration, humanize } from "../../libs/format";
import { IAsset, IAssetMove, IEmployee, ISoftwareLicence } from "../../types";

interface Detail {
  employee: IEmployee;
  assets: IAsset[];
  history: IAssetMove[];
  licences: ISoftwareLicence[];
  canSeeLicences: boolean;
}

function Section({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  return (
    <section className="surface overflow-hidden">
      <div className="flex items-baseline justify-between gap-4 px-5 pt-5 sm:px-6">
        <h2 className="section-title">{title}</h2>
        {count != null && <span className="tabular text-sm text-gray-500">{count}</span>}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function pastWhen(m: IAssetMove) {
  if (!m.startedOn) return m.imported ? "From the register, dates not recorded" : "Dates not recorded";
  if (!m.endedOn) return `From ${formatDate(m.startedOn)}`;
  return `${formatDate(m.startedOn)} to ${formatDate(m.endedOn)}, ${formatDuration(daysBetween(m.startedOn, m.endedOn))}`;
}

const EmployeeDetailPage = ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = use(params);
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const isStaff = user?.role === "admin" || user?.role === "engineer";
  const isAdmin = user?.role === "admin";

  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [returning, setReturning] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/employees/${id}`, { credentials: "include", cache: "no-store" });
      if (res.status === 404 || res.status === 400) throw new Error("This person is not in the directory, or was merged into another record.");
      if (!res.ok) throw new Error("The details could not load. Check your connection and try again.");
      setDetail(await res.json());
    } catch (err: any) {
      setError(err.message);
    }
  }, [id]);

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
  }, [authLoading, user, router]);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 6000);
    return () => clearTimeout(t);
  }, [notice]);

  // Quick return from this page: today, kept where it is, condition unchanged.
  const takeBack = async (asset: IAsset) => {
    if (!window.confirm(`Take ${assetName(asset)} back to the store today?`)) return;
    setReturning(asset._id);
    setActionError("");
    try {
      const res = await fetch(`/api/assets/${asset._id}/checkin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "The asset could not be taken back.");
      setNotice(`${assetName(asset)} is back in the store.`);
      await load();
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setReturning(null);
    }
  };

  if (authLoading || !user) return <PageLoader />;

  if (error) {
    return (
      <ErrorPanel
        title="Person not found"
        body={error}
        action={
          <Link href={isStaff ? "/employees" : "/assets"} className="btn">
            {isStaff ? "Back to employees" : "My equipment"}
          </Link>
        }
      />
    );
  }

  if (!detail) return <PageLoader label="Loading" />;

  const { employee: e, assets, history, licences, canSeeLicences } = detail;
  const facts = [e.employeeCode, e.designation, e.location].filter(Boolean);

  return (
    <div className="page-narrow">
      {isStaff && (
        <Link href="/employees" className="-ml-2 mb-4 inline-flex h-10 items-center gap-1.5 rounded-lg px-2 text-sm text-gray-600 hover:text-gray-900">
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Employees
        </Link>
      )}

      <header className="mb-6">
        <div className="flex flex-wrap items-center gap-2">
          {e.isShared && <span className="pill bg-gray-100 text-gray-700">Team or store</span>}
          {!e.active && <span className="pill bg-gray-100 text-gray-700">Left the company</span>}
          {e.loginEmail && <span className="pill bg-blue-50 text-blue-700">Login: {e.loginEmail}</span>}
        </div>
        <div className="mt-3 flex items-start justify-between gap-4">
          <h1 className="display text-[1.75rem] sm:text-4xl">{e.fullName}</h1>
          {isStaff && !editing && (
            <button type="button" onClick={() => setEditing(true)} className="btn-secondary shrink-0">
              <Pencil className="h-4 w-4" aria-hidden />
              Edit
            </button>
          )}
        </div>
        {facts.length > 0 && <p className="tabular mt-2 text-base text-gray-600">{facts.join(" · ")}</p>}
        {e.otherNames.length > 0 && (
          <p className="mt-1 text-sm text-gray-500">Also written as {e.otherNames.join(", ")}</p>
        )}
        {e.notes && <p className="mt-2 text-sm text-gray-700">{e.notes}</p>}
      </header>

      <div className="space-y-4">
        {editing && (
          <section className="surface p-5 sm:p-6">
            <h2 className="section-title mb-5">Details</h2>
            <EmployeeForm
              employee={e}
              isAdmin={isAdmin}
              onCancel={() => setEditing(false)}
              onSaved={(updated) => {
                setEditing(false);
                setNotice("Saved.");
                setDetail((d) => (d ? { ...d, employee: updated } : d));
              }}
            />
          </section>
        )}

        {notice && (
          <p className="alert-success flex items-center gap-2" role="status">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
            {notice}
          </p>
        )}
        {actionError && (
          <p className="alert-error" role="alert">
            {actionError}
          </p>
        )}

        {!e.active && assets.length > 0 && (
          <p className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            Marked as left, but still has {assets.length} asset{assets.length === 1 ? "" : "s"}. Take {assets.length === 1 ? "it" : "them"} back below.
          </p>
        )}

        <Section title="Has now" count={assets.length}>
          {assets.length === 0 ? (
            <p className="px-5 pb-5 text-sm text-gray-500 sm:px-6">Nothing at the moment.</p>
          ) : (
            <ul className="divide-y divide-gray-100 border-t border-gray-100">
              {assets.map((a) => (
                <li key={a._id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <Link href={`/assets/${a._id}`} className="group min-w-0">
                    <p className="truncate text-[15px] font-medium text-gray-900 group-hover:text-blue-700">{assetName(a)}</p>
                    <p className="mt-0.5 truncate text-sm text-gray-500">
                      <span className="tabular">{a.assetTag || a.assetNumber}</span>
                      {a.serialNumber && <span className="tabular"> · S/N {a.serialNumber}</span>}
                      {a.location && <span> · {a.location}</span>}
                      {a.assignedDate && <span> · since {formatDate(a.assignedDate)}</span>}
                    </p>
                  </Link>
                  <div className="flex shrink-0 items-center gap-3">
                    <AssetStatusBadge status={a.assetStatus} />
                    {isStaff && (
                      <button
                        type="button"
                        onClick={() => takeBack(a)}
                        disabled={returning === a._id}
                        className="btn-secondary h-10"
                      >
                        <LogIn className="h-4 w-4" aria-hidden />
                        {returning === a._id ? "Taking back..." : "Take back"}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>

        {canSeeLicences && (
          <Section title="Software licences" count={licences.length}>
            {licences.length === 0 ? (
              <p className="px-5 pb-5 text-sm text-gray-500 sm:px-6">None recorded.</p>
            ) : (
              <ul className="divide-y divide-gray-100 border-t border-gray-100">
                {licences.map((l) => (
                  <li key={l._id} className="flex items-start gap-3 px-5 py-4 sm:px-6">
                    <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" aria-hidden />
                    <div className="min-w-0">
                      <p className="text-[15px] text-gray-900">{l.softwareName || "Unnamed software"}</p>
                      <p className="mt-0.5 text-sm text-gray-500">
                        {[l.vendor, l.issuedOn ? `issued ${formatDate(l.issuedOn)}` : "", l.assetTag ? `on ${l.assetTag}` : ""]
                          .filter(Boolean)
                          .join(" · ")}
                        {l.assetId && (
                          <>
                            {" · "}
                            <Link href={`/assets/${l.assetId}`} className="text-blue-700 hover:underline">
                              open device
                            </Link>
                          </>
                        )}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        )}

        {isStaff && (
          <Section title="Had before" count={history.length}>
            {history.length === 0 ? (
              <p className="px-5 pb-5 text-sm text-gray-500 sm:px-6">No earlier hand-overs recorded.</p>
            ) : (
              <ul className="divide-y divide-gray-100 border-t border-gray-100">
                {history.map((m) => (
                  <li key={m._id} className="px-5 py-4 sm:px-6">
                    {m.asset ? (
                      <Link href={`/assets/${m.asset._id}`} className="text-[15px] font-medium text-gray-900 hover:text-blue-700">
                        {assetName(m.asset as IAsset)}
                      </Link>
                    ) : (
                      <span className="text-[15px] text-gray-900">An asset</span>
                    )}
                    {m.asset && (
                      <span className="tabular ml-2 text-sm text-gray-500">
                        {m.asset.assetTag || m.asset.assetNumber || humanize(m.asset.category)}
                      </span>
                    )}
                    <p className="mt-0.5 text-sm text-gray-500">
                      {pastWhen(m)}
                      {m.location && ` · ${m.location}`}
                    </p>
                    {m.notes && <p className="mt-1 text-sm text-gray-700">{m.notes}</p>}
                  </li>
                ))}
              </ul>
            )}
          </Section>
        )}
      </div>
    </div>
  );
};

export default EmployeeDetailPage;

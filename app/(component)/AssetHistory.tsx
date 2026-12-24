"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { IAssetMove } from "../types";
import { daysBetween, formatDate, formatDuration, personName } from "../libs/format";

const SHOWN = 6;

/** "19 Dec 2026 to 22 Dec 2026, 3 days", "Since 19 Dec 2026", ... */
function when(m: IAssetMove) {
  if (!m.startedOn) {
    if (m.imported) return m.isCurrent ? "Now, from the register (no date)" : "Earlier, from the register (no date)";
    return m.isCurrent ? "Now" : "Earlier";
  }
  if (m.isCurrent) return `Since ${formatDate(m.startedOn)}, ${formatDuration(daysBetween(m.startedOn))}`;
  if (!m.endedOn) return `From ${formatDate(m.startedOn)}`;
  return `${formatDate(m.startedOn)} to ${formatDate(m.endedOn)}, ${formatDuration(daysBetween(m.startedOn, m.endedOn))}`;
}

/**
 * Everyone who has held the asset, newest first. Rows with no holder are
 * stretches in the store. `refreshKey` reloads it after a hand-over.
 */
const AssetHistory: React.FC<{ assetId: string; refreshKey?: unknown }> = ({ assetId, refreshKey }) => {
  const [history, setHistory] = useState<IAssetMove[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/assets/${assetId}/history`, { credentials: "include", cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json();
        if (!cancelled) {
          setHistory(data.history);
          setFailed(false);
        }
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [assetId, refreshKey]);

  const rows = history ? (showAll ? history : history.slice(0, SHOWN)) : [];

  return (
    <section className="surface p-5 sm:p-6" aria-labelledby="history-title">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="history-title" className="section-title">
          History
        </h2>
        {history && history.length > 0 && (
          <span className="tabular text-sm text-gray-500">
            {history.length} {history.length === 1 ? "entry" : "entries"}
          </span>
        )}
      </div>

      {failed ? (
        <p className="mt-4 text-sm text-gray-500">The history could not load. Reload the page to try again.</p>
      ) : !history ? (
        <div className="mt-5 space-y-4" aria-hidden>
          {[0, 1].map((i) => (
            <div key={i} className="h-10 animate-pulse rounded-lg bg-gray-100" />
          ))}
        </div>
      ) : history.length === 0 ? (
        <p className="mt-4 text-sm text-gray-500">
          Nothing recorded yet. Hand-overs and returns show here from now on.
        </p>
      ) : (
        <>
          <ol className="relative mt-5 space-y-5 border-l border-gray-200 pl-6">
            {rows.map((m) => {
              const inStore = !m.holderName;
              return (
                <li key={m._id} className="relative">
                  <span
                    className={`absolute -left-[31px] top-1 h-3 w-3 rounded-full border-2 border-white ring-1 ${
                      m.isCurrent ? "bg-blue-600 ring-blue-600" : inStore ? "bg-gray-200 ring-gray-300" : "bg-white ring-gray-400"
                    }`}
                    aria-hidden
                  />
                  <p className="text-[15px] text-gray-900">
                    {inStore ? (
                      <span className="text-gray-600">In the store</span>
                    ) : m.employeeId ? (
                      <Link href={`/employees/${m.employeeId}`} className="font-medium hover:text-blue-700 hover:underline">
                        {m.holderName}
                      </Link>
                    ) : (
                      <span className="font-medium">{m.holderName}</span>
                    )}
                    {m.employeeCode && <span className="tabular ml-2 text-sm text-gray-500">{m.employeeCode}</span>}
                    {m.location && <span className="text-gray-500"> at {m.location}</span>}
                    {m.isCurrent && <span className="pill ml-2 bg-blue-50 text-blue-700">Now</span>}
                  </p>
                  <p className="mt-0.5 text-sm text-gray-500">{when(m)}</p>
                  {m.notes && <p className="mt-1 text-sm text-gray-700">{m.notes}</p>}
                  {m.recordedBy && !m.imported && (
                    <p className="mt-0.5 text-xs text-gray-400">Recorded by {personName(m.recordedBy)}</p>
                  )}
                </li>
              );
            })}
          </ol>
          {history.length > SHOWN && (
            <button type="button" onClick={() => setShowAll((s) => !s)} className="btn-ghost -ml-2 mt-4 h-10">
              {showAll ? "Show fewer" : `Show all ${history.length}`}
            </button>
          )}
        </>
      )}
    </section>
  );
};

export default AssetHistory;

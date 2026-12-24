"use client";

import React, { useEffect, useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRightLeft, CalendarClock, RefreshCw, Table2, BarChart3 } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { ASSET_STATUS, AssetStatusBadge, assetName } from "../(component)/AssetTable";
import { ErrorPanel, PageHeader, PageLoader } from "../(component)/ui";
import { formatCount, formatDate, formatDateTime, formatMoney, humanize, relativeDay } from "../libs/format";
import { AssetOverview, OverviewGroup } from "../types";

// Two steps of the app's blue (validated as an ordinal pair on white):
// handed out is the darker, in the store the lighter.
const IN_USE = "#1d4ed8";
const IN_STORE = "#60a5fa";

const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

/** "87%", and "<1%" rather than a misleading "0%" for a small share. */
const share = (part: number, whole: number) => (part > 0 && pct(part, whole) === 0 ? "<1%" : `${pct(part, whole)}%`);

/** "AED 1.2M", "AED 845K": money for a tile, the exact figure in its title. */
function compactMoney(n: number) {
  if (n >= 1_000_000) return `AED ${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M`;
  if (n >= 10_000) return `AED ${Math.round(n / 1000)}K`;
  return formatMoney(n);
}

function StatTile({ label, value, title, detail, tone }: { label: string; value: string; title?: string; detail?: React.ReactNode; tone?: "warn" }) {
  return (
    <div className="surface p-5">
      <p className="flex items-center gap-1.5 text-sm text-gray-500">
        {tone === "warn" && <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden />}
        {label}
      </p>
      <p className="mt-1.5 text-2xl font-semibold text-gray-900" title={title}>
        {value}
      </p>
      {detail && <p className="mt-1 text-sm text-gray-500">{detail}</p>}
    </div>
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-gray-600" aria-hidden>
      <span className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-sm" style={{ background: IN_USE }} />
        Handed out
      </span>
      <span className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-sm" style={{ background: IN_STORE }} />
        In the store or not in use
      </span>
    </div>
  );
}

/**
 * Ranked bars, one per group, longest first. Each bar splits into handed out
 * and the rest; the count is at the end, the split in the tooltip and the
 * table view.
 */
function BarList({
  title,
  rows,
  label = (k) => k,
  showValue,
  note,
}: {
  title: string;
  rows: OverviewGroup[];
  label?: (key: string) => string;
  showValue?: boolean;
  note?: string;
}) {
  const id = useId();
  const [asTable, setAsTable] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const max = Math.max(1, ...rows.map((r) => r.count));

  return (
    <section className="surface p-5 sm:p-6" aria-labelledby={`${id}-t`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id={`${id}-t`} className="section-title">
            {title}
          </h2>
          {note && <p className="mt-1 text-sm text-gray-500">{note}</p>}
        </div>
        <button
          type="button"
          onClick={() => setAsTable((t) => !t)}
          className="btn-ghost h-9 shrink-0 px-2.5"
          aria-pressed={asTable}
        >
          {asTable ? <BarChart3 className="h-4 w-4" aria-hidden /> : <Table2 className="h-4 w-4" aria-hidden />}
          {asTable ? "Chart" : "Table"}
        </button>
      </div>

      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-gray-500">Nothing to show.</p>
      ) : asTable ? (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-xs font-medium text-gray-500">
                <th className="py-2 pr-3 font-medium">Name</th>
                <th className="py-2 pr-3 text-right font-medium">Assets</th>
                <th className="py-2 pr-3 text-right font-medium">Handed out</th>
                <th className="py-2 pr-3 text-right font-medium">Rest</th>
                {showValue && <th className="py-2 text-right font-medium">Worth today</th>}
              </tr>
            </thead>
            <tbody className="tabular">
              {rows.map((r) => (
                <tr key={r.key} className="border-b border-gray-100">
                  <td className="py-2 pr-3 text-gray-900">{label(r.key)}</td>
                  <td className="py-2 pr-3 text-right text-gray-900">{formatCount(r.count)}</td>
                  <td className="py-2 pr-3 text-right text-gray-700">{formatCount(r.in_use)}</td>
                  <td className="py-2 pr-3 text-right text-gray-700">{formatCount(r.count - r.in_use)}</td>
                  {showValue && <td className="py-2 text-right text-gray-700">{r.book_value ? formatMoney(Number(r.book_value)) : "–"}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          <div className="mt-4">
            <Legend />
          </div>
          <ul className="mt-4 space-y-3">
            {rows.map((r) => {
              const rest = r.count - r.in_use;
              const tip = `${formatCount(r.in_use)} handed out (${share(r.in_use, r.count)}), ${formatCount(rest)} not${
                showValue && r.book_value ? `. Worth ${formatMoney(Number(r.book_value))} today` : ""
              }`;
              const active = hover === r.key;
              return (
                <li
                  key={r.key}
                  tabIndex={0}
                  onMouseEnter={() => setHover(r.key)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(r.key)}
                  onBlur={() => setHover(null)}
                  aria-label={`${label(r.key)}: ${formatCount(r.count)} assets, ${tip}`}
                  className="relative rounded-lg outline-none focus-visible:ring-4 focus-visible:ring-blue-600/25"
                >
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="truncate text-gray-800">{label(r.key)}</span>
                    <span className="tabular shrink-0 font-medium text-gray-900">{formatCount(r.count)}</span>
                  </div>
                  <div className="mt-1.5 flex h-2.5 items-stretch" aria-hidden>
                    <div className="flex h-full gap-[2px]" style={{ width: `${(r.count / max) * 100}%` }}>
                      {r.in_use > 0 && (
                        <span
                          className={`h-full rounded-l-[4px] ${rest === 0 ? "rounded-r-[4px]" : ""}`}
                          style={{ background: IN_USE, width: `${(r.in_use / r.count) * 100}%`, minWidth: 2 }}
                        />
                      )}
                      {rest > 0 && (
                        <span
                          className={`h-full rounded-r-[4px] ${r.in_use === 0 ? "rounded-l-[4px]" : ""}`}
                          style={{ background: IN_STORE, flex: 1, minWidth: 2 }}
                        />
                      )}
                    </div>
                  </div>
                  {active && (
                    <div
                      role="tooltip"
                      className="pointer-events-none absolute right-0 top-full z-10 mt-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-700 shadow-[0_12px_30px_-12px_rgba(17,24,39,0.3)]"
                    >
                      <span className="font-medium text-gray-900">{label(r.key)}</span>
                      <br />
                      {tip}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

const ReportsPage: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const isStaff = user?.role === "admin" || user?.role === "engineer";
  const [data, setData] = useState<AssetOverview | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/reports/assets", { credentials: "include", cache: "no-store" });
      if (!res.ok) throw new Error();
      setData((await res.json()).overview);
    } catch {
      setError("The asset overview could not load. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
  }, [authLoading, user, router]);

  useEffect(() => {
    if (isStaff) load();
  }, [isStaff]);

  if (authLoading || !user) return <PageLoader />;
  if (!isStaff) {
    return (
      <ErrorPanel
        title="Reports are for IT staff"
        body="Your own equipment is listed under Assets."
        action={
          <Link href="/assets" className="btn">
            My equipment
          </Link>
        }
      />
    );
  }
  if (error && !data) {
    return (
      <ErrorPanel
        title="The overview did not load"
        body={error}
        action={
          <button type="button" onClick={load} className="btn">
            Try again
          </button>
        }
      />
    );
  }
  if (!data) return <PageLoader label="Building the overview" />;

  const t = data.totals;
  const scope =
    user.role === "admin" ? "Every asset in the register" : `Assets in the ${humanize(user.department)} department`;

  return (
    <div className="page">
      <PageHeader
        title="Asset overview"
        subtitle={`${scope}, as of ${formatDateTime(data.generated_at)}.`}
        action={
          <button type="button" onClick={load} disabled={loading} className="btn-secondary w-full sm:w-auto">
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden />
            Refresh
          </button>
        }
      />

      {/* Headline */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)]">
        <div className="surface flex flex-col justify-between p-6">
          <div>
            <p className="text-sm text-gray-500">Assets on the register</p>
            <p className="mt-2 text-5xl font-semibold tracking-tight text-gray-900 sm:text-6xl">{formatCount(t.assets)}</p>
          </div>
          <div className="mt-6">
            <div
              className="flex h-2 gap-[2px] overflow-hidden rounded-full"
              role="img"
              aria-label={`${formatCount(t.in_use)} handed out, ${formatCount(t.in_store)} in the store, ${formatCount(t.assets - t.in_service)} disposed, lost or retired`}
            >
              <span style={{ background: IN_USE, flexGrow: t.in_use }} />
              <span style={{ background: IN_STORE, flexGrow: t.in_store }} />
              <span className="bg-gray-200" style={{ flexGrow: Math.max(0, t.assets - t.in_use - t.in_store) }} />
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-3 text-sm">
              <div>
                <dt className="flex items-center gap-1.5 text-gray-500">
                  <span className="h-2 w-2 rounded-sm" style={{ background: IN_USE }} aria-hidden />
                  Handed out
                </dt>
                <dd className="tabular mt-0.5 font-medium text-gray-900">{formatCount(t.in_use)}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-gray-500">
                  <span className="h-2 w-2 rounded-sm" style={{ background: IN_STORE }} aria-hidden />
                  In the store
                </dt>
                <dd className="tabular mt-0.5 font-medium text-gray-900">{formatCount(t.in_store)}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-gray-500">
                  <span className="h-2 w-2 rounded-sm bg-gray-200" aria-hidden />
                  Gone
                </dt>
                <dd className="tabular mt-0.5 font-medium text-gray-900">{formatCount(t.assets - t.in_use - t.in_store)}</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <StatTile
            label="Worth today"
            value={compactMoney(Number(t.book_value))}
            title={formatMoney(Number(t.book_value))}
            detail={
              <>
                Bought for {compactMoney(Number(t.cost))}. Counts the {formatCount(t.priced)} with a price
                {t.unpriced ? `; ${formatCount(t.unpriced)} have none` : ""}.
              </>
            }
          />
          <StatTile
            label="Warranty ending in 90 days"
            value={formatCount(t.warranty_90)}
            detail={`${formatCount(t.warranty_30)} within 30 days. ${formatCount(t.warranty_expired)} already ended; ${formatCount(t.with_warranty)} have a warranty date.`}
          />
          <StatTile
            label="Need attention"
            value={formatCount(t.needs_attention)}
            tone={t.needs_attention ? "warn" : undefined}
            detail="Damaged, in maintenance or lost."
          />
          <StatTile
            label="No price recorded"
            value={formatCount(t.unpriced)}
            detail={`Left out of the value until a price is added. ${formatCount(t.no_site)} have no site recorded.`}
          />
        </div>
      </div>

      {/* Breakdowns */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <BarList title="By site" rows={data.by_site} note="The 15 sites with the most assets." />
        <BarList title="By type" rows={data.by_type} label={(k) => humanize(k)} note="The 12 most common types." />
        <BarList title="By category" rows={data.by_category} label={(k) => humanize(k)} showValue />
        <BarList title="By department" rows={data.by_department} label={(k) => humanize(k)} showValue />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {/* Condition */}
        <section className="surface p-5 sm:p-6" aria-labelledby="cond-t">
          <h2 id="cond-t" className="section-title">
            Condition
          </h2>
          <ul className="mt-4 divide-y divide-gray-100">
            {data.by_status.map((s) => (
              <li key={s.key} className="flex items-center justify-between gap-3 py-2.5">
                <AssetStatusBadge status={s.key} />
                <span className="tabular text-sm text-gray-900">
                  {formatCount(s.count)}
                  <span className="ml-2 text-gray-500">{share(s.count, t.assets)}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-gray-500">
            {ASSET_STATUS.DISPOSED.label}, {ASSET_STATUS.LOST.label.toLowerCase()} and {ASSET_STATUS.RETIRED.label.toLowerCase()} assets are left out of the value.
          </p>
        </section>

        {/* Warranty */}
        <section className="surface p-5 sm:p-6" aria-labelledby="war-t">
          <h2 id="war-t" className="section-title flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-gray-400" aria-hidden />
            Warranty ending soon
          </h2>
          {data.warranty_soon.length === 0 ? (
            <p className="mt-4 text-sm text-gray-500">No warranty ends in the next 90 days.</p>
          ) : (
            <ul className="mt-4 divide-y divide-gray-100">
              {data.warranty_soon.map((w) => (
                <li key={w.id} className="py-2.5">
                  <Link href={`/assets/${w.id}`} className="block truncate text-[15px] text-gray-900 hover:text-blue-700">
                    {assetName({ brand: w.brand ?? "", assetModel: w.asset_model ?? "", subCategory: w.sub_category ?? "", category: w.category })}
                  </Link>
                  <p className="truncate text-sm text-gray-500">
                    Ends {formatDate(w.warranty_expiry)}
                    {w.holder_name ? ` · ${w.holder_name}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recent hand-overs */}
        <section className="surface p-5 sm:p-6" aria-labelledby="moves-t">
          <h2 id="moves-t" className="section-title flex items-center gap-2">
            <ArrowRightLeft className="h-4 w-4 text-gray-400" aria-hidden />
            Latest hand-overs
          </h2>
          {data.recent_moves.length === 0 ? (
            <p className="mt-4 text-sm text-gray-500">None yet. Hand-overs made in the app show here.</p>
          ) : (
            <ul className="mt-4 divide-y divide-gray-100">
              {data.recent_moves.map((m) => (
                <li key={m.id} className="py-2.5">
                  <Link href={`/assets/${m.asset_id}`} className="block truncate text-[15px] text-gray-900 hover:text-blue-700">
                    {assetName({ brand: m.brand ?? "", assetModel: m.asset_model ?? "", subCategory: m.sub_category ?? "", category: m.category })}
                  </Link>
                  <p className="truncate text-sm text-gray-500">
                    {m.holder_name ? `To ${m.holder_name}` : "Back to the store"}
                    {m.location ? ` at ${m.location}` : ""} · {relativeDay(m.started_on ?? m.created_at)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

export default ReportsPage;

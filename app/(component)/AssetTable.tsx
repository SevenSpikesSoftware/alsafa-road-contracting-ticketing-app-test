"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { IAsset } from "../types";
import { EmptyState } from "./ui";
import { formatMoney, humanize, personName } from "../libs/format";

// Colours are the ones the asset table already used.
export const ASSET_STATUS: Record<string, { label: string; className: string }> = {
  ACTIVE: { label: "In use", className: "bg-green-50 text-green-700" },
  INACTIVE: { label: "Not in use", className: "bg-gray-100 text-gray-700" },
  UNDER_MAINTENANCE: { label: "In maintenance", className: "bg-yellow-50 text-yellow-800" },
  DISPOSED: { label: "Disposed", className: "bg-red-50 text-red-700" },
  LOST: { label: "Lost", className: "bg-red-50 text-red-700" },
  DAMAGED: { label: "Damaged", className: "bg-orange-50 text-orange-700" },
  ON_LOAN: { label: "On loan", className: "bg-blue-50 text-blue-700" },
  RETIRED: { label: "Retired", className: "bg-gray-100 text-gray-700" },
};

export function AssetStatusBadge({ status }: { status: string }) {
  const s = ASSET_STATUS[status] ?? { label: humanize(status), className: "bg-gray-100 text-gray-700" };
  return <span className={`pill ${s.className}`}>{s.label}</span>;
}

/** What people call the thing: "Dell Latitude 5440", else its kind. */
export function assetName(a: Pick<IAsset, "brand" | "assetModel" | "subCategory" | "category">) {
  // The register often repeats the brand in the model ("LENOVO MONITOR 27 inch").
  const repeats = a.brand && a.assetModel?.toLowerCase().startsWith(a.brand.toLowerCase());
  const named = repeats ? a.assetModel! : [a.brand, a.assetModel].filter(Boolean).join(" ");
  return named || (a.subCategory ? typeLabel(a.subCategory) : humanize(a.category));
}

const PAGE_SIZE = 12;
/** A type as typed ("IP Phone"), tidying only code-style values ("LAPTOP", "IT_EQUIPMENT"). */
export function typeLabel(value: string | undefined | null) {
  if (!value) return "";
  return /_/.test(value) || value === value.toUpperCase() ? humanize(value) : value;
}

const COLS = "lg:grid-cols-[minmax(0,1fr)_170px_170px_130px_120px_16px]";

const AssetTable: React.FC<{ assets: IAsset[] }> = ({ assets }) => {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const categories = useMemo(() => [...new Set(assets.map((a) => a.category))].sort(), [assets]);
  const statuses = useMemo(() => [...new Set(assets.map((a) => a.assetStatus))], [assets]);
  // Types (sub-categories) within the chosen category, or all of them.
  const types = useMemo(
    () =>
      [...new Set(assets.filter((a) => !category || a.category === category).map((a) => a.subCategory).filter(Boolean))].sort(
        (x, y) => typeLabel(x).localeCompare(typeLabel(y))
      ),
    [assets, category]
  );

  // A type that isn't in the newly chosen category no longer applies.
  useEffect(() => {
    if (type && !types.includes(type)) setType("");
  }, [types, type]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return assets.filter((a) => {
      if (category && a.category !== category) return false;
      if (type && a.subCategory !== type) return false;
      if (status && a.assetStatus !== status) return false;
      if (!q) return true;
      return [
        a.assetNumber,
        a.assetTag,
        a.secondaryAssetTag,
        a.serialNumber,
        a.imei,
        a.holderName,
        a.holderEmployeeCode,
        a.brand,
        a.assetModel,
        a.requisitionNo,
        a.lpo,
        a.location,
        typeLabel(a.subCategory),
        personName(a.assignedTo),
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [assets, query, category, type, status]);

  useEffect(() => setPage(1), [query, category, type, status]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const start = (page - 1) * PAGE_SIZE;
  const rows = filtered.slice(start, start + PAGE_SIZE);
  const hasFilter = !!(query || category || type || status);

  const clear = () => {
    setQuery("");
    setCategory("");
    setType("");
    setStatus("");
  };

  return (
    <section aria-label="Assets">
      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="relative flex-1 sm:max-w-sm">
          <span className="sr-only">Search assets</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 mt-[3px] h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, serial, person or site"
            className="!pl-10"
          />
        </label>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <label className="sm:w-52">
            <span className="sr-only">Category</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {humanize(c)}
                </option>
              ))}
            </select>
          </label>
          <label className="sm:w-44">
            <span className="sr-only">Type</span>
            <select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">All types</option>
              {types.map((t) => (
                <option key={t} value={t}>
                  {typeLabel(t)}
                </option>
              ))}
            </select>
          </label>
          <label className="col-span-2 sm:col-span-1 sm:w-44">
            <span className="sr-only">Status</span>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Any status</option>
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {ASSET_STATUS[s]?.label ?? humanize(s)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {hasFilter && (
          <button type="button" onClick={clear} className="btn-ghost mt-1.5 sm:self-auto">
            Clear
          </button>
        )}
      </div>

      <div className="surface mt-4 overflow-hidden">
        <div className={`hidden border-b border-gray-100 px-5 py-3 text-xs font-medium text-gray-500 lg:grid lg:gap-6 ${COLS}`}>
          <span>Asset</span>
          <span>With</span>
          <span>Site</span>
          <span className="text-right">Value today</span>
          <span>Status</span>
          <span />
        </div>

        {rows.length === 0 ? (
          hasFilter ? (
            <EmptyState
              icon={<Search className="h-5 w-5" />}
              title="No assets match"
              body="Try another word, type or category."
              action={
                <button type="button" onClick={clear} className="btn-secondary">
                  Clear filters
                </button>
              }
            />
          ) : (
            <EmptyState
              title="No assets yet"
              body="Assets assigned to you, or registered by your department, show up here."
            />
          )
        ) : (
          <ul className="divide-y divide-gray-100">
            {rows.map((a) => {
              const holder = a.holderName || (a.assignedTo ? personName(a.assignedTo, "Assigned") : "");
              return (
                <li key={a._id}>
                  <Link
                    href={`/assets/${a._id}`}
                    className={`group block px-4 py-4 transition-colors hover:bg-gray-50 sm:px-5 lg:grid lg:items-center lg:gap-6 ${COLS}`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-medium text-gray-900 group-hover:text-blue-700">
                        {assetName(a)}
                      </p>
                      <p className="mt-0.5 truncate text-sm text-gray-500">
                        <span className="tabular">{a.assetTag || a.assetNumber}</span>
                        <span className="px-1.5 text-gray-300">/</span>
                        {a.subCategory ? typeLabel(a.subCategory) : humanize(a.category)}
                      </p>
                    </div>

                    {/* Phones: who and where on one line, then value and status */}
                    <div className="mt-2 lg:hidden">
                      <p className="truncate text-sm text-gray-700">
                        {holder || "In store"}
                        {a.location && <span className="text-gray-500">, {a.location}</span>}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-3">
                        <span className="tabular text-sm text-gray-700">{formatMoney(a.currentValue)}</span>
                        <AssetStatusBadge status={a.assetStatus} />
                      </div>
                    </div>

                    <div className="hidden lg:contents">
                      <span className="truncate text-sm text-gray-700">
                        {holder || <span className="text-gray-400">In store</span>}
                      </span>
                      <span className="truncate text-sm text-gray-700">{a.location}</span>
                      <span className="tabular text-right text-sm text-gray-700">{formatMoney(a.currentValue)}</span>
                      <span>
                        <AssetStatusBadge status={a.assetStatus} />
                      </span>
                      <ChevronRight
                        className="hidden h-4 w-4 text-gray-300 transition-transform group-hover:translate-x-0.5 group-hover:text-gray-500 lg:block"
                        aria-hidden
                      />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {filtered.length > 0 && (
        <div className="mt-3 flex items-center justify-between gap-4">
          <p className="tabular text-sm text-gray-500">
            {start + 1}–{Math.min(start + PAGE_SIZE, filtered.length)} of {filtered.length}
          </p>
          {pages > 1 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn-ghost w-11 px-0"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden />
                <span className="sr-only">Previous page</span>
              </button>
              <span className="tabular px-2 text-sm text-gray-600">
                Page {page} of {pages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(pages, p + 1))}
                disabled={page === pages}
                className="btn-ghost w-11 px-0"
              >
                <ChevronRight className="h-4 w-4" aria-hidden />
                <span className="sr-only">Next page</span>
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default AssetTable;

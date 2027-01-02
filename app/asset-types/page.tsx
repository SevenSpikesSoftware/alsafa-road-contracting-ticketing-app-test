"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Plus, Search } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { EmptyState, ErrorPanel, PageHeader, PageLoader } from "../(component)/ui";
import { ASSET_FIELDS, FIELD_GROUPS, FieldRule, FieldRules, ruleFor } from "../libs/assetFields";
import { useAssetTypes } from "../libs/useAssetTypes";
import { humanize } from "../libs/format";
import { AssetCategory, IAssetType } from "../types";

const CATEGORIES: AssetCategory[] = [
  "IT_EQUIPMENT",
  "CONSTRUCTION_EQUIPMENT",
  "VEHICLES",
  "MACHINERY",
  "TOOLS",
  "ELECTRICAL_EQUIPMENT",
  "SAFETY_EQUIPMENT",
  "OFFICE_FURNITURE",
  "OTHER",
];

const RULES: { id: FieldRule; label: string }[] = [
  { id: "hidden", label: "Hidden" },
  { id: "optional", label: "Optional" },
  { id: "required", label: "Required" },
];

/** Every field's rule spelled out, so the editor can compare and save. */
function fullRules(type: IAssetType): FieldRules {
  return Object.fromEntries(ASSET_FIELDS.map((f) => [f.column, ruleFor(type.fieldRules, f.key)]));
}

function RulePicker({ name, label, value, onChange }: { name: string; label: string; value: FieldRule; onChange: (r: FieldRule) => void }) {
  return (
    <fieldset className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
      <legend className="float-left text-[15px] text-gray-900 sm:float-none">{label}</legend>
      <div className="clear-left flex shrink-0 gap-1 rounded-xl bg-gray-100 p-1">
        {RULES.map((r) => {
          const checked = value === r.id;
          return (
            <label
              key={r.id}
              className={`flex h-9 flex-1 cursor-pointer items-center justify-center rounded-lg px-3 text-sm font-medium transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-blue-600/25 sm:flex-none ${
                checked
                  ? r.id === "required"
                    ? "bg-white text-blue-700 shadow-sm"
                    : r.id === "hidden"
                      ? "bg-white text-gray-500 shadow-sm"
                      : "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <input type="radio" name={name} value={r.id} checked={checked} onChange={() => onChange(r.id)} className="sr-only" />
              {r.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function Editor({ type, onSaved }: { type: IAssetType; onSaved: (t: IAssetType, message: string) => void }) {
  const [name, setName] = useState(type.name);
  const [category, setCategory] = useState<AssetCategory>(type.category);
  const [active, setActive] = useState(type.active);
  const [rules, setRules] = useState<FieldRules>(() => fullRules(type));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const saved = useMemo(() => fullRules(type), [type]);
  const dirty =
    name.trim() !== type.name ||
    category !== type.category ||
    active !== type.active ||
    ASSET_FIELDS.some((f) => rules[f.column] !== saved[f.column]);
  const required = ASSET_FIELDS.filter((f) => rules[f.column] === "required").length;
  const shown = ASSET_FIELDS.filter((f) => rules[f.column] !== "hidden").length;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name.trim()) {
      setError("Enter a name for the type.");
      return;
    }
    const renamed = name.trim() !== type.name || category !== type.category;
    if (renamed && type.assetCount > 0) {
      const ok = window.confirm(
        `${type.assetCount} asset${type.assetCount === 1 ? "" : "s"} of this type will show the new ${
          name.trim() !== type.name ? "name" : "category"
        }. Continue?`
      );
      if (!ok) return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/asset-types/${type._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name, category, active, fieldRules: rules }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "The type could not be saved.");
      onSaved(data.type, `${data.type.name} saved.`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setName(type.name);
    setCategory(type.category);
    setActive(type.active);
    setRules(fullRules(type));
    setError("");
  };

  return (
    <form onSubmit={save} className="space-y-4">
      <section className="surface p-5 sm:p-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="type-name">Name</label>
            <input id="type-name" value={name} onChange={(e) => setName(e.target.value)} required autoComplete="off" />
          </div>
          <div>
            <label htmlFor="type-category">Category</label>
            <select id="type-category" value={category} onChange={(e) => setCategory(e.target.value as AssetCategory)}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {humanize(c)}
                </option>
              ))}
            </select>
          </div>
          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-gray-200 px-4 py-3 sm:col-span-2">
            <span>
              <span className="block text-sm font-medium text-gray-900">Offered when adding assets</span>
              <span className="block text-sm font-normal text-gray-500">
                Switch off to retire the type. Its {type.assetCount.toLocaleString("en-US")} asset
                {type.assetCount === 1 ? "" : "s"} keep it.
              </span>
            </span>
            <input type="checkbox" role="switch" checked={active} onChange={(e) => setActive(e.target.checked)} className="peer sr-only" />
            <span
              aria-hidden
              className="relative h-6 w-11 shrink-0 rounded-full bg-gray-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-blue-600 peer-checked:after:translate-x-5 peer-focus-visible:ring-4 peer-focus-visible:ring-blue-600/25"
            />
          </label>
        </div>
      </section>

      <section className="surface p-5 sm:p-6" aria-labelledby="fields-title">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="fields-title" className="section-title">
            Fields on the asset form
          </h2>
          <p className="text-sm text-gray-500">
            {shown} shown, {required} required
          </p>
        </div>
        <p className="mt-1 text-sm text-gray-500">
          Category, type, site, department and condition are always asked for. Hiding a field keeps what is already stored.
        </p>
        {FIELD_GROUPS.map((g) => (
          <div key={g.id} className="mt-5">
            <h3 className="text-xs font-medium uppercase tracking-wide text-gray-500">{g.label}</h3>
            <div className="divide-y divide-gray-100">
              {ASSET_FIELDS.filter((f) => f.group === g.id).map((f) => (
                <RulePicker
                  key={f.column}
                  name={`rule-${f.column}`}
                  label={f.label}
                  value={rules[f.column]}
                  onChange={(r) => setRules((x) => ({ ...x, [f.column]: r }))}
                />
              ))}
            </div>
          </div>
        ))}
      </section>

      {error && (
        <p className="alert-error" role="alert">
          {error}
        </p>
      )}

      <div className="action-bar sticky bottom-0 -mx-4 flex gap-2 border-t border-gray-200 bg-gray-50/95 px-4 py-3 backdrop-blur sm:mx-0 sm:justify-end sm:rounded-xl sm:border sm:px-3">
        <span className="mr-auto hidden self-center text-sm text-gray-500 sm:block">{dirty ? "Unsaved changes" : "All changes saved"}</span>
        <button type="button" onClick={reset} disabled={!dirty || saving} className="btn-secondary flex-1 sm:flex-none">
          Undo changes
        </button>
        <button type="submit" disabled={!dirty || saving} className="btn flex-[2] sm:flex-none">
          {saving ? "Saving..." : "Save"}
        </button>
      </div>
    </form>
  );
}

function AddType({ onAdded }: { onAdded: (t: IAssetType) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<AssetCategory>("IT_EQUIPMENT");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn w-full">
        <Plus className="h-4 w-4" aria-hidden />
        Add type
      </button>
    );
  }

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/asset-types", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name, category }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "The type could not be added.");
      setName("");
      setOpen(false);
      onAdded(data.type);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={add} className="surface space-y-3 p-4">
      <div>
        <label htmlFor="new-type-name">New type</label>
        <input id="new-type-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Router" required autoFocus autoComplete="off" />
      </div>
      <div>
        <label htmlFor="new-type-category">Category</label>
        <select id="new-type-category" value={category} onChange={(e) => setCategory(e.target.value as AssetCategory)}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {humanize(c)}
            </option>
          ))}
        </select>
      </div>
      {error && (
        <p className="alert-error" role="alert">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button type="button" onClick={() => setOpen(false)} className="btn-secondary flex-1" disabled={saving}>
          Cancel
        </button>
        <button type="submit" className="btn flex-1" disabled={saving}>
          {saving ? "Adding..." : "Add"}
        </button>
      </div>
    </form>
  );
}

function AssetTypes() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { types, error, refresh, replace } = useAssetTypes();
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");

  const selectedId = params.get("type") ?? "";
  const selected = types?.find((t) => t._id === selectedId) ?? null;
  const select = (id: string) => router.replace(id ? `${pathname}?type=${id}` : pathname, { scroll: false });

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (types ?? []).filter((t) => !q || t.name.toLowerCase().includes(q));
    return CATEGORIES.map((c) => ({
      category: c,
      items: list.filter((t) => t.category === c).sort((a, b) => a.name.localeCompare(b.name)),
    })).filter((g) => g.items.length);
  }, [types, query]);

  if (authLoading || !user) return <PageLoader />;

  if (user.role !== "admin") {
    return (
      <ErrorPanel
        title="Asset types are managed by admins"
        body="Ask an admin if a type is missing or asks for the wrong details."
        action={
          <Link href="/assets" className="btn">
            Back to assets
          </Link>
        }
      />
    );
  }

  if (error && !types?.length) {
    return (
      <ErrorPanel
        title="Asset types did not load"
        body={error}
        action={
          <button type="button" onClick={() => refresh()} className="btn">
            Try again
          </button>
        }
      />
    );
  }

  return (
    <div className="page">
      <PageHeader
        title="Asset types"
        subtitle="Choose which details the asset form asks for, type by type."
        action={
          <Link href="/assets" className="btn-secondary flex-1 sm:flex-none">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Assets
          </Link>
        }
      />

      {notice && (
        <p className="alert-success mb-4 flex items-center gap-2" role="status">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
          {notice}
        </p>
      )}

      {!types ? (
        <PageLoader label="Loading asset types" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start">
          {/* On phones the list and the editor take turns. */}
          <aside className={`space-y-3 ${selected ? "hidden lg:block" : ""}`} aria-label="Types">
            <AddType
              onAdded={(t) => {
                replace(t);
                select(t._id);
                setNotice(`${t.name} added. Set its fields below.`);
              }}
            />
            <label className="relative block">
              <span className="sr-only">Find a type</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 mt-[3px] h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a type" className="!pl-10" />
            </label>
            <nav className="surface overflow-hidden">
              {groups.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-gray-500">No types match.</p>
              ) : (
                groups.map((g) => (
                  <div key={g.category}>
                    <h2 className="bg-gray-50 px-4 py-2 text-xs font-medium uppercase tracking-wide text-gray-500">{humanize(g.category)}</h2>
                    <ul>
                      {g.items.map((t) => {
                        const current = t._id === selectedId;
                        return (
                          <li key={t._id}>
                            <button
                              type="button"
                              onClick={() => select(t._id)}
                              aria-current={current ? "true" : undefined}
                              className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-[15px] transition-colors ${
                                current ? "bg-blue-50 font-medium text-blue-800" : "text-gray-900 hover:bg-gray-50"
                              }`}
                            >
                              <span className={`truncate ${t.active ? "" : "text-gray-400 line-through"}`}>{t.name}</span>
                              <span className="tabular shrink-0 text-sm text-gray-500">{t.assetCount.toLocaleString("en-US")}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))
              )}
            </nav>
          </aside>

          <div className={selected ? "" : "hidden lg:block"}>
            {selected ? (
              <>
                <button
                  type="button"
                  onClick={() => select("")}
                  className="-ml-2 mb-3 inline-flex h-10 items-center gap-1.5 rounded-lg px-2 text-sm text-gray-600 hover:text-gray-900 lg:hidden"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden />
                  All types
                </button>
                <Editor
                  key={`${selected._id}-${JSON.stringify(selected)}`}
                  type={selected}
                  onSaved={(t, message) => {
                    replace(t);
                    setNotice(message);
                  }}
                />
              </>
            ) : (
              <div className="surface">
                <EmptyState title="Choose a type" body="Pick a type on the left to set which fields its assets use." />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AssetTypesPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <AssetTypes />
    </Suspense>
  );
}

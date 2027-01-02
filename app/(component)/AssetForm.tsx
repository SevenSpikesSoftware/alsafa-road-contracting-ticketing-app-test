"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Trash2 } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { AssetCategory, AssetStatus, Department, IAsset } from "../types";
import { ASSET_STATUS, AssetStatusBadge, assetName, typeLabel } from "./AssetTable";
import { daysBetween, formatDate, formatMoney, humanize, personName } from "../libs/format";
import AssetHolderPanel from "./AssetHolderPanel";
import AssetHistory from "./AssetHistory";
import LocationSelect from "./LocationSelect";
import { ASSET_FIELDS, FieldRule, ruleFor } from "../libs/assetFields";
import { useAssetTypes } from "../libs/useAssetTypes";
import EmployeePicker, { HolderChoice, holderChoicePayload, isHolderChoiceComplete } from "./EmployeePicker";

type AssetLike = Partial<IAsset> & { _id: string };

const CATEGORY_LIST: AssetCategory[] = [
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

const LABEL = Object.fromEntries(ASSET_FIELDS.map((f) => [f.key, f.label]));

/** A field label; required fields get a marker screen readers skip (the input says required). */
function FieldLabel({ htmlFor, children, required }: { htmlFor: string; children: React.ReactNode; required?: boolean }) {
  return (
    <label htmlFor={htmlFor}>
      {children}
      {required && (
        <span className="ml-0.5 text-red-600" aria-hidden>
          *
        </span>
      )}
    </label>
  );
}

const STATUSES = Object.keys(ASSET_STATUS) as AssetStatus[];

const DEPARTMENTS: Department[] = [
  "ADMINISTRATION",
  "ENGINEERING",
  "OPERATIONS",
  "FINANCE",
  "HR",
  "IT",
  "PROCUREMENT",
  "PROJECT_MANAGEMENT",
  "QUALITY_CONTROL",
  "SAFETY",
  "MAINTENANCE",
];

const dateInput = (d: Date | string | undefined) => (d ? String(d instanceof Date ? d.toISOString() : d).split("T")[0] : "");

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="surface p-5 sm:p-6">
      <h2 className="section-title">{title}</h2>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function Fact({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-gray-500">{label}</dt>
      <dd className="mt-0.5 text-[15px] text-gray-900">{value || <span className="text-gray-400">Not recorded</span>}</dd>
    </div>
  );
}

/**
 * Straight-line book value, the same sum as depreciated_value() in the
 * database, so it can follow the form while someone types.
 */
function bookValue(price: number, ratePct: number, bought: string) {
  if (!bought || !ratePct) return price;
  const yearly = (price * ratePct) / 100;
  return Math.max(0, Math.round((price - yearly * (daysBetween(bought) / 365)) * 100) / 100);
}

function ValueReadout({ price, rate, bought }: { price: string; rate: string; bought: string }) {
  const p = parseFloat(price);
  const r = parseFloat(rate) || 0;
  if (!price || Number.isNaN(p)) {
    return (
      <p className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-600">
        Enter the price paid to track what it is worth. Without it, the asset is left out of value totals.
      </p>
    );
  }
  const now = bookValue(p, r, bought);
  const lost = p - now;
  const pct = p > 0 ? Math.round((lost / p) * 100) : 0;
  // The day straight-line depreciation reaches zero.
  const zeroOn = bought && r > 0 ? new Date(new Date(bought).getTime() + (100 / r) * 365 * 86_400_000) : null;
  const written = zeroOn && zeroOn.getTime() <= Date.now();

  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-4 rounded-xl bg-gray-50 px-4 py-4 sm:grid-cols-3">
      <div>
        <dt className="text-sm text-gray-500">Worth today</dt>
        <dd className="tabular mt-0.5 text-lg font-semibold text-gray-900">{formatMoney(now)}</dd>
      </div>
      <div>
        <dt className="text-sm text-gray-500">Lost so far</dt>
        <dd className="tabular mt-0.5 text-[15px] text-gray-900">
          {formatMoney(lost)} <span className="text-gray-500">({pct}%)</span>
        </dd>
      </div>
      <div className="col-span-2 sm:col-span-1">
        <dt className="text-sm text-gray-500">Written off</dt>
        <dd className="mt-0.5 text-[15px] text-gray-900">
          {!r ? "Never: it does not lose value" : !bought ? "Add the purchase date" : written ? `On ${formatDate(zeroOn)}` : formatDate(zeroOn)}
        </dd>
      </div>
    </dl>
  );
}

const AssetForm: React.FC<{ asset: AssetLike }> = ({ asset: initial }) => {
  // Hand-overs on this page update the asset without leaving it.
  const [asset, setAsset] = useState<AssetLike>(initial);
  const [notice, setNotice] = useState("");
  const isNew = asset._id === "new";
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const canEdit = user?.role === "admin" || user?.role === "engineer";

  const [form, setForm] = useState({
    category: (asset.category ?? "") as AssetCategory | "",
    assetTypeId: asset.assetTypeId ?? "",
    brand: asset.brand ?? "",
    assetModel: asset.assetModel ?? "",
    serialNumber: asset.serialNumber ?? "",
    assetTag: asset.assetTag ?? "",
    secondaryAssetTag: asset.secondaryAssetTag ?? "",
    processor: asset.processor ?? "",
    storage: asset.storage ?? "",
    memory: asset.memory ?? "",
    imei: asset.imei ?? "",
    ipAddress: asset.ipAddress ?? "",
    simNumber: asset.simNumber ?? "",
    ownership: (asset.ownership ?? "OWNED") as "OWNED" | "LEASED",
    suppliedVia: asset.suppliedVia ?? "",
    assetStatus: (asset.assetStatus ?? "ACTIVE") as AssetStatus,
    isAssigned: false,
    locationId: asset.locationId ?? "",
    department: ((asset.department ?? user?.department) || "IT") as Department,
    requisitionNo: asset.requisitionNo ?? "",
    lpo: asset.lpo ?? "",
    assetPrice: asset.assetPrice != null ? String(asset.assetPrice) : "",
    purchaseDate: dateInput(asset.purchaseDate),
    warrantyExpiry: dateInput(asset.warrantyExpiry),
    depreciationRate: asset.depreciationRate != null ? String(asset.depreciationRate) : "10",
    comments: asset.comments ?? "",
  });
  const [holder, setHolder] = useState<HolderChoice>(null);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState("");

  // A hand-over or return can move the asset or change its condition.
  useEffect(() => {
    setForm((f) => ({ ...f, locationId: asset.locationId ?? "", assetStatus: (asset.assetStatus ?? "ACTIVE") as AssetStatus }));
  }, [asset.locationId, asset.assetStatus]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 6000);
    return () => clearTimeout(t);
  }, [notice]);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  // The chosen type decides which fields show and which must be filled in.
  const { types } = useAssetTypes();
  const type = types?.find((t) => t._id === form.assetTypeId);
  const rule = (key: string): FieldRule => ruleFor(type?.fieldRules, key);
  const shows = (key: string) => rule(key) !== "hidden";
  const needs = (key: string) => rule(key) === "required";
  const typeOptions = (types ?? [])
    .filter((t) => (t.active || t._id === form.assetTypeId) && (!form.category || t.category === form.category))
    .sort((a, b) => a.name.localeCompare(b.name));

  const chooseCategory = (category: AssetCategory | "") =>
    setForm((f) => ({
      ...f,
      category,
      assetTypeId: types?.find((t) => t._id === f.assetTypeId)?.category === category ? f.assetTypeId : "",
    }));

  const chooseType = (id: string) => {
    const t = types?.find((x) => x._id === id);
    setForm((f) => ({ ...f, assetTypeId: id, category: t ? t.category : f.category }));
  };

  // A text field, shown or required as the type says.
  const textField = (key: keyof typeof form, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) =>
    shows(key) ? (
      <div key={key}>
        <FieldLabel htmlFor={key} required={needs(key)}>
          {LABEL[key]}
        </FieldLabel>
        <input
          id={key}
          value={form[key] as string}
          onChange={(e) => set(key, e.target.value as never)}
          required={needs(key)}
          autoComplete="off"
          {...extra}
        />
      </div>
    ) : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (isNew && form.isAssigned && !isHolderChoiceComplete(holder)) {
      setError("Choose who the asset is handed to, or switch off “Handed to someone”.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(isNew ? "/api/assets" : `/api/assets/${asset._id}`, {
        method: isNew ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          formData: {
            // Hidden fields are left out, so what is stored for them stays.
            ...Object.fromEntries(
              Object.entries(form).filter(([k]) => k !== "isAssigned" && !(k in LABEL && !shows(k)))
            ),
            // Existing assets change hands through "Who has it", not this form.
            ...(isNew && form.isAssigned ? holderChoicePayload(holder) : {}),
            ...(shows("assetPrice") ? { assetPrice: parseFloat(form.assetPrice) } : {}),
            ...(shows("depreciationRate") ? { depreciationRate: parseFloat(form.depreciationRate) } : {}),
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "The asset could not be saved.");
      router.push("/assets");
      router.refresh();
    } catch (err: any) {
      setError(err.message);
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    if (!window.confirm("Remove this asset from the register?")) return;
    setRemoving(true);
    setError("");
    try {
      const res = await fetch(`/api/assets/${asset._id}`, { method: "DELETE", credentials: "include" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "The asset could not be removed.");
      router.push("/assets");
      router.refresh();
    } catch (err: any) {
      setError(err.message);
      setRemoving(false);
    }
  };

  const back = (
    <Link href="/assets" className="-ml-2 mb-4 inline-flex h-10 items-center gap-1.5 rounded-lg px-2 text-sm text-gray-600 hover:text-gray-900">
      <ArrowLeft className="h-4 w-4" aria-hidden />
      All assets
    </Link>
  );

  const header = isNew ? (
    <header className="mb-6">
      <h1 className="display text-[1.75rem] sm:text-4xl">Add an asset</h1>
      <p className="mt-2 text-base text-gray-600">Register equipment so it can be tracked, handed out and valued.</p>
    </header>
  ) : (
    <header className="mb-6">
      <div className="flex flex-wrap items-center gap-3">
        <AssetStatusBadge status={asset.assetStatus ?? "ACTIVE"} />
        <span className="tabular text-sm text-gray-500">{asset.assetTag || asset.assetNumber}</span>
      </div>
      <h1 className="display mt-3 text-[1.75rem] sm:text-4xl">{assetName(asset as IAsset)}</h1>
      {asset.assetPrice != null && (
        <p className="mt-2 text-sm text-gray-500">
          Worth {formatMoney(asset.currentValue)} today, bought for {formatMoney(asset.assetPrice)}.
        </p>
      )}
    </header>
  );

  // Staff members who are not engineers or admins can look, not change.
  if (!canEdit) {
    return (
      <div className="page-narrow">
        {back}
        {header}
        <div className="surface p-5 sm:p-6">
          <dl className="grid gap-5 sm:grid-cols-2">
            <Fact label="Type" value={asset.subCategory ? typeLabel(asset.subCategory) : humanize(asset.category)} />
            {shows("serialNumber") && <Fact label="Serial number" value={asset.serialNumber} />}
            <Fact label="With" value={asset.holderName || (asset.assignedTo ? personName(asset.assignedTo) : "In store")} />
            <Fact label="Since" value={formatDate(asset.assignedDate)} />
            <Fact label="Site" value={asset.location} />
            <Fact label="Department" value={humanize(asset.department)} />
            {shows("assetTag") && <Fact label="Asset tag" value={asset.assetTag} />}
            {(["processor", "storage", "memory", "imei", "ipAddress", "simNumber"] as const)
              .filter(shows)
              .map((k) => (
                <Fact key={k} label={LABEL[k]} value={asset[k]} />
              ))}
            {shows("warrantyExpiry") && <Fact label="Warranty ends" value={formatDate(asset.warrantyExpiry)} />}
            {shows("comments") && <Fact label="Notes" value={asset.comments} />}
          </dl>
        </div>
        <p className="mt-4 text-sm text-gray-500">
          Something wrong with it?{" "}
          <Link href="/TicketPage/new" className="font-medium text-blue-700 hover:underline">
            Report a problem
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <div className="page-narrow">
      {back}
      {header}

      {!isNew && (
        <div className="mb-4 space-y-3">
          {notice && (
            <p className="alert-success flex items-center gap-2" role="status">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
              {notice}
            </p>
          )}
          <AssetHolderPanel
            asset={asset}
            onChanged={(updated, message) => {
              setAsset(updated);
              setNotice(message);
            }}
          />
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Section title="What it is">
          <div>
            <FieldLabel htmlFor="category" required>
              Category
            </FieldLabel>
            <select id="category" value={form.category} onChange={(e) => chooseCategory(e.target.value as AssetCategory | "")} required>
              <option value="">Choose a category</option>
              {CATEGORY_LIST.map((c) => (
                <option key={c} value={c}>
                  {humanize(c)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <FieldLabel htmlFor="assetTypeId" required>
                Type
              </FieldLabel>
              {isAdmin && (
                <Link
                  href={form.assetTypeId ? `/asset-types?type=${form.assetTypeId}` : "/asset-types"}
                  className="text-xs font-medium text-blue-700 hover:underline"
                >
                  {form.assetTypeId ? "Change its fields" : "Manage types"}
                </Link>
              )}
            </div>
            <select id="assetTypeId" value={form.assetTypeId} onChange={(e) => chooseType(e.target.value)} required disabled={!types}>
              <option value="">{!types ? asset.subCategory || "Loading types..." : "Choose a type"}</option>
              {typeOptions.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.name}
                  {!t.active ? " (no longer offered)" : ""}
                  {!form.category ? ` · ${humanize(t.category)}` : ""}
                </option>
              ))}
            </select>
            {types && form.category && typeOptions.length === 0 && (
              <p className="hint">No types in this category yet. An admin can add one under Asset types.</p>
            )}
          </div>
          {textField("brand", { placeholder: "e.g. Dell" })}
          {textField("assetModel", { placeholder: "e.g. Latitude 5440" })}
          {textField("serialNumber")}
          {textField("assetTag", { placeholder: "e.g. SRC/IT/L/001" })}
          {textField("secondaryAssetTag")}
        </Section>

        {(["processor", "storage", "memory", "imei", "ipAddress", "simNumber"] as const).some(shows) && (
          <Section title="Specs and connectivity">
            {textField("processor", { placeholder: "e.g. Intel Core i7" })}
            {textField("storage", { placeholder: "e.g. 512GB SSD" })}
            {textField("memory", { placeholder: "e.g. 16GB" })}
            {textField("imei", { inputMode: "numeric", placeholder: "14 to 16 digits" })}
            {textField("ipAddress", { inputMode: "decimal", placeholder: "e.g. 192.168.1.20" })}
            {textField("simNumber")}
          </Section>
        )}

        <Section title={isNew ? "Where it is and who has it" : "Where it is"}>
          {isNew && (
          <div className="sm:col-span-2">
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-gray-200 px-4 py-3">
              <span>
                <span className="block text-sm font-medium text-gray-900">Handed to someone</span>
                <span className="block text-sm font-normal text-gray-500">Leave off if it goes into the store first.</span>
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={form.isAssigned}
                onChange={(e) => {
                  set("isAssigned", e.target.checked);
                  if (!e.target.checked) setHolder(null);
                }}
                className="peer sr-only"
              />
              <span
                aria-hidden
                className="relative h-6 w-11 shrink-0 rounded-full bg-gray-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-blue-600 peer-checked:after:translate-x-5 peer-focus-visible:ring-4 peer-focus-visible:ring-blue-600/25"
              />
            </label>
          </div>
          )}
          {isNew && form.isAssigned && (
            <div className="sm:col-span-2">
              <EmployeePicker value={holder} onChange={setHolder} label="Handed to" />
            </div>
          )}
          <div>
            <label htmlFor="location">Site or office</label>
            <LocationSelect id="location" value={form.locationId} onChange={(v) => set("locationId", v)} currentName={asset.location} emptyLabel="Not recorded" />
          </div>
          <div>
            <label htmlFor="department">Department</label>
            <select id="department" value={form.department} onChange={(e) => set("department", e.target.value as Department)} required>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {humanize(d)}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="assetStatus">Condition</label>
            <select id="assetStatus" value={form.assetStatus} onChange={(e) => set("assetStatus", e.target.value as AssetStatus)} required>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {ASSET_STATUS[s].label}
                </option>
              ))}
            </select>
          </div>
        </Section>

        <Section title="Purchase and value">
          {shows("assetPrice") && (
            <div className="sm:col-span-2">
              <ValueReadout price={form.assetPrice} rate={form.depreciationRate} bought={form.purchaseDate} />
            </div>
          )}
          {shows("ownership") && (
            <div>
              <FieldLabel htmlFor="ownership" required={needs("ownership")}>
                {LABEL.ownership}
              </FieldLabel>
              <select id="ownership" value={form.ownership} onChange={(e) => set("ownership", e.target.value as "OWNED" | "LEASED")}>
                <option value="OWNED">Owned</option>
                <option value="LEASED">Leased</option>
              </select>
            </div>
          )}
          {textField("suppliedVia", { placeholder: "e.g. Etisalat, petty cash" })}
          {shows("assetPrice") && (
          <div>
            <FieldLabel htmlFor="assetPrice" required={needs("assetPrice")}>Price paid (AED)</FieldLabel>
            <input
              id="assetPrice"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={form.assetPrice}
              onChange={(e) => set("assetPrice", e.target.value)}
              required={needs("assetPrice")}
            />
          </div>
          )}
          {shows("depreciationRate") && (
          <div>
            <FieldLabel htmlFor="depreciationRate" required={needs("depreciationRate")}>Loses value each year (%)</FieldLabel>
            <input
              id="depreciationRate"
              type="number"
              inputMode="decimal"
              min="0"
              max="100"
              step="0.1"
              value={form.depreciationRate}
              onChange={(e) => set("depreciationRate", e.target.value)}
              required={needs("depreciationRate")}
            />
          </div>
          )}
          {textField("purchaseDate", { type: "date" })}
          {textField("warrantyExpiry", { type: "date" })}
          {textField("requisitionNo", { placeholder: "e.g. REQ-2026-000004" })}
          {textField("lpo", { placeholder: "e.g. PO-2026-000002" })}
          {shows("comments") && (
            <div className="sm:col-span-2">
              <div className="flex items-baseline justify-between">
                <FieldLabel htmlFor="comments" required={needs("comments")}>
                  Notes
                </FieldLabel>
                <span className="tabular text-xs text-gray-400">{form.comments.length}/500</span>
              </div>
              <textarea
                id="comments"
                rows={3}
                maxLength={500}
                value={form.comments}
                onChange={(e) => set("comments", e.target.value)}
                required={needs("comments")}
              />
            </div>
          )}
        </Section>

        {error && (
          <p className="alert-error" role="alert">
            {error}
          </p>
        )}

        <div className="action-bar sticky bottom-0 -mx-4 flex gap-2 border-t border-gray-200 bg-gray-50/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:justify-end sm:border-0 sm:bg-transparent sm:px-0 sm:py-2">
          <Link href="/assets" className="btn-secondary flex-1 sm:flex-none">
            Cancel
          </Link>
          <button type="submit" disabled={saving} className="btn flex-[2] sm:flex-none">
            {saving ? "Saving..." : isNew ? "Add asset" : "Save changes"}
          </button>
        </div>
      </form>

      {!isNew && (
        <div className="mt-8">
          <AssetHistory assetId={asset._id} refreshKey={`${asset.updatedAt}-${asset.holderName}-${asset.location}`} />
        </div>
      )}

      {!isNew && isAdmin && (
        <div className="mt-10 flex flex-col gap-3 border-t border-gray-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-500">Sold, scrapped or written off? Remove it from the register.</p>
          <button type="button" onClick={handleRemove} disabled={removing} className="btn-danger">
            <Trash2 className="h-4 w-4" aria-hidden />
            {removing ? "Removing..." : "Remove asset"}
          </button>
        </div>
      )}
    </div>
  );
};

export default AssetForm;

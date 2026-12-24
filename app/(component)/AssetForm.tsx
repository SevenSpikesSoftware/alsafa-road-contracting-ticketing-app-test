"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Trash2 } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { AssetCategory, AssetStatus, Department, IAsset } from "../types";
import { ASSET_STATUS, AssetStatusBadge, assetName } from "./AssetTable";
import { daysBetween, formatDate, formatMoney, humanize, personName } from "../libs/format";
import AssetHolderPanel from "./AssetHolderPanel";
import AssetHistory from "./AssetHistory";
import EmployeePicker, { HolderChoice, holderChoicePayload, isHolderChoiceComplete } from "./EmployeePicker";

type AssetLike = Partial<IAsset> & { _id: string };

// Suggestions for the "Type" field; any text is accepted.
const CATEGORIES: Record<AssetCategory, string[]> = {
  CONSTRUCTION_EQUIPMENT: ["Excavator", "Bulldozer", "Crane", "Loader", "Grader", "Roller", "Paver"],
  VEHICLES: ["Pickup", "Truck", "Car", "Van", "Bus", "Trailer"],
  IT_EQUIPMENT: ["Laptop", "Desktop", "Monitor", "Printer", "Server", "Switch", "Router", "Access point", "Phone", "Tablet"],
  OFFICE_FURNITURE: ["Desk", "Chair", "Cabinet", "Table", "Bookshelf"],
  TOOLS: ["Drill", "Saw", "Grinder", "Wrench set", "Laser level"],
  MACHINERY: ["Generator", "Compressor", "Welding machine", "Pump", "Concrete mixer"],
  SAFETY_EQUIPMENT: ["Helmet", "Vest", "Harness", "Gas detector", "First aid kit"],
  ELECTRICAL_EQUIPMENT: ["Transformer", "Cable", "Panel", "Meter", "Light tower"],
  OTHER: [],
};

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
    subCategory: asset.subCategory ?? "",
    brand: asset.brand ?? "",
    assetModel: asset.assetModel ?? "",
    serialNumber: asset.serialNumber ?? "",
    assetTag: asset.assetTag ?? "",
    assetStatus: (asset.assetStatus ?? "ACTIVE") as AssetStatus,
    isAssigned: false,
    location: asset.location ?? "",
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
    setForm((f) => ({ ...f, location: asset.location ?? "", assetStatus: (asset.assetStatus ?? "ACTIVE") as AssetStatus }));
  }, [asset.location, asset.assetStatus]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 6000);
    return () => clearTimeout(t);
  }, [notice]);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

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
            ...(({ isAssigned, ...rest }) => rest)(form),
            // Existing assets change hands through "Who has it", not this form.
            ...(isNew && form.isAssigned ? holderChoicePayload(holder) : {}),
            assetPrice: parseFloat(form.assetPrice),
            depreciationRate: parseFloat(form.depreciationRate),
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
            <Fact label="Type" value={humanize(asset.subCategory || asset.category)} />
            <Fact label="Serial number" value={asset.serialNumber} />
            <Fact label="With" value={asset.holderName || (asset.assignedTo ? personName(asset.assignedTo) : "In store")} />
            <Fact label="Since" value={formatDate(asset.assignedDate)} />
            <Fact label="Site" value={asset.location} />
            <Fact label="Department" value={humanize(asset.department)} />
            <Fact label="Asset tag" value={asset.assetTag} />
            <Fact label="Specs" value={[asset.processor, asset.storage, asset.memory].filter(Boolean).join(" / ")} />
            <Fact label="IMEI" value={asset.imei} />
            <Fact label="Warranty ends" value={formatDate(asset.warrantyExpiry)} />
            <Fact label="Notes" value={asset.comments} />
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

  const suggestions = form.category ? CATEGORIES[form.category] : [];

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
            <label htmlFor="category">Category</label>
            <select id="category" value={form.category} onChange={(e) => set("category", e.target.value as AssetCategory)} required>
              <option value="">Choose a category</option>
              {Object.keys(CATEGORIES).map((c) => (
                <option key={c} value={c}>
                  {humanize(c)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="subCategory">Type</label>
            <input
              id="subCategory"
              list="asset-types"
              value={form.subCategory}
              onChange={(e) => set("subCategory", e.target.value)}
              placeholder="e.g. Laptop"
              required
              autoComplete="off"
            />
            <datalist id="asset-types">
              {suggestions.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>
          <div>
            <label htmlFor="brand">Brand</label>
            <input id="brand" value={form.brand} onChange={(e) => set("brand", e.target.value)} placeholder="e.g. Dell" />
          </div>
          <div>
            <label htmlFor="assetModel">Model</label>
            <input id="assetModel" value={form.assetModel} onChange={(e) => set("assetModel", e.target.value)} placeholder="e.g. Latitude 5440" />
          </div>
          <div>
            <label htmlFor="serialNumber">Serial number</label>
            <input id="serialNumber" value={form.serialNumber} onChange={(e) => set("serialNumber", e.target.value)} />
          </div>
          <div>
            <label htmlFor="assetTag">Asset tag</label>
            <input id="assetTag" value={form.assetTag} onChange={(e) => set("assetTag", e.target.value)} placeholder="e.g. SRC/IT/L/001" autoComplete="off" />
          </div>
        </Section>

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
            <input id="location" value={form.location} onChange={(e) => set("location", e.target.value)} placeholder="e.g. Main Office - Al Quoz" />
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
          <div className="sm:col-span-2">
            <ValueReadout price={form.assetPrice} rate={form.depreciationRate} bought={form.purchaseDate} />
          </div>
          <div>
            <label htmlFor="assetPrice">Price paid (AED)</label>
            <input
              id="assetPrice"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={form.assetPrice}
              onChange={(e) => set("assetPrice", e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="depreciationRate">Loses value each year (%)</label>
            <input
              id="depreciationRate"
              type="number"
              inputMode="decimal"
              min="0"
              max="100"
              step="0.1"
              value={form.depreciationRate}
              onChange={(e) => set("depreciationRate", e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="purchaseDate">Bought on</label>
            <input id="purchaseDate" type="date" value={form.purchaseDate} onChange={(e) => set("purchaseDate", e.target.value)} />
          </div>
          <div>
            <label htmlFor="warrantyExpiry">Warranty ends</label>
            <input id="warrantyExpiry" type="date" value={form.warrantyExpiry} onChange={(e) => set("warrantyExpiry", e.target.value)} />
          </div>
          <div>
            <label htmlFor="requisitionNo">Requisition number</label>
            <input id="requisitionNo" value={form.requisitionNo} onChange={(e) => set("requisitionNo", e.target.value)} placeholder="e.g. REQ-2026-000004" />
          </div>
          <div>
            <label htmlFor="lpo">Purchase order (LPO)</label>
            <input id="lpo" value={form.lpo} onChange={(e) => set("lpo", e.target.value)} placeholder="e.g. PO-2026-000002" />
          </div>
          <div className="sm:col-span-2">
            <div className="flex items-baseline justify-between">
              <label htmlFor="comments">Notes</label>
              <span className="tabular text-xs text-gray-400">{form.comments.length}/500</span>
            </div>
            <textarea id="comments" rows={3} maxLength={500} value={form.comments} onChange={(e) => set("comments", e.target.value)} />
          </div>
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

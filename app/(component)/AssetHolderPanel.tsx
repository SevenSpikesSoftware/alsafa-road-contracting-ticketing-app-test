"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRightLeft, LogIn, LogOut, MapPin, UserRound } from "lucide-react";
import { AssetStatus, IAsset } from "../types";
import { ASSET_STATUS } from "./AssetTable";
import EmployeePicker, {
  HolderChoice,
  holderChoiceLabel,
  holderChoicePayload,
  isHolderChoiceComplete,
} from "./EmployeePicker";
import { formatDate, personName, todayInput } from "../libs/format";
import LocationSelect from "./LocationSelect";

type AssetLike = Partial<IAsset> & { _id: string };
type Mode = "idle" | "out" | "back";

// Conditions an asset can come back in.
const RETURN_CONDITIONS: AssetStatus[] = ["ACTIVE", "INACTIVE", "DAMAGED", "UNDER_MAINTENANCE"];

/**
 * Who has the asset now, and the two things staff do with it: hand it to
 * someone (or on to someone else), and take it back to the store. Each
 * action is saved straight away and recorded in the asset's history.
 */
const AssetHolderPanel: React.FC<{
  asset: AssetLike;
  onChanged: (asset: IAsset, message: string) => void;
}> = ({ asset, onChanged }) => {
  const [mode, setMode] = useState<Mode>("idle");
  const [holder, setHolder] = useState<HolderChoice>(null);
  const [date, setDate] = useState(todayInput());
  const [locationId, setLocationId] = useState("");
  const [condition, setCondition] = useState<AssetStatus | "">("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const holderName = asset.holderName || (asset.assignedTo ? personName(asset.assignedTo) : "");
  const isOut = !!asset.isAssigned;

  const start = (m: Mode) => {
    setMode(m);
    setHolder(null);
    setDate(todayInput());
    setLocationId(asset.locationId ?? "");
    setCondition("");
    setNotes("");
    setError("");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (mode === "out" && !isHolderChoiceComplete(holder)) {
      setError("Choose who the asset is going to.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/assets/${asset._id}/${mode === "out" ? "checkout" : "checkin"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...(mode === "out" ? holderChoicePayload(holder) : { status: condition || null }),
          date,
          locationId: locationId && locationId !== asset.locationId ? locationId : null,
          notes: notes.trim() || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "That did not save. Try again.");
      const message =
        mode === "out"
          ? `Handed to ${holderChoiceLabel(holder)}.`
          : `Back in the store${data.asset?.location ? ` at ${data.asset.location}` : ""}.`;
      setMode("idle");
      onChanged(data.asset, message);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="surface p-5 sm:p-6" aria-labelledby="holder-title">
      <h2 id="holder-title" className="section-title">
        Who has it
      </h2>

      {/* Now */}
      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
              isOut ? "bg-blue-50 text-blue-700" : "bg-gray-100 text-gray-500"
            }`}
            aria-hidden
          >
            {isOut ? <UserRound className="h-5 w-5" /> : <MapPin className="h-5 w-5" />}
          </span>
          <div className="min-w-0">
            {isOut ? (
              <>
                <p className="truncate text-[15px] font-medium text-gray-900">
                  {asset.employeeId ? (
                    <Link href={`/employees/${asset.employeeId}`} className="hover:text-blue-700 hover:underline">
                      {holderName}
                    </Link>
                  ) : (
                    holderName
                  )}
                  {asset.holderEmployeeCode && (
                    <span className="tabular ml-2 text-sm font-normal text-gray-500">{asset.holderEmployeeCode}</span>
                  )}
                </p>
                <p className="text-sm text-gray-500">
                  {[asset.location, asset.assignedDate ? `since ${formatDate(asset.assignedDate)}` : "date not recorded"]
                    .filter(Boolean)
                    .join(", ")}
                </p>
              </>
            ) : (
              <>
                <p className="text-[15px] font-medium text-gray-900">In the store</p>
                <p className="text-sm text-gray-500">{asset.location || "Site not recorded"}</p>
              </>
            )}
          </div>
        </div>

        {mode === "idle" && (
          <div className="flex flex-col gap-2 sm:flex-row">
            {isOut ? (
              <>
                <button type="button" onClick={() => start("back")} className="btn-secondary">
                  <LogIn className="h-4 w-4" aria-hidden />
                  Take back
                </button>
                <button type="button" onClick={() => start("out")} className="btn-secondary">
                  <ArrowRightLeft className="h-4 w-4" aria-hidden />
                  Hand to someone else
                </button>
              </>
            ) : (
              <button type="button" onClick={() => start("out")} className="btn">
                <LogOut className="h-4 w-4" aria-hidden />
                Hand out
              </button>
            )}
          </div>
        )}
      </div>

      {/* Hand out / take back */}
      {mode !== "idle" && (
        <form onSubmit={submit} className="mt-5 space-y-4 border-t border-gray-100 pt-5">
          {mode === "out" && (
            <EmployeePicker
              value={holder}
              onChange={setHolder}
              excludeId={asset.employeeId}
              label={isOut ? `Who is it going to from ${holderName}?` : "Who is it going to?"}
              autoFocus
            />
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="move-date">{mode === "out" ? "Handed over on" : "Returned on"}</label>
              <input
                id="move-date"
                type="date"
                value={date}
                max={todayInput()}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="move-location">{mode === "out" ? "Site it goes to" : "Kept at"}</label>
              <LocationSelect
                id="move-location"
                value={locationId}
                onChange={setLocationId}
                currentName={asset.location}
                emptyLabel={asset.location ? "Keep where it is" : "Not recorded"}
              />
            </div>
            {mode === "back" && (
              <div className="sm:col-span-2">
                <label htmlFor="move-condition">Condition it came back in</label>
                <select id="move-condition" value={condition} onChange={(e) => setCondition(e.target.value as AssetStatus)}>
                  <option value="">
                    Unchanged ({ASSET_STATUS[asset.assetStatus ?? "ACTIVE"]?.label.toLowerCase()})
                  </option>
                  {RETURN_CONDITIONS.filter((s) => s !== asset.assetStatus).map((s) => (
                    <option key={s} value={s}>
                      {ASSET_STATUS[s].label}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="sm:col-span-2">
              <label htmlFor="move-notes">Notes</label>
              <textarea
                id="move-notes"
                rows={2}
                maxLength={500}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={mode === "out" ? "e.g. With charger and bag" : "e.g. Screen cracked, sent for repair"}
              />
            </div>
          </div>

          {error && (
            <p className="alert-error" role="alert">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setMode("idle")} className="btn-secondary" disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn" disabled={saving}>
              {saving
                ? "Saving..."
                : mode === "out"
                  ? holder
                    ? `Hand to ${holderChoiceLabel(holder) || "them"}`
                    : "Hand over"
                  : "Take back to store"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
};

export default AssetHolderPanel;

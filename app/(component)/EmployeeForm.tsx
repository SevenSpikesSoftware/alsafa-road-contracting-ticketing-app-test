"use client";

import React, { useEffect, useState } from "react";
import { IEmployee } from "../types";
import LocationSelect from "./LocationSelect";

interface LoginOption {
  _id: string;
  name: string;
  email: string;
}

function Switch({
  id,
  checked,
  onChange,
  title,
  body,
}: {
  id: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  title: string;
  body: string;
}) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-gray-200 px-4 py-3">
      <span>
        <span className="block text-sm font-medium text-gray-900">{title}</span>
        <span className="block text-sm font-normal text-gray-500">{body}</span>
      </span>
      <input id={id} type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden
        className="relative h-6 w-11 shrink-0 rounded-full bg-gray-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-blue-600 peer-checked:after:translate-x-5 peer-focus-visible:ring-4 peer-focus-visible:ring-blue-600/25"
      />
    </label>
  );
}

/**
 * Add someone to the staff directory, or change their details.
 * Admins can also link the person to their app login, so they see the
 * devices issued to them.
 */
const EmployeeForm: React.FC<{
  employee?: IEmployee;
  isAdmin: boolean;
  onSaved: (employee: IEmployee) => void;
  onCancel: () => void;
}> = ({ employee, isAdmin, onSaved, onCancel }) => {
  const isNew = !employee;
  const [form, setForm] = useState({
    fullName: employee?.fullName ?? "",
    employeeCode: employee?.employeeCode ?? "",
    designation: employee?.designation ?? "",
    locationId: employee?.locationId ?? "",
    isShared: employee?.isShared ?? false,
    active: employee?.active ?? true,
    notes: employee?.notes ?? "",
    profileId: employee?.profileId ?? "",
  });
  const [logins, setLogins] = useState<LoginOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isAdmin) return;
    fetch("/api/users", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : { users: [] }))
      .then((d) => setLogins(d.users || []))
      .catch(() => setLogins([]));
  }, [isAdmin]);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.fullName.trim()) {
      setError("Enter the person's name.");
      return;
    }
    if (!isNew && employee!.active && !form.active && employee!.assetCount > 0) {
      const ok = window.confirm(
        `${employee!.fullName} still has ${employee!.assetCount} asset${employee!.assetCount === 1 ? "" : "s"}. Mark them as left anyway? The assets stay with them until you take them back.`
      );
      if (!ok) return;
    }
    setSaving(true);
    try {
      const { profileId, ...rest } = form;
      const res = await fetch(isNew ? "/api/employees" : `/api/employees/${employee!._id}`, {
        method: isNew ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ formData: isAdmin ? { ...rest, profileId } : rest }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "The details could not be saved.");
      onSaved(data.employee);
    } catch (err: any) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="emp-name">Full name</label>
          <input id="emp-name" value={form.fullName} onChange={(e) => set("fullName", e.target.value)} required autoComplete="off" autoFocus={isNew} />
        </div>
        <div>
          <label htmlFor="emp-code">Employee code</label>
          <input id="emp-code" value={form.employeeCode} onChange={(e) => set("employeeCode", e.target.value)} placeholder="e.g. EMP001" autoComplete="off" />
        </div>
        <div>
          <label htmlFor="emp-designation">Job title</label>
          <input id="emp-designation" value={form.designation} onChange={(e) => set("designation", e.target.value)} placeholder="e.g. Site engineer" autoComplete="off" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="emp-location">Usual site</label>
          <LocationSelect id="emp-location" value={form.locationId} onChange={(v) => set("locationId", v)} currentName={employee?.location} emptyLabel="Not set" />
        </div>
        {isAdmin && (
          <div className="sm:col-span-2">
            <label htmlFor="emp-login">App login</label>
            <select id="emp-login" value={form.profileId} onChange={(e) => set("profileId", e.target.value)}>
              <option value="">No login</option>
              {logins.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name} ({u.email})
                </option>
              ))}
            </select>
            <p className="hint">With a login linked, they see the devices issued to them.</p>
          </div>
        )}
        <div className="sm:col-span-2">
          <Switch
            id="emp-shared"
            checked={form.isShared}
            onChange={(v) => set("isShared", v)}
            title="A team, consultant or store"
            body="Not one person, e.g. a site team or the IT store."
          />
        </div>
        {!isNew && (
          <div className="sm:col-span-2">
            <Switch
              id="emp-active"
              checked={form.active}
              onChange={(v) => set("active", v)}
              title="Still with the company"
              body="Switch off when they leave. Nothing can be handed to them after that."
            />
          </div>
        )}
        <div className="sm:col-span-2">
          <label htmlFor="emp-notes">Notes</label>
          <textarea id="emp-notes" rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
        </div>
      </div>

      {error && (
        <p className="alert-error" role="alert">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} className="btn-secondary" disabled={saving}>
          Cancel
        </button>
        <button type="submit" className="btn" disabled={saving}>
          {saving ? "Saving..." : isNew ? "Add person" : "Save changes"}
        </button>
      </div>
    </form>
  );
};

export default EmployeeForm;

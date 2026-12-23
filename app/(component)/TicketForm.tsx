"use client";

import React, { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Trash2 } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { ITicket } from "../types";
import StatusDisplay from "./StatusDisplay";
import { PRIORITY_TONE } from "./PriorityDisplay";
import {
  PRIORITY_LABELS,
  formatDateTime,
  personId,
  personName,
  ticketNumber,
} from "../libs/format";

type TicketLike = Partial<ITicket> & { _id: string };

const CATEGORIES = [
  "Hardware Problem",
  "Software Issue",
  "Network Issue",
  "Road Construction",
  "Equipment Maintenance",
  "Safety Issue",
  "Other",
];

const COUNTRIES = ["UAE", "Saudi Arabia", "Qatar", "Kuwait", "Bahrain", "Oman", "Jordan", "Lebanon", "Egypt", "Other"];

// Suggestions only: people can type any site, office or room.
const PLACES: Record<string, string[]> = {
  UAE: [
    "Main Office - Al Quoz",
    "Warsan 3 Site Office",
    "Site Office 1 - Dubai South",
    "Site Office 2 - Hatta Road",
    "Al Khawaneej Road Project",
    "Warehouse - Jebel Ali",
    "Abu Dhabi",
    "Dubai",
    "Sharjah",
    "Ajman",
    "Ras Al Khaimah",
    "Fujairah",
    "Al Ain",
  ],
  "Saudi Arabia": ["Riyadh", "Jeddah", "Dammam", "Khobar"],
};

const URGENCY_HINT: Record<number, string> = {
  1: "Whenever someone is free",
  2: "Within the week",
  3: "Slowing work down",
  4: "Stopping my work",
  5: "Site or team stopped",
};

const STATUSES = ["Not Started", "In Progress", "Completed"] as const;
const STATUS_WORD: Record<string, string> = {
  "Not Started": "Not started",
  "In Progress": "In progress",
  Completed: "Completed",
};

interface StaffOption {
  _id: string;
  name: string;
  role: string;
}

function Section({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="surface p-5 sm:p-6">
      <h2 className="section-title">{title}</h2>
      {note && <p className="mt-1 text-sm text-gray-500">{note}</p>}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

const TicketForm: React.FC<{ ticket: TicketLike }> = ({ ticket }) => {
  const isNew = ticket._id === "new";
  const router = useRouter();
  const { user } = useAuth();

  const role = user?.role ?? "user";
  const isAdmin = role === "admin";
  const isEngineer = role === "engineer";
  const isOwner = !!user && personId(ticket.createdBy) === user._id;

  // What this person may change (mirrors the database's own rules).
  const canEditDetails = isNew || isAdmin || (!isEngineer && isOwner);
  const canEditPriority = isNew || isAdmin;
  const canEditProgress = !isNew && (isAdmin || isEngineer);
  const canDelete = !isNew && (isAdmin || (!isEngineer && isOwner));
  const canSave = canEditDetails || canEditProgress;

  const [form, setForm] = useState({
    title: ticket.title ?? "",
    description: ticket.description ?? "",
    category: ticket.category ?? "Hardware Problem",
    country: ticket.country ?? "UAE",
    location: ticket.location ?? "",
    priority: ticket.priority ?? 3,
    status: (ticket.status ?? "Not Started") as string,
    progress: ticket.progress ?? 0,
    assignedTo: personId(ticket.assignedTo),
  });
  const [staff, setStaff] = useState<StaffOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!canEditProgress) return;
    fetch("/api/users", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : { users: [] }))
      .then((d) => setStaff((d.users || []).filter((u: StaffOption) => u.role !== "user")))
      .catch(() => setStaff([]));
  }, [canEditProgress]);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const setStatus = (status: string) =>
    setForm((f) => ({
      ...f,
      status,
      progress: status === "Completed" ? 100 : status === "Not Started" ? 0 : f.progress || 10,
    }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);

    // Send only the fields this person is allowed to change.
    const payload: Record<string, unknown> = {};
    if (canEditDetails) {
      Object.assign(payload, {
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        country: form.country,
        location: form.location.trim(),
      });
    }
    if (canEditPriority) payload.priority = form.priority;
    if (canEditProgress) {
      Object.assign(payload, {
        status: form.status,
        progress: form.progress,
        assignedTo: form.assignedTo,
      });
    }

    try {
      const res = await fetch(isNew ? "/api/Tickets" : `/api/Tickets/${ticket._id}`, {
        method: isNew ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ formData: payload }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || "The ticket could not be saved.");
      }
      router.push("/");
      router.refresh();
    } catch (err: any) {
      setError(err.message);
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this ticket? This cannot be undone.")) return;
    setDeleting(true);
    setError("");
    try {
      const res = await fetch(`/api/Tickets/${ticket._id}`, { method: "DELETE", credentials: "include" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || "The ticket could not be deleted.");
      }
      router.push("/");
      router.refresh();
    } catch (err: any) {
      setError(err.message);
      setDeleting(false);
    }
  };

  const places = PLACES[form.country] ?? [];

  return (
    <div className="page-narrow">
      <Link href="/" className="-ml-2 mb-4 inline-flex h-10 items-center gap-1.5 rounded-lg px-2 text-sm text-gray-600 hover:text-gray-900">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        All tickets
      </Link>

      {isNew ? (
        <header className="mb-6">
          <h1 className="display text-[1.75rem] sm:text-4xl">Report a problem</h1>
          <p className="mt-2 text-base text-gray-600">
            Tell us what is wrong and where. The team sees it straight away.
          </p>
        </header>
      ) : (
        <header className="mb-6">
          <div className="flex flex-wrap items-center gap-3">
            <StatusDisplay status={ticket.status ?? "Not Started"} />
            <span className="tabular text-sm text-gray-500">
              {ticketNumber({ _id: ticket._id, createdAt: ticket.createdAt ?? new Date() })}
            </span>
          </div>
          <h1 className="display mt-3 text-[1.75rem] text-balance sm:text-4xl">{ticket.title}</h1>
          <p className="mt-2 text-sm text-gray-500">
            Raised by {personName(ticket.createdBy, "unknown")} on {formatDateTime(ticket.createdAt)}
            {ticket.assignedTo ? `. ${personName(ticket.assignedTo)} is looking after it.` : "."}
          </p>
        </header>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Section
          title="What is the problem?"
          note={
            !canEditDetails
              ? "Only the person who raised this ticket, or an administrator, can change these details."
              : undefined
          }
        >
          <div>
            <label htmlFor="title">Short summary</label>
            <input
              id="title"
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="e.g. Printer on the 2nd floor is not printing"
              maxLength={120}
              required
              disabled={!canEditDetails}
            />
          </div>
          <div>
            <label htmlFor="description">Details</label>
            <textarea
              id="description"
              rows={5}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder="What happened, since when, and what you have tried."
              required
              disabled={!canEditDetails}
            />
          </div>
          <div>
            <label htmlFor="category">Type of problem</label>
            <select
              id="category"
              value={form.category}
              onChange={(e) => set("category", e.target.value)}
              disabled={!canEditDetails}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </Section>

        <Section title="Where is it?">
          <div className="grid gap-5 sm:grid-cols-[180px_1fr]">
            <div>
              <label htmlFor="country">Country</label>
              <select
                id="country"
                value={form.country}
                onChange={(e) => set("country", e.target.value)}
                disabled={!canEditDetails}
              >
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="location">Site or office</label>
              <input
                id="location"
                list="ticket-places"
                value={form.location}
                onChange={(e) => set("location", e.target.value)}
                placeholder="e.g. Warsan 3 Site Office"
                required
                disabled={!canEditDetails}
                autoComplete="off"
              />
              <datalist id="ticket-places">
                {places.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            </div>
          </div>
        </Section>

        <Section
          title="How urgent is it?"
          note={!canEditPriority ? "Ask the IT team if the urgency has changed." : undefined}
        >
          <fieldset disabled={!canEditPriority}>
            <legend className="sr-only">Priority</legend>
            <div className="grid gap-2 sm:grid-cols-5">
              {[1, 2, 3, 4, 5].map((level) => {
                const checked = form.priority === level;
                const tone = PRIORITY_TONE[level];
                return (
                  <label
                    key={level}
                    className={`relative flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition-colors sm:flex-col sm:items-start sm:gap-1.5 sm:px-3 ${
                      checked
                        ? "border-blue-600 bg-blue-50/60 ring-1 ring-blue-600"
                        : "border-gray-200 bg-white hover:border-gray-300"
                    } ${!canEditPriority ? "cursor-not-allowed opacity-70" : ""}`}
                  >
                    <input
                      type="radio"
                      name="priority"
                      value={level}
                      checked={checked}
                      onChange={() => set("priority", level)}
                      className="sr-only"
                    />
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${tone.dot}`} aria-hidden />
                    <span className="flex flex-col">
                      <span className="text-sm font-semibold text-gray-900">{PRIORITY_LABELS[level]}</span>
                      <span className="text-xs text-gray-500">{URGENCY_HINT[level]}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </Section>

        {canEditProgress && (
          <Section title="Progress">
            <fieldset>
              <legend className="text-sm font-medium text-gray-800">Status</legend>
              <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-xl bg-gray-100 p-1">
                {STATUSES.map((s) => {
                  const active = form.status === s;
                  return (
                    <label
                      key={s}
                      className={`flex h-10 cursor-pointer items-center justify-center rounded-lg text-sm font-medium transition-colors ${
                        active ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      <input
                        type="radio"
                        name="status"
                        value={s}
                        checked={active}
                        onChange={() => setStatus(s)}
                        className="sr-only"
                      />
                      {STATUS_WORD[s]}
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div>
              <div className="flex items-baseline justify-between">
                <label htmlFor="progress">How far along</label>
                <span className="tabular text-sm font-semibold text-gray-900">{form.progress}%</span>
              </div>
              <input
                id="progress"
                type="range"
                min={0}
                max={100}
                step={5}
                value={form.progress}
                onChange={(e) => set("progress", Number(e.target.value))}
                className="mt-3 h-2"
              />
            </div>

            <div>
              <label htmlFor="assignedTo">Who is handling it</label>
              <select id="assignedTo" value={form.assignedTo} onChange={(e) => set("assignedTo", e.target.value)}>
                <option value="">Nobody yet</option>
                {staff.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                    {s._id === user?._id ? " (me)" : ""}
                  </option>
                ))}
              </select>
            </div>
          </Section>
        )}

        {!isNew && !canEditProgress && (
          <Section title="Progress">
            <div className="flex items-center justify-between text-sm">
              <StatusDisplay status={ticket.status ?? "Not Started"} />
              <span className="tabular font-semibold text-gray-900">{ticket.progress ?? 0}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-gray-100">
              <div className="h-full rounded-full bg-blue-600" style={{ width: `${ticket.progress ?? 0}%` }} />
            </div>
            <p className="text-sm text-gray-500">The IT team updates this as they work on it.</p>
          </Section>
        )}

        {error && (
          <p className="alert-error" role="alert">
            {error}
          </p>
        )}

        {/* Actions sit at the bottom of the screen on phones so they are always in reach. */}
        {canSave && (
          <div className="action-bar sticky bottom-0 -mx-4 flex gap-2 border-t border-gray-200 bg-gray-50/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:justify-end sm:border-0 sm:bg-transparent sm:px-0 sm:py-2">
            <Link href="/" className="btn-secondary flex-1 sm:flex-none">
              Cancel
            </Link>
            <button type="submit" disabled={saving} className="btn flex-[2] sm:flex-none">
              {saving ? "Saving..." : isNew ? "Send ticket" : "Save changes"}
            </button>
          </div>
        )}
      </form>

      {canDelete && (
        <div className="mt-10 flex flex-col gap-3 border-t border-gray-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-500">No longer needed? Deleting removes it for everyone.</p>
          <button type="button" onClick={handleDelete} disabled={deleting} className="btn-danger">
            <Trash2 className="h-4 w-4" aria-hidden />
            {deleting ? "Deleting..." : "Delete ticket"}
          </button>
        </div>
      )}
    </div>
  );
};

export default TicketForm;

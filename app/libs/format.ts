// Shared display helpers so every screen shows numbers, dates and labels the
// same way.

/** Ticket number as staff and the IT Bot know it: TCK-YYYYMMDD-XXXX. */
export function ticketNumber(ticket: { _id: string; createdAt: Date | string }) {
  const d = new Date(ticket.createdAt);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `TCK-${y}${m}${day}-${ticket._id.slice(-4).toUpperCase()}`;
}

/** 11 Dec 2026 */
export function formatDate(date: Date | string | undefined | null) {
  if (!date) return "";
  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** 11 Dec 2026, 14:05 */
export function formatDateTime(date: Date | string | undefined | null) {
  if (!date) return "";
  return new Date(date).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** "Today", "Yesterday", "3 days ago", then the date. */
export function relativeDay(date: Date | string) {
  const d = new Date(date);
  const startOf = (x: Date) =>
    new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((startOf(new Date()) - startOf(d)) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return formatDate(d);
}

/** UNDER_MAINTENANCE -> "Under maintenance" */
export function humanize(value: string | undefined | null) {
  if (!value) return "";
  const s = value.replace(/_/g, " ").toLowerCase();
  const fixed = s.replace(/\bit\b/g, "IT").replace(/\bhr\b/g, "HR");
  return fixed.charAt(0).toUpperCase() + fixed.slice(1);
}

/** 12500 -> "AED 12,500.00" */
export function formatMoney(amount: number | undefined | null) {
  if (amount == null || Number.isNaN(amount)) return "";
  return `AED ${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** "Emmanuel Lim" -> "EL" */
export function initials(name: string | undefined | null) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export function personName(person: unknown, fallback = "") {
  if (person && typeof person === "object" && "name" in person) {
    return String((person as { name?: string }).name ?? fallback);
  }
  return fallback;
}

export function personId(person: unknown) {
  if (person && typeof person === "object" && "_id" in person) {
    return String((person as { _id?: string })._id ?? "");
  }
  return typeof person === "string" ? person : "";
}

export const PRIORITY_LABELS: Record<number, string> = {
  1: "Lowest",
  2: "Low",
  3: "Medium",
  4: "High",
  5: "Critical",
};

/** Today as YYYY-MM-DD in local time, for date inputs. */
export function todayInput() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Whole days from one date to another (or to today). */
export function daysBetween(from: Date | string, to?: Date | string | null) {
  const day = (x: Date) => Date.UTC(x.getFullYear(), x.getMonth(), x.getDate());
  return Math.round((day(to ? new Date(to) : new Date()) - day(new Date(from))) / 86_400_000);
}

/** 3 days, 5 months, 2 years: how long someone had something. */
export function formatDuration(days: number) {
  if (days < 1) return "less than a day";
  if (days < 45) return `${days} day${days === 1 ? "" : "s"}`;
  const months = Math.round(days / 30.44);
  if (months < 18) return `${months} month${months === 1 ? "" : "s"}`;
  const years = Math.round((days / 365.25) * 10) / 10;
  return `${years} years`;
}

/** 1234 -> "1,234" */
export function formatCount(n: number | undefined | null) {
  return (n ?? 0).toLocaleString("en-US");
}

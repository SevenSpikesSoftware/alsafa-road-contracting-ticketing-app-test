/**
 * Read-only tools for the IT Bot Assistant.
 *
 * Every tool queries Supabase with the signed-in user's own client, so
 * row-level security limits the bot to what that user may see.
 */
import { tool } from "ai";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";

const TZ = "Asia/Dubai";
const UAE_OFFSET_HOURS = 4; // The UAE has no daylight saving time.
const OPEN_STATUSES = ["Not Started", "In Progress"];
const PRIORITY_LABEL: Record<number, string> = {
  1: "Lowest",
  2: "Low",
  3: "Medium",
  4: "High",
  5: "Critical",
};

type Row = Record<string, any>;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function dubaiDateParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return { y: get("year"), m: get("month"), d: get("day") };
}

/** Midnight today in the UAE, as an ISO timestamp. */
function startOfTodayUAE() {
  const { y, m, d } = dubaiDateParts(new Date());
  return new Date(Date.UTC(+y, +m - 1, +d) - UAE_OFFSET_HOURS * 3600_000).toISOString();
}

/** Same format as the ticket table: TCK-YYYYMMDD-XXXX. */
function ticketNumber(row: Row) {
  const { y, m, d } = dubaiDateParts(new Date(row.created_at));
  return `TCK-${y}${m}${d}-${String(row.id).slice(-4).toUpperCase()}`;
}

/** Name from an embedded profile (an object, or a one-item array in the inferred types). */
function nameOf(embedded: any): string | null {
  const p = Array.isArray(embedded) ? embedded[0] : embedded;
  return p?.name ?? null;
}

function ageDays(iso: string) {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
}

const TICKET_FIELDS = `id, title, description, category, priority, progress, status,
  country, created_at, updated_at,
  site:locations!tickets_location_id_fkey(name),
  creator:profiles!tickets_created_by_fkey(name),
  assignee:profiles!tickets_assigned_to_fkey(name)`;

function ticketSummary(r: Row, withDescription = false) {
  return {
    number: ticketNumber(r),
    link: `/TicketPage/${r.id}`,
    title: r.title,
    ...(withDescription ? { description: r.description } : {}),
    status: r.status,
    priority: `${r.priority} (${PRIORITY_LABEL[r.priority] ?? "?"})`,
    progress: `${r.progress}%`,
    category: r.category,
    location: [nameOf(r.site), r.country].filter(Boolean).join(", "),
    createdBy: nameOf(r.creator),
    assignedTo: nameOf(r.assignee) ?? "Unassigned",
    createdAt: r.created_at,
    ageDays: ageDays(r.created_at),
  };
}

function failure(error: { message?: string } | null) {
  return { error: `Could not read the data: ${error?.message ?? "unknown error"}` };
}

// ---------------------------------------------------------------------------
// Tools
// ---------------------------------------------------------------------------
export function createChatTools(supabase: SupabaseClient, userId: string) {
  return {
    getTicketStats: tool({
      description:
        "Counts of the tickets this user can see: totals by status and priority, open (pending) tickets, high-priority open tickets, tickets created today, and the oldest open ticket. Use for any 'how many' question.",
      inputSchema: z.object({}),
      execute: async () => {
        const { data, error } = await supabase
          .from("tickets")
          .select("id, title, status, priority, created_at, assigned_to")
          .eq("active", true);
        if (error) return failure(error);

        const today = startOfTodayUAE();
        const open = data.filter((t) => OPEN_STATUSES.includes(t.status));
        const byStatus: Record<string, number> = {};
        const byPriority: Record<string, number> = {};
        for (const t of data) {
          byStatus[t.status] = (byStatus[t.status] ?? 0) + 1;
          const label = `${t.priority} (${PRIORITY_LABEL[t.priority]})`;
          byPriority[label] = (byPriority[label] ?? 0) + 1;
        }
        const oldest = [...open].sort((a, b) => a.created_at.localeCompare(b.created_at))[0];

        return {
          totalVisible: data.length,
          byStatus,
          byPriority,
          openPending: open.length,
          openHighPriority: open.filter((t) => t.priority >= 4).length,
          openUnassigned: open.filter((t) => !t.assigned_to).length,
          openAssignedToMe: open.filter((t) => t.assigned_to === userId).length,
          createdToday: data.filter((t) => t.created_at >= today).length,
          highPriorityCreatedToday: data.filter(
            (t) => t.created_at >= today && t.priority >= 4
          ).length,
          oldestOpen: oldest
            ? {
                number: ticketNumber(oldest),
                link: `/TicketPage/${oldest.id}`,
                title: oldest.title,
                ageDays: ageDays(oldest.created_at),
              }
            : null,
        };
      },
    }),

    listTickets: tool({
      description:
        "List tickets this user can see, with filters. Use for pending tickets, high priority tickets, today's tickets, long outstanding (oldest) tickets, or tickets assigned to the user.",
      inputSchema: z.object({
        status: z
          .enum(["open", "Not Started", "In Progress", "Completed", "all"])
          .default("open")
          .describe("'open' = Not Started or In Progress"),
        minPriority: z
          .number()
          .int()
          .min(1)
          .max(5)
          .optional()
          .describe("4 for high priority (High and Critical)"),
        createdToday: z.boolean().optional().describe("Only tickets created today (UAE time)"),
        assignedToMe: z.boolean().optional(),
        unassigned: z.boolean().optional(),
        sort: z
          .enum(["newest", "oldest", "priority"])
          .default("newest")
          .describe("'oldest' for long outstanding tickets"),
        limit: z.number().int().min(1).max(20).default(10),
      }),
      execute: async (input) => {
        let query = supabase
          .from("tickets")
          .select(TICKET_FIELDS, { count: "exact" })
          .eq("active", true);

        if (input.status === "open") query = query.in("status", OPEN_STATUSES);
        else if (input.status !== "all") query = query.eq("status", input.status);
        if (input.minPriority) query = query.gte("priority", input.minPriority);
        if (input.createdToday) query = query.gte("created_at", startOfTodayUAE());
        if (input.assignedToMe) query = query.eq("assigned_to", userId);
        if (input.unassigned) query = query.is("assigned_to", null);

        query =
          input.sort === "priority"
            ? query.order("priority", { ascending: false }).order("created_at", { ascending: true })
            : query.order("created_at", { ascending: input.sort === "oldest" });

        const { data, error, count } = await query.limit(input.limit);
        if (error) return failure(error);

        return {
          totalMatching: count ?? data.length,
          shown: data.length,
          tickets: data.map((t) => ticketSummary(t)),
        };
      },
    }),

    getTicketDetails: tool({
      description:
        "Full details of one ticket, found by its number (TCK-YYYYMMDD-XXXX), the last 4 characters of its number, or words from its title.",
      inputSchema: z.object({
        query: z.string().min(2).describe("Ticket number, its last 4 characters, or title words"),
      }),
      execute: async ({ query }) => {
        const suffix = query.trim().match(/([0-9a-f]{4})$/i)?.[1]?.toLowerCase();

        const { data, error } = await supabase
          .from("tickets")
          .select(TICKET_FIELDS)
          .eq("active", true)
          .order("created_at", { ascending: false });
        if (error) return failure(error);

        const words = query.toLowerCase();
        const matches = data.filter(
          (t) =>
            (suffix && String(t.id).toLowerCase().endsWith(suffix)) ||
            t.title.toLowerCase().includes(words)
        );

        if (matches.length === 0) return { found: 0, message: "No visible ticket matches that." };
        return {
          found: matches.length,
          tickets: matches.slice(0, 3).map((t) => ticketSummary(t, true)),
        };
      },
    }),

    listAssets: tool({
      description:
        "Company assets this user can see (admins: all; engineers: their department; users: assets assigned to them), with optional filters.",
      inputSchema: z.object({
        assignedToMe: z.boolean().optional(),
        status: z
          .enum([
            "ACTIVE",
            "INACTIVE",
            "UNDER_MAINTENANCE",
            "DISPOSED",
            "LOST",
            "DAMAGED",
            "ON_LOAN",
            "RETIRED",
          ])
          .optional(),
        limit: z.number().int().min(1).max(20).default(10),
      }),
      execute: async (input) => {
        let query = supabase
          .from("assets")
          .select(
            `id, asset_number, asset_tag, category, sub_category, brand, asset_model, asset_status,
             serial_number, holder_name, department, asset_price, warranty_expiry,
             assignee:profiles!assets_assigned_to_fkey(name),
             site:locations!assets_location_id_fkey(name)`,
            { count: "exact" }
          )
          .eq("active", true)
          .order("created_at", { ascending: false });

        if (input.assignedToMe) query = query.eq("assigned_to", userId);
        if (input.status) query = query.eq("asset_status", input.status);

        const { data, error, count } = await query.limit(input.limit);
        if (error) return failure(error);

        return {
          totalMatching: count ?? data.length,
          assets: data.map((a) => ({
            assetNumber: a.asset_number,
            assetTag: a.asset_tag,
            serialNumber: a.serial_number,
            link: `/assets/${a.id}`,
            item: [a.brand, a.asset_model].filter(Boolean).join(" ") || a.sub_category || a.category,
            category: a.category,
            status: a.asset_status,
            location: nameOf(a.site),
            department: a.department,
            assignedTo: a.holder_name ?? nameOf(a.assignee) ?? "Unassigned",
            priceAED: a.asset_price == null ? null : Number(a.asset_price),
            warrantyExpiry: a.warranty_expiry,
          })),
        };
      },
    }),

    listRequisitions: tool({
      description:
        "Purchase requisitions this user can see (admins: all; engineers: their department; users: their own).",
      inputSchema: z.object({
        status: z
          .string()
          .optional()
          .describe("e.g. DRAFT, SUBMITTED, PENDING_MANAGER_APPROVAL, APPROVED, COMPLETED"),
        mine: z.boolean().optional().describe("Only requisitions this user requested"),
        limit: z.number().int().min(1).max(20).default(10),
      }),
      execute: async (input) => {
        let query = supabase
          .from("requisitions")
          .select(
            "id, requisition_number, category, status, priority, total_amount, currency, staff_name, department, created_at",
            { count: "exact" }
          )
          .eq("active", true)
          .order("created_at", { ascending: false });

        if (input.status) query = query.eq("status", input.status.toUpperCase());
        if (input.mine) query = query.eq("requested_by", userId);

        const { data, error, count } = await query.limit(input.limit);
        if (error) return failure(error);

        return {
          totalMatching: count ?? data.length,
          requisitions: data.map((r) => ({
            number: r.requisition_number,
            category: r.category,
            status: r.status,
            priority: r.priority,
            total: `${Number(r.total_amount).toLocaleString("en-US")} ${r.currency}`,
            requestedBy: r.staff_name,
            department: r.department,
            ageDays: ageDays(r.created_at),
          })),
        };
      },
    }),
  };
}

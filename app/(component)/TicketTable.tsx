"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { ITicket } from "../types";
import { useAuth } from "../contexts/AuthContext";
import StatusDisplay from "./StatusDisplay";
import PriorityDisplay from "./PriorityDisplay";
import ProgressDisplay from "./ProgressDisplay";
import { EmptyState } from "./ui";
import { personName, relativeDay, ticketNumber } from "../libs/format";

type Tab = "open" | "completed" | "all";
type Sort = "newest" | "oldest" | "priority";

interface TicketTableProps {
  tickets: ITicket[];
}

const TicketTable: React.FC<TicketTableProps> = ({ tickets }) => {
  const { user } = useAuth();
  const isStaff = user?.role === "admin" || user?.role === "engineer";

  const [tab, setTab] = useState<Tab>("open");
  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState("all");
  const [sort, setSort] = useState<Sort>("newest");

  const counts = useMemo(
    () => ({
      open: tickets.filter((t) => t.status !== "Completed").length,
      completed: tickets.filter((t) => t.status === "Completed").length,
      all: tickets.length,
    }),
    [tickets]
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tickets
      .filter((t) =>
        tab === "all" ? true : tab === "completed" ? t.status === "Completed" : t.status !== "Completed"
      )
      .filter((t) => priority === "all" || t.priority >= Number(priority))
      .filter(
        (t) =>
          !q ||
          t.title.toLowerCase().includes(q) ||
          t.description?.toLowerCase().includes(q) ||
          ticketNumber(t).toLowerCase().includes(q) ||
          personName(t.createdBy).toLowerCase().includes(q)
      )
      .sort((a, b) => {
        if (sort === "priority") {
          return b.priority - a.priority || +new Date(b.createdAt) - +new Date(a.createdAt);
        }
        const diff = +new Date(a.createdAt) - +new Date(b.createdAt);
        return sort === "oldest" ? diff : -diff;
      });
  }, [tickets, tab, query, priority, sort]);

  const filtered = query.trim() !== "" || priority !== "all";

  const TABS: { id: Tab; label: string }[] = [
    { id: "open", label: "Open" },
    { id: "completed", label: "Completed" },
    { id: "all", label: "All" },
  ];

  return (
    <section aria-label="Tickets">
      {/* Tabs and tools */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-1 rounded-xl bg-gray-100 p-1 sm:self-start" role="tablist" aria-label="Show">
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`flex h-10 flex-1 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors sm:flex-none ${
                  active ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
                }`}
              >
                {t.label}
                <span className={`tabular text-xs ${active ? "text-blue-700" : "text-gray-500"}`}>
                  {counts[t.id]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="relative sm:w-72">
            <span className="sr-only">Search tickets</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 mt-[3px] h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title, number or name"
              className="!pl-10"
            />
          </label>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <label className="sm:w-40">
              <span className="sr-only">Priority</span>
              <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value="all">Any priority</option>
                <option value="5">Critical only</option>
                <option value="4">High and above</option>
                <option value="3">Medium and above</option>
              </select>
            </label>
            <label className="sm:w-40">
              <span className="sr-only">Sort</span>
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="priority">Most urgent first</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      {/* List */}
      <div className="surface mt-4 overflow-hidden">
        {/* Column names, wide screens only */}
        <div
          className={`hidden border-b border-gray-100 px-5 py-3 text-xs font-medium text-gray-500 lg:grid lg:gap-6 ${
            isStaff ? "lg:grid-cols-[minmax(0,1fr)_120px_150px_140px_100px_16px]" : "lg:grid-cols-[minmax(0,1fr)_120px_140px_100px_16px]"
          }`}
        >
          <span>Ticket</span>
          <span>Priority</span>
          {isStaff && <span>Raised by</span>}
          <span>Status</span>
          <span>Raised</span>
          <span />
        </div>

        {visible.length === 0 ? (
          filtered ? (
            <EmptyState
              icon={<Search className="h-5 w-5" />}
              title="No tickets match"
              body="Try another word, or show every priority."
              action={
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setQuery("");
                    setPriority("all");
                  }}
                >
                  Clear search
                </button>
              }
            />
          ) : tab === "open" ? (
            <EmptyState
              title="Nothing open right now"
              body={
                tickets.length
                  ? "Every ticket is completed. If something new comes up, report it here."
                  : "When something breaks or needs fixing, report it and we will track it to done."
              }
              action={
                <Link href="/TicketPage/new" className="btn">
                  Report a problem
                </Link>
              }
            />
          ) : (
            <EmptyState title="No tickets here yet" />
          )
        ) : (
          <ul className="divide-y divide-gray-100">
            {visible.map((t) => (
              <li key={t._id}>
                <Link
                  href={`/TicketPage/${t._id}`}
                  className={`group block px-4 py-4 transition-colors hover:bg-gray-50 focus-visible:bg-gray-50 sm:px-5 lg:grid lg:items-center lg:gap-6 ${
                    isStaff
                      ? "lg:grid-cols-[minmax(0,1fr)_120px_150px_140px_100px_16px]"
                      : "lg:grid-cols-[minmax(0,1fr)_120px_140px_100px_16px]"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-medium text-gray-900 group-hover:text-blue-700">
                      {t.title}
                    </p>
                    <p className="mt-0.5 truncate text-sm text-gray-500">
                      <span className="tabular">{ticketNumber(t)}</span>
                      <span className="px-1.5 text-gray-300">/</span>
                      {t.category}
                      {t.location ? `, ${t.location}` : ""}
                    </p>
                  </div>

                  {/* On phones the details sit on one wrapped line under the title */}
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 lg:contents">
                    <span className="lg:block">
                      <PriorityDisplay priority={t.priority} />
                    </span>
                    {isStaff && (
                      <span className="hidden truncate text-sm text-gray-700 lg:block">
                        {personName(t.createdBy, "Unknown")}
                      </span>
                    )}
                    <span className="flex flex-col items-start gap-1.5 lg:pr-2">
                      <StatusDisplay status={t.status} />
                      {t.status === "In Progress" && (
                        <span className="hidden w-24 lg:block">
                          <ProgressDisplay progress={t.progress} />
                        </span>
                      )}
                    </span>
                    <span className="text-sm text-gray-500 lg:block">
                      {relativeDay(t.createdAt)}
                      {isStaff && (
                        <span className="lg:hidden"> by {personName(t.createdBy, "Unknown")}</span>
                      )}
                    </span>
                    <ChevronRight
                      className="hidden h-4 w-4 text-gray-300 transition-transform group-hover:translate-x-0.5 group-hover:text-gray-500 lg:block"
                      aria-hidden
                    />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {visible.length > 0 && (
        <p className="mt-3 text-sm text-gray-500">
          Showing {visible.length} of {counts[tab]} {tab === "all" ? "" : `${tab} `}ticket{counts[tab] === 1 ? "" : "s"}
        </p>
      )}
    </section>
  );
};

export default TicketTable;

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import TicketTable from "./TicketTable";
import { useAuth } from "../contexts/AuthContext";
import { ITicket } from "../types";
import { ErrorPanel, PageHeader } from "./ui";

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

/** One plain sentence about what needs attention. */
function summary(tickets: ITicket[], isStaff: boolean) {
  const open = tickets.filter((t) => t.status !== "Completed");
  const urgent = open.filter((t) => t.priority >= 4).length;
  if (open.length === 0) {
    return isStaff ? "No open tickets. A quiet day on site." : "You have no open tickets.";
  }
  const openText = `${open.length} open ticket${open.length === 1 ? "" : "s"}`;
  const urgentText = urgent ? `, ${urgent} of them high priority` : "";
  return isStaff ? `${openText}${urgentText}.` : `You have ${openText}${urgentText}.`;
}

const DashboardContent: React.FC = () => {
  const [tickets, setTickets] = useState<ITicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { user } = useAuth();
  const isStaff = user?.role === "admin" || user?.role === "engineer";

  const fetchTickets = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/Tickets`, { cache: "no-store", credentials: "include" });
      if (res.status === 401) {
        setError("Your session has ended. Sign in again to see your tickets.");
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setTickets(data.tickets || []);
    } catch (err) {
      console.error("Failed to fetch tickets:", err);
      setError("The ticket list could not load. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  if (error) {
    return (
      <ErrorPanel
        title="Tickets did not load"
        body={error}
        action={
          <button type="button" onClick={fetchTickets} className="btn">
            Try again
          </button>
        }
      />
    );
  }

  const firstName = user?.name?.split(" ")[0] ?? "";

  return (
    <div className="page">
      <PageHeader
        title={`${greeting()}, ${firstName}`}
        subtitle={loading ? " " : summary(tickets, isStaff)}
        action={
          // The top bar carries this button on wider screens.
          <Link href="/TicketPage/new" className="btn h-12 w-full text-base sm:hidden">
            <Plus className="h-5 w-5" aria-hidden />
            New ticket
          </Link>
        }
      />

      {loading ? (
        <div aria-busy="true" aria-label="Loading tickets">
          <div className="h-12 w-72 animate-pulse rounded-xl bg-gray-100" />
          <div className="surface mt-4 divide-y divide-gray-100">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="px-5 py-5">
                <div className="h-4 w-2/5 animate-pulse rounded bg-gray-100" />
                <div className="mt-2 h-3 w-1/4 animate-pulse rounded bg-gray-100" />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <TicketTable tickets={tickets} />
      )}
    </div>
  );
};

export default DashboardContent;

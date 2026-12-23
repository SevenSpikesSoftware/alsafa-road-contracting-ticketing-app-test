"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../../contexts/AuthContext";
import TicketForm from "../../(component)/TicketForm";
import { ErrorPanel, PageLoader } from "../../(component)/ui";

const TicketPage = ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = use(params);
  const { user, loading } = useAuth();
  const router = useRouter();
  const [ticket, setTicket] = useState<any>(id === "new" ? { _id: "new" } : null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  useEffect(() => {
    if (!user || id === "new") return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/Tickets/${id}`, { credentials: "include", cache: "no-store" });
        if (res.status === 404 || res.status === 400) {
          throw new Error("This ticket does not exist, or it is not shared with you.");
        }
        if (!res.ok) throw new Error("The ticket could not load. Check your connection and try again.");
        const data = await res.json();
        if (!cancelled) setTicket(data.foundTicket);
      } catch (err: any) {
        if (!cancelled) setError(err.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, id]);

  if (loading || !user) return <PageLoader />;

  if (error) {
    return (
      <ErrorPanel
        title="Ticket not found"
        body={error}
        action={
          <Link href="/" className="btn">
            Back to tickets
          </Link>
        }
      />
    );
  }

  if (!ticket) return <PageLoader label="Loading ticket" />;

  return <TicketForm ticket={ticket} />;
};

export default TicketPage;

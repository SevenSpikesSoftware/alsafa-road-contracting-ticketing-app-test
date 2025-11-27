"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { useRouter } from "next/navigation";
import TicketForm from "../../(component)/TicketForm";

const TicketPage = ({ params }: { params: any }) => {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [ticket, setTicket] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  useEffect(() => {
    const fetchTicket = async () => {
      if (!user) return;

      const resolvedParams = await params;
      const { id } = resolvedParams;
      const EDITMODE = id === "new" ? false : true;

      if (EDITMODE) {
        try {
          const res = await fetch(`/api/Tickets/${id}`, {
            credentials: "include",
            cache: "no-store",
          });

          if (!res.ok) {
            throw new Error(`Failed to get ticket! status: ${res.status}`);
          }

          const response = await res.json();
          setTicket(response?.foundTicket || {});
        } catch (error: any) {
          console.error("Error fetching ticket:", error);
          setError(error.message);
          setTicket(null);
        }
      } else {
        setTicket({
          _id: "new",
        });
      }
      setIsLoading(false);
    };

    fetchTicket();
  }, [user, params]);

  if (loading || isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  if (error) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-red-500">Error loading ticket: {error}</div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div>Loading ticket...</div>
      </div>
    );
  }

  return <TicketForm ticket={ticket} />;
};

export default TicketPage;

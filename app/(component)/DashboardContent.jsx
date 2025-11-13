"use client";

import React, { useState, useEffect } from "react";
import TicketCard from "./TicketCard";
import { useAuth } from "../contexts/AuthContext";

const DashboardContent = () => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { user } = useAuth();

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      const baseUrl =
        process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
      const res = await fetch(`${baseUrl}/api/Tickets`, {
        cache: "no-store",
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 401) {
          setError("Please log in to view tickets");
          return;
        }
        throw new Error(`HTTP error! status: ${res.status}`);
      }

      const data = await res.json();
      setTickets(data.tickets || []);
    } catch (error) {
      console.error("Failed to fetch tickets:", error);
      setError("Failed to load tickets");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-default-text">Loading tickets...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-5">
        <div className="bg-red-500 text-white p-4 rounded">{error}</div>
      </div>
    );
  }

  if (!tickets || tickets.length === 0) {
    return (
      <div className="p-5">
        <div className="text-center">
          <h2 className="text-xl mb-4">No tickets found</h2>
          <p className="text-gray-400 mb-4">
            {user?.role === "user"
              ? "You haven't created any tickets yet."
              : "No tickets available in the system."}
          </p>
          <a
            href="/TicketPage/new"
            className="bg-blue-accent hover:bg-blue-accent-hover text-white px-4 py-2 rounded"
          >
            Create Your First Ticket
          </a>
        </div>
      </div>
    );
  }

  const uniqueCategories = [
    ...new Set(tickets.map((ticket) => ticket.category)),
  ];

  return (
    <div className="p-5">
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-2">Welcome, {user?.name}!</h1>
        <p className="text-gray-400">
          Role:{" "}
          <span className="capitalize text-blue-accent">{user?.role}</span>
          {user?.role === "admin" && " - You can view and manage all tickets"}
          {user?.role === "engineer" &&
            " - You can view all tickets and update status"}
          {user?.role === "user" &&
            " - You can view and manage your own tickets"}
        </p>
      </div>

      <div>
        {uniqueCategories.map((uniqueCategory, categoryIndex) => (
          <div key={categoryIndex} className="mb-6">
            <h2 className="text-xl font-semibold mb-3 text-blue-accent">
              {uniqueCategory}
            </h2>
            <div className="lg:grid grid-cols-2 xl:grid-cols-4 gap-4">
              {tickets
                .filter((ticket) => ticket.category === uniqueCategory)
                .map((filteredTicket, _index) => (
                  <TicketCard
                    key={filteredTicket._id}
                    ticket={filteredTicket}
                  />
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DashboardContent;

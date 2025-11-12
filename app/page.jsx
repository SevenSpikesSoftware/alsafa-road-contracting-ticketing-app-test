import React from "react";
import TicketCard from "./(component)/TicketCard";

const getTickets = async () => {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/Tickets`, { cache: "no-store" });
    return res.json();
  } catch (error) {
    console.error("Failed to fetch tickets:", error);
    return [];
  }
};

const DashboardPage = () => {
  return (
    <div className="p-5">
      <div className="lg:grid grid-cols-2 xl:grid-cols-4">
        <TicketCard />
        <TicketCard />
        <TicketCard />
        <TicketCard />
        <TicketCard />
        <TicketCard />
      </div>
    </div>
  );
};

export default DashboardPage;

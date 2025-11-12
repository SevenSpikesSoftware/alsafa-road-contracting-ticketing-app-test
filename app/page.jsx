import React from "react";
import TicketCard from "./(component)/TicketCard";

const getTickets = async () => {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/Tickets`, { cache: "no-store" });

    if (!res.ok) {
      throw new Error(`HTTP error! status: ${res.status}`);
    }

    return res.json();
  } catch (error) {
    console.error("Failed to fetch tickets:", error);
    return { tickets: [] }; // Return the expected structure
  }
};

const DashboardPage = async () => {
  const { tickets } = await getTickets();
  console.log(tickets);

  // Handle case where tickets might be undefined or empty
  if (!tickets || tickets.length === 0) {
    return (
      <div className="p-5">
        <h2>No tickets found</h2>
      </div>
    );
  }

  const uniqueCategories = [
    ...new Set(tickets.map((ticket) => ticket.category)),
  ];

  return (
    <div className="p-5">
      <div>
        {uniqueCategories.map((uniqueCategory, categoryIndex) => (
          <div key={categoryIndex} className="mb-4">
            <h2>{uniqueCategory}</h2>
            <div className="lg:grid grid-cols-2 xl:grid-cols-4">
              {tickets
                .filter((ticket) => ticket.category === uniqueCategory)
                .map((filteredTicket, _index) => (
                  <TicketCard
                    id={_index}
                    key={_index}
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

export default DashboardPage;

import TicketForm from "@/app/(component)/TicketForm";
import React from "react";

const getTicketbyId = async (id) => {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/Tickets/${id}`, {
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error(`Failed to get ticket! status: ${res.status}`);
    }

    return res.json();
  } catch (error) {
    console.log(error);
  }
};

const TicketPage = async ({ params }) => {
  const { id } = await params;
  const EDITMODE = id === "new" ? false : true;
  let updateTicketData = {};

  if (EDITMODE) {
    try {
      const response = await getTicketbyId(id);
      updateTicketData = response?.foundTicket || {};
    } catch (error) {
      console.error("Error fetching ticket:", error);
      updateTicketData = {};
    }
  } else {
    updateTicketData = {
      _id: "new",
    };
  }

  return <TicketForm ticket={updateTicketData} />;
};

export default TicketPage;

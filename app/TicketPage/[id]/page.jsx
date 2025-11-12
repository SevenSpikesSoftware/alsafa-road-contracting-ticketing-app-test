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
  const EDITMODE = params.id === "new" ? false : true;
  let updateTicketData = {};

  const { id } = await params;
  if (EDITMODE) {
    updateTicketData = await getTicketbyId(id);
    console.log("Update Ticket Data:", updateTicketData);
  }

  return <TicketForm />;
};

export default TicketPage;

import TicketForm from "@/app/(component)/TicketForm";
import React from "react";

const TicketPage = async ({ params }) => {
  const { id } = await params;

  return <TicketForm />;
};

export default TicketPage;

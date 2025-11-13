"use client";

import React from "react";
import DeleteBlock from "./DeleteBlock";
import PriorityDisplayPage from "./PriorityDisplay";
import ProgressDisplayPage from "./ProgressDisplay";
import StatusDisplayPage from "./StatusDisplay";
import Link from "next/link";
import { useAuth } from "../contexts/AuthContext";

const TicketCard = ({ ticket }) => {
  const { user, canManageTicket } = useAuth();

  const formatTimestamp = (timestamp) => {
    const options = {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    };
    const date = new Date(timestamp);
    const formattedDate = date.toLocaleString("en-US", options);
    return formattedDate;
  };

  const canDeleteTicket = () => {
    if (!user) return false;
    return ticket.createdBy && ticket.createdBy._id === user._id;
  };

  return (
    <div className="flex flex-col bg-card hover:bg-card-hover rounded-md shadow-lg p-3 m-2">
      <div className="flex mb-3">
        <PriorityDisplayPage priority={ticket.priority} />
        <div className="ml-auto">
          {canDeleteTicket() && <DeleteBlock id={ticket._id} />}
        </div>
      </div>
      <Link
        href={`/TicketPage/${ticket._id}`}
        style={{ display: "contents" }}
        className=""
      >
        <h4>{ticket.title}</h4>
        <hr className="h-px border-0 bg-page mb-2" />
        <p className="whitespace-pre-wrap">{ticket.description}</p>
        <div className="flex-grow"></div>
        <div className="flex mt-2">
          <div className="flex flex-col">
            <p className="text-xs my-1">{formatTimestamp(ticket.createdAt)}</p>
            {ticket.createdBy && (
              <p className="text-xs text-gray-400">
                Created by: {ticket.createdBy.name}
              </p>
            )}
            <ProgressDisplayPage progress={ticket.progress} />
          </div>
          <div className="ml-auto flex items-end">
            <StatusDisplayPage status={ticket.status} />
          </div>
        </div>
      </Link>
    </div>
  );
};

export default TicketCard;

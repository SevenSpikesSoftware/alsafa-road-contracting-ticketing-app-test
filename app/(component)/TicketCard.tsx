"use client";

import React from "react";
import DeleteBlock from "./DeleteBlock";
import PriorityDisplayPage from "./PriorityDisplay";
import ProgressDisplayPage from "./ProgressDisplay";
import StatusDisplayPage from "./StatusDisplay";
import Link from "next/link";
import { useAuth } from "../contexts/AuthContext";
import { ITicket, TicketCardProps } from "../types";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUser, faCalendar, faEdit } from "@fortawesome/free-solid-svg-icons";

const TicketCard: React.FC<TicketCardProps> = ({ ticket }) => {
  const { user } = useAuth();

  const formatTimestamp = (timestamp: string | Date) => {
    const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const canDeleteTicket = () => {
    if (!user) return false;
    if (user.role === "admin") return true;
    return (
      ticket.createdBy &&
      typeof ticket.createdBy === "object" &&
      ticket.createdBy._id === user._id
    );
  };

  const canEditTicket = () => {
    if (!user) return false;
    if (user.role === "admin" || user.role === "engineer") return true;
    return (
      ticket.createdBy &&
      typeof ticket.createdBy === "object" &&
      ticket.createdBy._id === user._id
    );
  };

  return (
    <div className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200 border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <Link
              href={`/TicketPage/${ticket._id}`}
              className="block hover:text-blue-600 transition-colors"
            >
              <h3 className="text-lg font-semibold text-gray-900 truncate">
                {ticket.title}
              </h3>
            </Link>
            <div className="mt-1 flex items-center space-x-4 text-sm text-gray-500">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                {ticket.category}
              </span>
              <PriorityDisplayPage priority={ticket.priority} />
            </div>
          </div>
          <div className="flex items-center space-x-2 ml-4">
            {canEditTicket() && (
              <Link
                href={`/TicketPage/${ticket._id}`}
                className="text-gray-400 hover:text-blue-600 transition-colors"
                title="Edit ticket"
              >
                <FontAwesomeIcon icon={faEdit} className="text-sm" />
              </Link>
            )}
            {canDeleteTicket() && <DeleteBlock id={ticket._id} />}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <Link href={`/TicketPage/${ticket._id}`} className="block">
          <p className="text-gray-700 text-sm line-clamp-3 mb-4">
            {ticket.description}
          </p>
        </Link>

        {/* Progress */}
        <div className="mb-4">
          <div className="flex justify-between text-sm text-gray-600 mb-1">
            <span>Progress</span>
            <span>{ticket.progress}%</span>
          </div>
          <ProgressDisplayPage progress={ticket.progress} />
        </div>

        {/* Status */}
        <div className="flex justify-between items-center">
          <StatusDisplayPage status={ticket.status} />
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-3 bg-gray-50 border-t border-gray-100">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center space-x-4">
            {ticket.createdBy && (
              <div className="flex items-center">
                <FontAwesomeIcon icon={faUser} className="mr-1" />
                <span>
                  {typeof ticket.createdBy === "object"
                    ? ticket.createdBy.name
                    : ticket.createdBy}
                </span>
              </div>
            )}
          </div>
          <div className="flex items-center">
            <FontAwesomeIcon icon={faCalendar} className="mr-1" />
            <span>{formatTimestamp(ticket.createdAt)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TicketCard;

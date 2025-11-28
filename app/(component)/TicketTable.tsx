"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "../contexts/AuthContext";
import { ITicket } from "../types";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEdit,
  faEye,
  faTrash,
  faCalendar,
  faUser,
  faExclamationTriangle,
  faSnowflake,
  faFire,
  faFlag,
  faCircle,
  faSearch,
  faFilter,
  faSort,
  faSortUp,
  faSortDown,
} from "@fortawesome/free-solid-svg-icons";

interface TicketTableProps {
  tickets: ITicket[];
  onTicketDelete?: (ticketId: string) => void;
}

type SortField = "ticketNumber" | "title" | "priority" | "status" | "createdAt";
type SortOrder = "asc" | "desc";

const TicketTable: React.FC<TicketTableProps> = ({
  tickets,
  onTicketDelete,
}) => {
  const { user } = useAuth();
  const [sortField, setSortField] = useState<SortField>("createdAt");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");

  // Generate ticket number based on creation date and ID
  const generateTicketNumber = (ticket: ITicket): string => {
    const date = new Date(ticket.createdAt);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const id = ticket._id.slice(-4).toUpperCase();
    return `TCK-${year}${month}${day}-${id}`;
  };

  // Priority configuration
  const getPriorityConfig = (priority: number) => {
    const configs = {
      1: {
        label: "Lowest",
        color: "text-blue-600",
        bgColor: "bg-blue-50",
        icon: faCircle,
      },
      2: {
        label: "Low",
        color: "text-green-600",
        bgColor: "bg-green-50",
        icon: faSnowflake,
      },
      3: {
        label: "Medium",
        color: "text-yellow-600",
        bgColor: "bg-yellow-50",
        icon: faFlag,
      },
      4: {
        label: "High",
        color: "text-orange-600",
        bgColor: "bg-orange-50",
        icon: faExclamationTriangle,
      },
      5: {
        label: "Critical",
        color: "text-red-600",
        bgColor: "bg-red-50",
        icon: faFire,
      },
    };
    return configs[priority as keyof typeof configs] || configs[3];
  };

  // Status configuration
  const getStatusConfig = (status: string) => {
    const configs = {
      "Not Started": {
        color: "text-gray-600",
        bgColor: "bg-gray-100",
        label: "Pending",
      },
      "In Progress": {
        color: "text-blue-600",
        bgColor: "bg-blue-100",
        label: "Pending",
      },
      Completed: {
        color: "text-green-600",
        bgColor: "bg-green-100",
        label: "Completed",
      },
    };
    return configs[status as keyof typeof configs] || configs["Not Started"];
  };

  // Format date
  const formatDate = (date: string | Date): string => {
    const d = new Date(date);
    return d.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Sort tickets
  const sortedTickets = [...tickets].sort((a, b) => {
    let aValue: any, bValue: any;

    switch (sortField) {
      case "ticketNumber":
        aValue = generateTicketNumber(a);
        bValue = generateTicketNumber(b);
        break;
      case "title":
        aValue = a.title.toLowerCase();
        bValue = b.title.toLowerCase();
        break;
      case "priority":
        aValue = a.priority;
        bValue = b.priority;
        break;
      case "status":
        aValue = a.status;
        bValue = b.status;
        break;
      case "createdAt":
        aValue = new Date(a.createdAt).getTime();
        bValue = new Date(b.createdAt).getTime();
        break;
      default:
        return 0;
    }

    if (aValue < bValue) return sortOrder === "asc" ? -1 : 1;
    if (aValue > bValue) return sortOrder === "asc" ? 1 : -1;
    return 0;
  });

  // Filter tickets
  const filteredTickets = sortedTickets.filter((ticket) => {
    const matchesSearch =
      ticket.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      generateTicketNumber(ticket)
        .toLowerCase()
        .includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "all" || ticket.status === statusFilter;
    const matchesPriority =
      priorityFilter === "all" || ticket.priority.toString() === priorityFilter;

    return matchesSearch && matchesStatus && matchesPriority;
  });

  // Handle sort
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  // Get sort icon
  const getSortIcon = (field: SortField) => {
    if (sortField !== field) return faSort;
    return sortOrder === "asc" ? faSortUp : faSortDown;
  };

  // Permission checks
  const canEditTicket = (ticket: ITicket): boolean => {
    if (!user) return false;
    if (user.role === "admin" || user.role === "engineer") return true;
    return (
      typeof ticket.createdBy === "object" && ticket.createdBy._id === user._id
    );
  };

  const canDeleteTicket = (ticket: ITicket): boolean => {
    if (!user) return false;
    if (user.role === "admin") return true;
    return (
      typeof ticket.createdBy === "object" && ticket.createdBy._id === user._id
    );
  };

  const handleDelete = async (ticketId: string) => {
    if (!window.confirm("Are you sure you want to delete this ticket?")) return;

    try {
      const response = await fetch(`/api/Tickets/${ticketId}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (response.ok) {
        onTicketDelete?.(ticketId);
      } else {
        alert("Failed to delete ticket");
      }
    } catch (error) {
      console.error("Error deleting ticket:", error);
      alert("Error deleting ticket");
    }
  };

  return (
    <div className="bg-white shadow-sm rounded-lg border border-gray-200 overflow-hidden">
      {/* Header with Filters */}
      <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex-1 max-w-lg">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <FontAwesomeIcon icon={faSearch} className="text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search tickets..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
              />
            </div>
          </div>

          <div className="flex gap-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            >
              <option value="all">All Status</option>
              <option value="Not Started">Not Started</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            >
              <option value="all">All Priorities</option>
              <option value="1">Lowest</option>
              <option value="2">Low</option>
              <option value="3">Medium</option>
              <option value="4">High</option>
              <option value="5">Critical</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th
                onClick={() => handleSort("ticketNumber")}
                className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center space-x-1">
                  <span>Ticket Number</span>
                  <FontAwesomeIcon
                    icon={getSortIcon("ticketNumber")}
                    className="text-gray-400"
                  />
                </div>
              </th>
              <th
                onClick={() => handleSort("title")}
                className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center space-x-1">
                  <span>Ticket Details</span>
                  <FontAwesomeIcon
                    icon={getSortIcon("title")}
                    className="text-gray-400"
                  />
                </div>
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                Ticket Of
              </th>
              <th
                onClick={() => handleSort("status")}
                className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center space-x-1">
                  <span>Status</span>
                  <FontAwesomeIcon
                    icon={getSortIcon("status")}
                    className="text-gray-400"
                  />
                </div>
              </th>
              <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredTickets.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center">
                  <div className="text-gray-500">
                    <FontAwesomeIcon
                      icon={faSearch}
                      className="text-4xl mb-2"
                    />
                    <p className="text-sm">
                      No tickets found matching your criteria.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredTickets.map((ticket) => {
                const ticketNumber = generateTicketNumber(ticket);
                const priorityConfig = getPriorityConfig(ticket.priority);
                const statusConfig = getStatusConfig(ticket.status);
                const creatorName =
                  typeof ticket.createdBy === "object"
                    ? ticket.createdBy.name
                    : "Unknown";

                return (
                  <tr
                    key={ticket._id}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    {/* Ticket Number */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="w-1 h-12 bg-blue-500 rounded-full mr-3"></div>
                        <Link
                          href={`/TicketPage/${ticket._id}`}
                          className="text-blue-600 hover:text-blue-800 font-medium text-sm"
                        >
                          #{ticketNumber}
                        </Link>
                      </div>
                    </td>

                    {/* Ticket Details */}
                    <td className="px-6 py-4">
                      <div className="max-w-xs">
                        <Link
                          href={`/TicketPage/${ticket._id}`}
                          className="block hover:text-blue-600 transition-colors"
                        >
                          <div className="text-sm font-medium text-gray-900 mb-1 line-clamp-2">
                            {ticket.title}
                          </div>
                        </Link>
                        <div className="flex items-center space-x-3 text-xs text-gray-500">
                          <div className="flex items-center">
                            <FontAwesomeIcon
                              icon={faCalendar}
                              className="mr-1"
                            />
                            {formatDate(ticket.createdAt)}
                          </div>
                          <div
                            className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${priorityConfig.bgColor} ${priorityConfig.color}`}
                          >
                            <FontAwesomeIcon
                              icon={priorityConfig.icon}
                              className="mr-1"
                            />
                            {priorityConfig.label}
                          </div>
                          <div className="flex items-center">
                            <FontAwesomeIcon icon={faFlag} className="mr-1" />
                            {ticket.category}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Ticket Of (Creator) */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-8 w-8 bg-gray-200 rounded-full flex items-center justify-center mr-3">
                          <FontAwesomeIcon
                            icon={faUser}
                            className="text-gray-500 text-sm"
                          />
                        </div>
                        <div className="text-sm text-gray-700">
                          {creatorName}
                        </div>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${statusConfig.bgColor} ${statusConfig.color}`}
                      >
                        {statusConfig.label}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <div className="flex items-center justify-center space-x-2">
                        <Link
                          href={`/TicketPage/${ticket._id}`}
                          className="text-blue-600 hover:text-blue-800 p-1 rounded"
                          title="View Details"
                        >
                          <FontAwesomeIcon icon={faEye} className="text-sm" />
                        </Link>

                        {canEditTicket(ticket) && (
                          <Link
                            href={`/TicketPage/${ticket._id}`}
                            className="text-green-600 hover:text-green-800 p-1 rounded"
                            title="Edit Ticket"
                          >
                            <FontAwesomeIcon
                              icon={faEdit}
                              className="text-sm"
                            />
                          </Link>
                        )}

                        {canDeleteTicket(ticket) && (
                          <button
                            onClick={() => handleDelete(ticket._id)}
                            className="text-red-600 hover:text-red-800 p-1 rounded"
                            title="Delete Ticket"
                          >
                            <FontAwesomeIcon
                              icon={faTrash}
                              className="text-sm"
                            />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Footer with Results Count */}
      {filteredTickets.length > 0 && (
        <div className="px-6 py-3 bg-gray-50 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-700">
              Showing {filteredTickets.length} of {tickets.length} tickets
            </div>
            <div className="text-sm text-gray-500">
              {searchTerm && `Filtered by: "${searchTerm}"`}
              {statusFilter !== "all" && ` • Status: ${statusFilter}`}
              {priorityFilter !== "all" &&
                ` • Priority: ${
                  getPriorityConfig(Number(priorityFilter)).label
                }`}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TicketTable;

"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Ticket from "../(models)/Ticket";
import { useAuth } from "../contexts/AuthContext";

const TicketForm = ({ ticket }) => {
  const EDITMODE = ticket._id === "new" ? false : true;
  const router = useRouter();
  const { user, canManageTicket } = useAuth();
  const handleChange = (e) => {
    const name = e.target.name;
    let value = e.target.value;

    if (name === "priority") {
      value = parseInt(value);
    } else if (name === "progress") {
      value = parseInt(value);
    }

    setFormData((prevState) => ({
      ...prevState,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

    if (EDITMODE) {
      const res = await fetch(`${baseUrl}/api/Tickets/${ticket._id}`, {
        method: "PUT",
        body: JSON.stringify({ formData }),
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
      });

      if (!res.ok) {
        throw new Error("Failed to update ticket.");
      }
    } else {
      const res = await fetch(`${baseUrl}/api/Tickets`, {
        method: "POST",
        body: JSON.stringify({ formData }),
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
      });

      if (!res.ok) {
        throw new Error("Failed to create ticket.");
      }
    }

    router.refresh();
    router.push("/");
  };

  const startingTicketData = {
    title: "",
    description: "",
    priority: 1,
    progress: 0,
    status: "Not Started",
    category: "Hardware Problem",
  };

  if (EDITMODE) {
    startingTicketData.title = ticket.title || "";
    startingTicketData.description = ticket.description || "";
    startingTicketData.priority = ticket.priority || 1;
    startingTicketData.progress = ticket.progress || 0;
    startingTicketData.status = ticket.status || "Not Started";
    startingTicketData.category = ticket.category || "Hardware Problem";
  }

  const [formData, setFormData] = useState(startingTicketData);
  return (
    <div className="flex justify-center">
      <form
        className="flex flex-col gap-3 w-1/2"
        method="POST"
        onSubmit={handleSubmit}
      >
        <h3>{EDITMODE ? "Edit Ticket" : "Create Ticket"}</h3>
        <label>Title</label>
        <input
          id="title"
          name="title"
          type="text"
          onChange={handleChange}
          required={true}
          value={formData.title}
        />

        <label>Description</label>
        <textarea
          id="description"
          name="description"
          onChange={handleChange}
          required={true}
          value={formData.description}
          rows={5}
        />

        <label>Category</label>
        <select
          name="category"
          value={formData.category}
          onChange={handleChange}
        >
          <option value="Hardware Problem">Hardware Problem</option>
          <option value="Software Issue">Software Issue</option>
          <option value="Network Issue">Network Issue</option>
          <option value="Other">Other</option>
        </select>

        <label>Priority</label>
        <div className="flex flex-wrap gap-4">
          <div className="flex items-center">
            <input
              id="priority-1"
              name="priority"
              type="radio"
              onChange={handleChange}
              value={1}
              checked={formData.priority == 1}
              className="mr-2"
            />
            <label
              htmlFor="priority-1"
              className="text-sm font-medium text-gray-700 cursor-pointer"
            >
              1 - Lowest
            </label>
          </div>

          <div className="flex items-center">
            <input
              id="priority-2"
              name="priority"
              type="radio"
              onChange={handleChange}
              value={2}
              checked={formData.priority == 2}
              className="mr-2"
            />
            <label
              htmlFor="priority-2"
              className="text-sm font-medium text-gray-700 cursor-pointer"
            >
              2 - Low
            </label>
          </div>

          <div className="flex items-center">
            <input
              id="priority-3"
              name="priority"
              type="radio"
              onChange={handleChange}
              value={3}
              checked={formData.priority == 3}
              className="mr-2"
            />
            <label
              htmlFor="priority-3"
              className="text-sm font-medium text-gray-700 cursor-pointer"
            >
              3 - Medium
            </label>
          </div>

          <div className="flex items-center">
            <input
              id="priority-4"
              name="priority"
              type="radio"
              onChange={handleChange}
              value={4}
              checked={formData.priority == 4}
              className="mr-2"
            />
            <label
              htmlFor="priority-4"
              className="text-sm font-medium text-gray-700 cursor-pointer"
            >
              4 - High
            </label>
          </div>

          <div className="flex items-center">
            <input
              id="priority-5"
              name="priority"
              type="radio"
              onChange={handleChange}
              value={5}
              checked={formData.priority == 5}
              className="mr-2"
            />
            <label
              htmlFor="priority-5"
              className="text-sm font-medium text-gray-700 cursor-pointer"
            >
              5 - Highest
            </label>
          </div>
        </div>

        <label>Progress</label>
        <input
          id="progress"
          name="progress"
          type="range"
          onChange={handleChange}
          required={true}
          value={formData.progress}
          min={0}
          max={100}
        />

        <label>Status</label>
        <select name="status" value={formData.status} onChange={handleChange}>
          <option value="Not Started">Not Started</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
        </select>
        <input
          type="submit"
          className="btn"
          value={EDITMODE ? "Edit Ticket" : "Create Ticket"}
        />
      </form>
    </div>
  );
};

export default TicketForm;

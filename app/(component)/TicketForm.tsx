"use client";

import React, { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../contexts/AuthContext";
import { TicketFormProps, TicketFormData, ChangeEvent } from "../types";

const TicketForm: React.FC<TicketFormProps> = ({ ticket }) => {
  const EDITMODE = ticket._id !== "new";
  const router = useRouter();
  const { user } = useAuth();

  const countries: string[] = [
    "UAE",
    "Saudi Arabia",
    "Qatar",
    "Kuwait",
    "Bahrain",
    "Oman",
    "Jordan",
    "Lebanon",
    "Egypt",
    "Other",
  ];

  const locationsByCountry: Record<string, string[]> = {
    UAE: [
      "Abu Dhabi",
      "Dubai",
      "Sharjah",
      "Ajman",
      "Umm Al Quwain",
      "Ras Al Khaimah",
      "Fujairah",
      "Al Ain",
      "Other",
    ],
    "Saudi Arabia": [
      "Riyadh",
      "Jeddah",
      "Mecca",
      "Medina",
      "Dammam",
      "Khobar",
      "Tabuk",
      "Abha",
      "Other",
    ],
    // ... add other countries
  };

  const getInitialFormData = (): TicketFormData => {
    const defaultData: TicketFormData = {
      title: "",
      description: "",
      priority: 1,
      progress: 0,
      status: "Not Started",
      category: "Hardware Problem",
      country: "UAE",
      location: "",
    };

    if (EDITMODE && ticket) {
      return {
        title: ticket.title || "",
        description: ticket.description || "",
        priority: ticket.priority || 1,
        progress: ticket.progress || 0,
        status: ticket.status || "Not Started",
        category: ticket.category || "Hardware Problem",
        country: ticket.country || "UAE",
        location: ticket.location || "",
      };
    }

    return defaultData;
  };

  const [formData, setFormData] = useState<TicketFormData>(getInitialFormData);

  const handleChange = (e: ChangeEvent): void => {
    const { name, value, type } = e.target;

    // Reset location when country changes
    if (name === "country") {
      setFormData((prevState) => ({
        ...prevState,
        [name]: value,
        location: "", // Reset location when country changes
      }));
    } else if (name === "priority") {
      setFormData((prevState) => ({
        ...prevState,
        [name]: parseInt(value),
      }));
    } else if (name === "progress") {
      setFormData((prevState) => ({
        ...prevState,
        [name]: parseInt(value),
      }));
    } else {
      setFormData((prevState) => ({
        ...prevState,
        [name]: value,
      }));
    }
  };

  const handleSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();

    try {
      let response: Response;

      if (EDITMODE) {
        response = await fetch(`/api/Tickets/${ticket._id}`, {
          method: "PUT",
          body: JSON.stringify({ formData }),
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
        });
      } else {
        response = await fetch("/api/Tickets", {
          method: "POST",
          body: JSON.stringify({ formData }),
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
        });
      }

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to save ticket");
      }

      router.push("/");
      router.refresh();
    } catch (error: any) {
      console.error("Error saving ticket:", error);
      alert("Error: " + error.message);
    }
  };

  const availableLocations = locationsByCountry[formData.country] || [];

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
          <option value="Road Construction">Road Construction</option>
          <option value="Equipment Maintenance">Equipment Maintenance</option>
          <option value="Safety Issue">Safety Issue</option>
          <option value="Other">Other</option>
        </select>

        {/* Country and Location dropdowns */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label>Country</label>
            <select
              name="country"
              value={formData.country}
              onChange={handleChange}
              required={true}
            >
              <option value="">Select Country</option>
              {countries.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Location</label>
            <select
              name="location"
              value={formData.location}
              onChange={handleChange}
              required={true}
              disabled={!formData.country}
            >
              <option value="">Select Location</option>
              {availableLocations.map((location) => (
                <option key={location} value={location}>
                  {location}
                </option>
              ))}
            </select>
            {!formData.country && (
              <p className="text-sm text-gray-500 mt-1">
                Please select a country first
              </p>
            )}
          </div>
        </div>

        <label>Priority</label>
        <div className="flex flex-wrap gap-4">
          {[1, 2, 3, 4, 5].map((priorityLevel) => (
            <div key={priorityLevel} className="flex items-center">
              <input
                id={`priority-${priorityLevel}`}
                name="priority"
                type="radio"
                onChange={handleChange}
                value={priorityLevel}
                checked={formData.priority === priorityLevel}
                className="mr-2"
              />
              <label
                htmlFor={`priority-${priorityLevel}`}
                className="text-sm font-medium text-gray-700 cursor-pointer"
              >
                {priorityLevel} -{" "}
                {
                  ["", "Lowest", "Low", "Medium", "High", "Highest"][
                    priorityLevel
                  ]
                }
              </label>
            </div>
          ))}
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
        <span className="text-sm text-gray-500">{formData.progress}%</span>

        <label>Status</label>
        <select name="status" value={formData.status} onChange={handleChange}>
          <option value="Not Started">Not Started</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
        </select>

        <input
          type="submit"
          className="btn"
          value={EDITMODE ? "Update Ticket" : "Create Ticket"}
        />
      </form>
    </div>
  );
};

export default TicketForm;

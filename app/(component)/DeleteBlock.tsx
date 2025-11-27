"use client";

import { faX } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useRouter } from "next/navigation";
import React from "react";

interface DeleteBlockProps {
  id: string;
}

const DeleteBlock: React.FC<DeleteBlockProps> = ({ id }) => {
  const router = useRouter();
  const deleteTicket = async () => {
    if (!id) {
      console.error("No ticket ID provided for deletion");
      return;
    }

    if (!confirm("Are you sure you want to delete this ticket?")) {
      return;
    }

    try {
      const baseUrl =
        process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
      const res = await fetch(`${baseUrl}/api/Tickets/${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        router.refresh();
      } else {
        const errorData = await res.json();
        console.error("Failed to delete ticket:", errorData.message);
        alert("Failed to delete ticket: " + errorData.message);
      }
    } catch (error: any) {
      console.error("Error deleting ticket:", error);
      alert("An error occurred while deleting the ticket");
    }
  };
  return (
    <FontAwesomeIcon
      icon={faX}
      className="text-red-400 hover:cursor-pointer hover:text-red-200"
      onClick={deleteTicket}
    />
  );
};

export default DeleteBlock;

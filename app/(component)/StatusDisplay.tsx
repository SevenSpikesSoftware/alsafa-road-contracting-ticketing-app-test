import React from "react";

// Colours are the ones the ticket table already used.
const STATUS: Record<string, { label: string; className: string; dot: string }> = {
  "Not Started": { label: "Not started", className: "bg-gray-100 text-gray-700", dot: "bg-gray-400" },
  "In Progress": { label: "In progress", className: "bg-blue-50 text-blue-700", dot: "bg-blue-600" },
  Completed: { label: "Completed", className: "bg-green-50 text-green-700", dot: "bg-green-600" },
};

export function statusLabel(status: string) {
  return STATUS[status]?.label ?? status;
}

const StatusDisplay: React.FC<{ status: string }> = ({ status }) => {
  const s = STATUS[status] ?? STATUS["Not Started"];
  return (
    <span className={`pill ${s.className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} aria-hidden />
      {s.label}
    </span>
  );
};

export default StatusDisplay;

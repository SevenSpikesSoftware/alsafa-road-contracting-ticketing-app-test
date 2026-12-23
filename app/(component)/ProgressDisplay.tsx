import React from "react";

const ProgressDisplay: React.FC<{ progress: number }> = ({ progress }) => {
  const value = Math.min(100, Math.max(0, progress || 0));
  return (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100"
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full ${value === 100 ? "bg-green-600" : "bg-blue-600"}`}
        style={{ width: `${value}%` }}
      />
    </div>
  );
};

export default ProgressDisplay;

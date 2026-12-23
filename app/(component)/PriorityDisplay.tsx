import React from "react";
import { PRIORITY_LABELS } from "../libs/format";

// Colours are the ones the ticket table already used, lowest to critical.
export const PRIORITY_TONE: Record<number, { text: string; dot: string; soft: string }> = {
  1: { text: "text-blue-700", dot: "bg-blue-500", soft: "bg-blue-50" },
  2: { text: "text-green-700", dot: "bg-green-500", soft: "bg-green-50" },
  3: { text: "text-yellow-700", dot: "bg-yellow-500", soft: "bg-yellow-50" },
  4: { text: "text-orange-700", dot: "bg-orange-500", soft: "bg-orange-50" },
  5: { text: "text-red-700", dot: "bg-red-600", soft: "bg-red-50" },
};

/** A word, with five small bars that fill up to the level. */
const PriorityDisplay: React.FC<{ priority: number; compact?: boolean }> = ({
  priority,
  compact = false,
}) => {
  const level = Math.min(5, Math.max(1, priority || 3));
  const tone = PRIORITY_TONE[level];
  return (
    <span
      className={`inline-flex items-center gap-2 text-sm ${tone.text}`}
      title={`Priority ${level} of 5`}
    >
      <span className="flex items-end gap-[2px]" aria-hidden>
        {[1, 2, 3, 4, 5].map((n) => (
          <span
            key={n}
            className={`w-[3px] rounded-sm ${n <= level ? tone.dot : "bg-gray-200"}`}
            style={{ height: 4 + n * 2 }}
          />
        ))}
      </span>
      {!compact && <span className="font-medium">{PRIORITY_LABELS[level]}</span>}
      {compact && <span className="sr-only">{PRIORITY_LABELS[level]}</span>}
    </span>
  );
};

export default PriorityDisplay;

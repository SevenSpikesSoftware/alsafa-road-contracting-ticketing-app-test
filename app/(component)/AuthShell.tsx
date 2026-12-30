import React from "react";

/** The road in perspective: two edges and a dashed centre line. */
function Road() {
  const dashes = [];
  // Dashes grow as they come toward the viewer.
  let y = 372;
  let len = 6;
  while (y < 640) {
    dashes.push([y, len]);
    y += len * 2.2;
    len *= 1.28;
  }
  return (
    <svg
      viewBox="0 0 480 640"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-0 h-full w-full"
      aria-hidden
    >
      <path
        d="M234 360 L-60 640 M246 360 L540 640"
        stroke="white"
        strokeOpacity="0.35"
        strokeWidth="2"
        fill="none"
      />
      {dashes.map(([y0, l], i) => {
        const t = (y0 - 360) / 280;
        const w = 1.5 + t * 9;
        return (
          <rect
            key={i}
            x={240 - w / 2}
            y={y0}
            width={w}
            height={l}
            fill="white"
            fillOpacity={0.55}
            rx={w / 4}
          />
        );
      })}
      <line
        x1="0"
        y1="360"
        x2="480"
        y2="360"
        stroke="white"
        strokeOpacity="0.15"
      />
    </svg>
  );
}

export function Mark({ className = "" }: { className?: string }) {
  return (
    <span
      className={`flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
        <path
          d="M8 21 11 3h2l3 18"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M12 6.5v2.5M12 12v3M12 18v2.5"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

/** Sign-in and sign-up frame: a blue road panel on wide screens, the form beside it. */
export default function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-[100svh] bg-white lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden overflow-hidden bg-blue-600 lg:block">
        <Road />
        <div className="relative flex h-full flex-col gap-24 p-12 text-white">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
              <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
                <path
                  d="M8 21 11 3h2l3 18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <path
                  d="M12 6.5v2.5M12 12v3M12 18v2.5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span className="text-sm font-medium text-white/90">
              Seven Spikes Group of Companies
            </span>
          </div>
          <div className="max-w-sm">
            <p className="display text-4xl !text-white xl:text-5xl">
              IT Ticketing
            </p>
            <p className="mt-4 text-base leading-relaxed !text-white/80">
              Report a broken laptop, a dead site connection or a safety
              problem, and follow it until it is fixed.
            </p>
          </div>
        </div>
      </aside>

      <div className="flex items-start justify-center px-5 pb-10 pt-14 sm:items-center sm:px-10 sm:py-10">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </div>
  );
}

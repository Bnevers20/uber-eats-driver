"use client";

import { getStore } from "@/lib/storeConfig";

/**
 * 7-step horizontal progress indicator. Matches the Spark reference:
 * larger circles, gray connecting lines that turn primary as steps
 * complete, current step in primary with a white number, completed
 * steps in primary with a white check, labels under each.
 */
const STEPS = ["Store", "Shop", "Verify", "Receipt", "Drive", "Arrive", "Done"] as const;

interface Props { current: number /* 1..7 */ }

export default function Stepper({ current }: Props) {
  const STORE = getStore();
  return (
    <div className="px-3 pt-4 pb-4 bg-white">
      <ol className="flex items-start justify-between gap-0">
        {STEPS.map((label, i) => {
          const step = i + 1;
          const done = step <  current;
          const here = step === current;
          const future = step > current;
          // Disc colours
          const bg   = (done || here) ? STORE.primary : "#e5e7eb";
          const ink  = (done || here) ? "#ffffff"     : "#9ca3af";
          // Connecting bar fills primary up to the current step
          const barColour = (i < current - 1) ? STORE.primary : "#e5e7eb";
          return (
            <li key={label} className="relative flex-1 flex flex-col items-center">
              {/* Connector to next circle */}
              {i < STEPS.length - 1 && (
                <span
                  aria-hidden
                  className="absolute top-4 left-1/2 right-[-50%] h-0.5"
                  style={{ background: barColour }}
                />
              )}
              <div
                className="relative z-10 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                style={{ background: bg, color: ink }}
              >
                {done ? "✓" : step}
              </div>
              <span
                className="mt-1.5 text-[11px] font-semibold text-center"
                style={{ color: here ? STORE.primary : future ? "#9ca3af" : "#374151" }}
              >
                {label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

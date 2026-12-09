import React from "react";

const CURVE_OFFSETS = [0, 80, 160, 240];

export const AuthBackgroundCurves = () => {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 800 900"
      fill="none"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
      preserveAspectRatio="xMidYMid slice"
    >
      {CURVE_OFFSETS.map((offset) => {
        const x = -120 + offset * 0.75;
        const y = 140 + offset;
        return (
          <rect
            key={offset}
            x={x}
            y={y}
            width="620"
            height="620"
            rx="120"
            transform={`rotate(-18 ${x} ${y})`}
            stroke="white"
            strokeWidth="1.5"
          />
        );
      })}
    </svg>
  );
};

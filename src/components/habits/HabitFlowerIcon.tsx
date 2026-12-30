import React from "react";

const TILE_PETAL_COLORS: Record<string, string> = {
  "--habit-tile-1": "#6ee7b7", // emerald / daisy cream-green
  "--habit-tile-2": "#fb923c", // warm orange
  "--habit-tile-3": "#c4b5fd", // lavender purple
  "--habit-tile-4": "#fbbf24", // golden yellow
  "--habit-tile-5": "#f472b6", // rose pink
  "--habit-tile-6": "#60a5fa", // sky blue
};

export function getFlowerColor(colorToken: string): string {
  return TILE_PETAL_COLORS[colorToken] ?? "#9eaaff";
}

interface HabitFlowerIconProps {
  colorToken: string;
  size?: number;
  bloomed?: boolean;
}

export function HabitFlowerIcon({
  colorToken,
  size = 20,
  bloomed = true,
}: HabitFlowerIconProps) {
  const petal = getFlowerColor(colorToken);

  if (!bloomed) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 21V11"
          stroke="#4ade80"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M12 14C9.5 14 7.5 12 7.5 9.5C10 9.5 12 11.5 12 14Z"
          fill="#4ade80"
        />
        <path
          d="M12 12.5C14.5 12.5 16.5 10.5 16.5 8C14 8 12 10 12 12.5Z"
          fill="#86efac"
        />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 22V12" stroke="#4ade80" strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M12 18C9.8 18 8.2 16.6 8.2 14.8C10.2 14.8 12 16.2 12 18Z"
        fill="#4ade80"
      />
      <circle cx="12" cy="5.5" r="2.6" fill={petal} />
      <circle cx="16.2" cy="8.2" r="2.6" fill={petal} />
      <circle cx="14.7" cy="12.6" r="2.6" fill={petal} />
      <circle cx="9.3" cy="12.6" r="2.6" fill={petal} />
      <circle cx="7.8" cy="8.2" r="2.6" fill={petal} />
      <circle cx="12" cy="9.4" r="2.3" fill="#fde047" />
    </svg>
  );
}

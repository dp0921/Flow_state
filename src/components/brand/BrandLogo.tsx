import { APP_NAME } from "@/config/app";

interface BrandLogoProps {
  size?: "sm" | "md";
  showName?: boolean;
  badge?: string;
}

/**
 * Original geometric mark for flow_state:
 * a glowing crescent wave paired with an orbital ring and four-point star.
 */
export function BrandLogo({
  size = "md",
  showName = true,
  badge,
}: BrandLogoProps) {
  const dim = size === "sm" ? 28 : 34;

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className="relative flex shrink-0 items-center justify-center rounded-xl shadow-sm"
        style={{
          width: dim,
          height: dim,
          background:
            "linear-gradient(135deg, var(--accent-primary) 0%, var(--accent-soft) 100%)",
          boxShadow: "0 4px 14px rgba(67, 98, 195, 0.35)",
        }}
        aria-hidden="true"
      >
        <svg
          width={dim * 0.68}
          height={dim * 0.68}
          viewBox="0 0 24 24"
          fill="none"
        >
          {/* Tilted orbital path */}
          <ellipse
            cx="12"
            cy="12"
            rx="9"
            ry="4.4"
            transform="rotate(-24 12 12)"
            stroke="rgba(255,255,255,0.85)"
            strokeWidth="1.6"
          />
          {/* Inner flow crescent / arc */}
          <path
            d="M7.5 13.8C9 10.6 12.6 9.1 16.2 10.1"
            stroke="#ffffff"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Four-point star spark */}
          <path
            d="M16.5 4.8L17.2 6.6L19 7.3L17.2 8L16.5 9.8L15.8 8L14 7.3L15.8 6.6L16.5 4.8Z"
            fill="#ffffff"
          />
        </svg>
      </div>

      {showName && (
        <div className="flex items-center gap-2">
          <span className="text-[16px] font-semibold tracking-tight whitespace-nowrap text-[var(--text-primary)]">
            {APP_NAME}
          </span>
          {badge && (
            <span className="whitespace-nowrap rounded-md border border-[var(--border-strong)] bg-white/5 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[var(--accent-soft)]">
              {badge}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

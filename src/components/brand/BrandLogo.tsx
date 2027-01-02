import { APP_NAME } from "@/config/app";

interface BrandLogoProps {
  size?: "sm" | "md";
  showName?: boolean;
  badge?: string;
}

/**
 * Geometric mark for flow_state aligned with Stitch Web App Redesign:
 * warm amber orbital crest paired with Instrument Serif wordmark.
 */
export function BrandLogo({
  size = "md",
  showName = true,
  badge,
}: BrandLogoProps) {
  const dim = size === "sm" ? 30 : 34;

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className="relative flex shrink-0 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-400/20 text-[var(--accent-soft)] shadow-xs"
        style={{
          width: dim,
          height: dim,
        }}
        aria-hidden="true"
      >
        <svg
          width={dim * 0.66}
          height={dim * 0.66}
          viewBox="0 0 24 24"
          fill="none"
        >
          <ellipse
            cx="12"
            cy="12"
            rx="9"
            ry="4.4"
            transform="rotate(-24 12 12)"
            stroke="currentColor"
            strokeOpacity="0.85"
            strokeWidth="1.6"
          />
          <path
            d="M7.5 13.8C9 10.6 12.6 9.1 16.2 10.1"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M16.5 4.8L17.2 6.6L19 7.3L17.2 8L16.5 9.8L15.8 8L14 7.3L15.8 6.6L16.5 4.8Z"
            fill="currentColor"
          />
        </svg>
      </div>

      {showName && (
        <div className="flex items-center gap-2">
          <span className="font-heading text-[22px] leading-none tracking-tight whitespace-nowrap text-[var(--text-primary)]">
            {APP_NAME}
          </span>
          {badge && (
            <span className="whitespace-nowrap rounded-full border border-[var(--border-strong)] bg-white/5 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[var(--accent-soft)]">
              {badge}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

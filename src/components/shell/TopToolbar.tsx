"use client";

import {
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Menu,
  Moon,
  Plus,
  Search,
  Sun,
} from "lucide-react";
import {
  LANGUAGES,
  LanguageCode,
  NavRouteId,
  ThemeId,
} from "@/config/app";
import { shiftDateKey, toLocalDateKey } from "@/lib/date";
import { formatLocalizedToolbarDate, getDictionary } from "@/lib/i18n";
import { useActiveYear } from "@/store/ActiveYearContext";

interface TopToolbarProps {
  activeRoute: NavRouteId;
  selectedDate: string;
  onDateChange: (nextDate: string) => void;
  onOpenMobileMenu: () => void;
  onOpenNewTask: () => void;
  onOpenCommandPalette: () => void;
  onOpenSettings: () => void;
  saveState: "saved" | "saving";
  userName: string;
  isCloudConnected?: boolean;
  theme?: ThemeId;
  onToggleLightDark?: () => void;
  language?: LanguageCode;
  onChangeLanguage?: (lang: LanguageCode) => void;
}

export function TopToolbar({
  activeRoute,
  selectedDate,
  onDateChange,
  onOpenMobileMenu,
  onOpenNewTask,
  onOpenCommandPalette,
  onOpenSettings,
  saveState,
  userName,
  isCloudConnected = false,
  theme = "midnight",
  onToggleLightDark,
  language = "en",
  onChangeLanguage,
}: TopToolbarProps) {
  const dict = getDictionary(language);
  const { activeYear, setActiveYear, availableYears } = useActiveYear();
  const pageTitle = dict.nav[activeRoute] ?? "Overview";
  const avatarInitial = (userName.trim()[0] || "F").toUpperCase();
  const nextLangIdx =
    (LANGUAGES.findIndex((l) => l.id === language) + 1) % LANGUAGES.length;
  const activeLangObj =
    LANGUAGES.find((l) => l.id === language) ?? LANGUAGES[0];

  return (
    <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-4 py-3 backdrop-blur-xl md:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white/5 p-2 text-[var(--text-secondary)] hover:bg-white/10 hover:text-[var(--text-primary)] md:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <h1 className="text-[18px] font-semibold tracking-tight text-[var(--text-primary)]">
          {pageTitle}
        </h1>

        <div
          className="ml-1 flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-1.5 py-1 text-[12.5px] text-[var(--text-secondary)]"
          aria-label="Selected date navigation"
        >
          <button
            type="button"
            onClick={() => onDateChange(shiftDateKey(selectedDate, -1))}
            aria-label="Previous day"
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="tabular-nums min-w-[82px] text-center font-medium text-[var(--text-primary)]">
            {formatLocalizedToolbarDate(selectedDate, language)}
          </span>
          <button
            type="button"
            onClick={() => onDateChange(shiftDateKey(selectedDate, 1))}
            aria-label="Next day"
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <select
          value={activeYear}
          onChange={(e) => {
            const nextYear = Number(e.target.value);
            if (!Number.isFinite(nextYear)) return;
            setActiveYear(nextYear);
            onDateChange(`${nextYear}-${selectedDate.slice(5)}`);
          }}
          aria-label="Active year"
          className="tabular-nums rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1.5 text-[12px] font-semibold text-[var(--text-primary)]"
        >
          {availableYears.map((yr) => (
            <option key={yr} value={yr}>
              {yr}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => {
            const now = new Date();
            setActiveYear(now.getFullYear());
            onDateChange(toLocalDateKey(now));
          }}
          title="Jump to today's local date"
          className="hidden sm:inline-flex items-center rounded-xl border border-[var(--border-subtle)] bg-white/5 px-2.5 py-1.5 text-[11.5px] font-medium text-[var(--text-secondary)] hover:bg-white/10 hover:text-[var(--text-primary)]"
        >
          Today
        </button>
      </div>

      {/* Center: Command-K Quick Search Bar (Stitch redesign) */}
      <button
        type="button"
        onClick={onOpenCommandPalette}
        aria-label="Open quick command search"
        className="hidden lg:flex w-64 xl:w-72 items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-[var(--text-muted)] transition-colors hover:border-[var(--accent-soft)]/40 hover:text-[var(--text-secondary)]"
      >
        <span className="inline-flex items-center gap-2 truncate">
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{dict.quickSearchPlaceholder}</span>
        </span>
        <kbd className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent-soft)]">
          ⌘K
        </kbd>
      </button>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          aria-label="Quick search"
          className="inline-flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white/5 p-2 text-[var(--text-secondary)] hover:bg-white/10 lg:hidden"
        >
          <Search className="h-3.5 w-3.5" />
        </button>

        {onChangeLanguage && (
          <button
            type="button"
            lang={language}
            onClick={() => onChangeLanguage(LANGUAGES[nextLangIdx].id)}
            title={`Language: ${activeLangObj.label} — Click to switch (EN / हिं / ES)`}
            aria-label={`Switch language (${activeLangObj.label})`}
            className="language-selector-btn hidden sm:inline-flex items-center rounded-xl border border-[var(--border-subtle)] bg-white/5 px-2.5 py-1.5 text-[11.5px] font-semibold text-[var(--text-secondary)] hover:bg-white/10 hover:text-[var(--text-primary)]"
          >
            {activeLangObj.shortLabel}
          </button>
        )}

        {onToggleLightDark && (
          <button
            type="button"
            onClick={onToggleLightDark}
            title={
              theme === "paper"
                ? "Switch to Midnight Glass theme"
                : "Switch to Daylight Mineral theme"
            }
            aria-label="Toggle Daylight or Midnight theme"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-white/5 px-2.5 py-1.5 text-[11.5px] font-medium text-[var(--text-secondary)] hover:bg-white/10 hover:text-[var(--text-primary)]"
          >
            {theme === "paper" ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-500" />
                <span className="hidden sm:inline">Daylight</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-blue-400" />
                <span className="hidden sm:inline">Night</span>
              </>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={onOpenNewTask}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--accent-primary)] px-3.5 py-1.5 text-[13px] font-semibold text-[var(--accent-on-primary)] shadow-xs transition-all hover:bg-[var(--accent-primary-hover)]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{dict.newTask}</span>
        </button>

        <div
          role="status"
          aria-live="polite"
          className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium ${
            saveState === "saving"
              ? "border-[var(--accent-soft)]/40 bg-[var(--accent-primary)]/15 text-[var(--accent-soft)]"
              : "border-[var(--status-success)]/40 bg-[var(--status-success)]/12 text-[var(--status-success)]"
          }`}
        >
          {saveState === "saving" ? (
            <>
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>{dict.saving}</span>
            </>
          ) : (
            <>
              <Check className="h-3 w-3" />
              <span>{dict.saved}</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-white/10 text-[12px] font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-soft)] hover:bg-white/15"
          title={`${userName} — Open Settings`}
          aria-label={`Open settings for ${userName}`}
        >
          {avatarInitial}
          {isCloudConnected && (
            <span
              className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--bg-app)] bg-[var(--status-success)]"
              aria-hidden="true"
            />
          )}
        </button>
      </div>
    </header>
  );
}

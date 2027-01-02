"use client";

import { useEffect } from "react";
import { motion } from "motion/react";
import {
  BookOpen,
  Bot,
  CalendarDays,
  Cloud,
  Compass,
  FolderKanban,
  HeartPulse,
  Hourglass,
  NotebookPen,
  Settings,
  ShoppingBasket,
  Sparkles,
  Target,
  Wallet,
  WifiOff,
  X,
} from "lucide-react";
import { LanguageCode, NAV_ITEMS, NavRouteId } from "@/config/app";
import { getDictionary } from "@/lib/i18n";
import { SPATIAL_SPRING } from "@/lib/spatial/springs";
import { BrandLogo } from "@/components/brand/BrandLogo";

const ICON_MAP: Record<NavRouteId, React.ComponentType<{ className?: string }>> = {
  overview: Hourglass,
  calendar: CalendarDays,
  habits: Sparkles,
  goals: Target,
  assistant: Bot,
  groceries: ShoppingBasket,
  journal: NotebookPen,
  wellness: HeartPulse,
  finance: Wallet,
  bookshelf: BookOpen,
  projects: FolderKanban,
  "year-review": Compass,
  settings: Settings,
};

const SECTIONS: ("WORKSPACE" | "LIFE" | "PERSONAL")[] = [
  "WORKSPACE",
  "LIFE",
  "PERSONAL",
];

interface SidebarProps {
  activeRoute: NavRouteId;
  onSelectRoute: (route: NavRouteId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  cloudUserEmail?: string | null;
  onOpenCloudSync?: () => void;
  language?: LanguageCode;
}

export function Sidebar({
  activeRoute,
  onSelectRoute,
  mobileOpen,
  onCloseMobile,
  cloudUserEmail = null,
  onOpenCloudSync,
  language = "en",
}: SidebarProps) {
  const dict = getDictionary(language);
  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseMobile();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const handleSelect = (id: NavRouteId) => {
    onSelectRoute(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-[var(--bg-sidebar)] px-3.5 py-4 text-[var(--text-secondary)] backdrop-blur-xl">
      <div>
        <div className="mb-5 flex items-center justify-between px-2">
          <BrandLogo size="sm" />
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)] md:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Main workspace navigation" className="space-y-4">
          {SECTIONS.map((section) => {
            const items = NAV_ITEMS.filter((item) => item.section === section);
            return (
              <div key={section}>
                <p className="mb-1.5 px-2.5 text-[10px] font-semibold tracking-[0.12em] text-[var(--text-muted)]">
                  {section}
                </p>
                <ul className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = ICON_MAP[item.id];
                    const isActive = activeRoute === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => handleSelect(item.id)}
                          aria-current={isActive ? "page" : undefined}
                          className={`group relative flex w-full items-center gap-2.5 rounded-full px-3 py-2 text-left text-[13px] font-medium transition-all duration-200 hover:translate-x-0.5 ${
                            isActive
                              ? "text-[var(--text-primary)]"
                              : "text-[var(--text-secondary)] hover:bg-white/5 hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="sidebar-active-capsule"
                              transition={SPATIAL_SPRING}
                              aria-hidden="true"
                              className="absolute inset-0 rounded-full border border-amber-500/45 bg-amber-400/15 shadow-xs"
                            />
                          )}
                          <Icon
                            className={`relative z-10 h-4 w-4 shrink-0 transition-colors ${
                              isActive
                                ? "text-[var(--accent-soft)]"
                                : "text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]"
                            }`}
                          />
                          <span className="relative z-10">{dict.nav[item.id] ?? item.label}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>
      </div>

      <div className="mt-4 border-t border-[var(--border-subtle)] pt-3 px-1">
        <button
          type="button"
          onClick={() => {
            onOpenCloudSync?.();
            onCloseMobile();
          }}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-left text-[11.5px] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          title={
            cloudUserEmail
              ? `Cloud synced as ${cloudUserEmail}`
              : "Offline planner — Click to sign in for cloud sync"
          }
        >
          <span className="flex min-w-0 items-center gap-2">
            <span
              className="h-2 w-2 shrink-0 rounded-full bg-[var(--status-success)] animate-pulse"
              aria-hidden="true"
            />
            {cloudUserEmail ? (
              <Cloud className="h-3.5 w-3.5 shrink-0 text-[var(--accent-soft)]" aria-hidden="true" />
            ) : (
              <WifiOff className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
            )}
            <span className="truncate">
              {cloudUserEmail ? dict.cloudSynced : dict.offlinePlanner}
            </span>
          </span>
          <span className="font-mono text-[10px] text-[var(--text-muted)]">v2.4</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed ~210px sidebar */}
      <aside className="hidden w-[210px] shrink-0 border-r border-[var(--border-subtle)] md:block">
        {navContent}
      </aside>

      {/* Mobile slide-over drawer (<768px) */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation drawer"
        >
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full w-[240px] max-w-[80vw] border-r border-[var(--border-strong)] shadow-2xl">
            {navContent}
          </div>
        </div>
      )}
    </>
  );
}

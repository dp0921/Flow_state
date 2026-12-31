"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { APP_NAME, getAppBadge } from "@/config/app";
import { useActiveYear } from "@/store/ActiveYearContext";
import { BrandLogo } from "@/components/brand/BrandLogo";

export function LandingNav() {
  const { activeYear } = useActiveYear();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[#081627]/75 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 md:px-8">
        <Link href="/" className="rounded-xl focus-visible:outline-2">
          <BrandLogo size="md" badge={getAppBadge(activeYear)} />
        </Link>

        <nav className="flex items-center gap-3 md:gap-6" aria-label="Landing navigation">
          <a
            href="#features"
            className="hidden text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:inline-block"
          >
            Features
          </a>
          <Link
            href="/app?demo=1"
            className="hidden text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:inline-block"
          >
            Live demo
          </Link>
          <Link
            href="/app"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--accent-primary)] px-3 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[var(--accent-primary-hover)] sm:px-3.5"
          >
            <span>Open {APP_NAME}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </nav>
      </div>
    </header>
  );
}

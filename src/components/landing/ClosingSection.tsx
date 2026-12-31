"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { APP_NAME, getAppBadge } from "@/config/app";
import { useActiveYear } from "@/store/ActiveYearContext";

export function ClosingSection() {
  const { activeYear } = useActiveYear();

  return (
    <section className="relative z-10 mx-auto max-w-5xl px-4 py-16 text-center md:px-8 md:py-24">
      <div className="rounded-3xl border border-[var(--accent-soft)]/25 bg-[var(--bg-card)]/90 px-6 py-12 shadow-[0_24px_80px_-20px_rgba(67,98,195,0.45)] md:px-12 md:py-16">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-[var(--accent-soft)]">
          {APP_NAME.toUpperCase()} {getAppBadge(activeYear)}
        </p>
        <h2 className="font-heading mt-3 text-4xl text-[var(--text-primary)] sm:text-5xl">
          Your life, in balance.
        </h2>
        <p className="mx-auto mt-4 max-w-md text-sm text-[var(--text-secondary)] sm:text-base">
          Plan smarter. Build better habits. Make space for what matters.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/app"
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-soft)] px-6 py-3 text-sm font-semibold text-[#0b1224] transition-opacity hover:opacity-90"
          >
            <span>Get {APP_NAME}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <p className="mt-4 text-xs text-[var(--text-muted)]">
          Works offline in your browser · Your data stays in IndexedDB
        </p>
      </div>
    </section>
  );
}

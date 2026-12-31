"use client";

import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import { APP_NAME } from "@/config/app";
import { useActiveYear } from "@/store/ActiveYearContext";
import { DeviceShowcase } from "@/components/landing/DeviceShowcase";

export function HeroSection() {
  const { activeYear } = useActiveYear();

  return (
    <section className="relative z-10 mx-auto max-w-[1360px] px-4 pt-12 pb-16 md:px-8 md:pt-16 md:pb-24">
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="text-[11px] font-semibold tracking-[0.18em] text-[var(--accent-soft)]">
            YOUR DIGITAL LIFE PLANNER
          </p>

          <h1 className="font-heading mt-3 text-5xl leading-[1.03] text-[var(--text-primary)] sm:text-6xl lg:text-[66px]">
            Make {activeYear}
            <span className="block text-[var(--accent-soft)]">your year.</span>
          </h1>

          <p className="mt-5 max-w-md text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            A beautiful way to plan your days, track habits and achieve goals.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/app"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-3 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(67,98,195,0.45)] transition-colors hover:bg-[var(--accent-primary-hover)]"
            >
              <span>Open {APP_NAME}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/app?demo=1"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-white/5 px-4 py-3 text-sm font-medium text-[var(--text-primary)] hover:bg-white/10"
            >
              <Play className="h-3.5 w-3.5 text-[var(--accent-soft)]" />
              <span>Play demo</span>
            </Link>
          </div>

          <p className="mt-4 text-xs text-[var(--text-muted)]">
            Interactive preview on the right — tap any habit tile to bloom the garden.
          </p>
        </div>

        <div className="lg:col-span-7">
          <DeviceShowcase />
        </div>
      </div>
    </section>
  );
}

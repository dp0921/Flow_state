"use client";

import React, { useRef, useState } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  AnimatePresence,
} from "motion/react";
import { SPATIAL_SPRING, TACTILE_SPRING } from "@/lib/spatial/springs";

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  /** Max tilt in degrees on pointer hover (spec: max ±4°). */
  maxTilt?: number;
  /** Disable 3D tilt (e.g. for dense tables/forms). */
  disableTilt?: boolean;
  /** Optional subtle Z-lift on hover. */
  lift?: boolean;
  /** Custom spotlight RGB string (e.g. "217, 142, 74"). */
  glowRgb?: string;
  as?: "div" | "section" | "article";
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLElement>) => void;
  role?: string;
  tabIndex?: number;
  "aria-label"?: string;
}

/**
 * Obsidian Glass surface with cursor-tracked ±4° 3D tilt, radial specular
 * sheen following pointer, 1px top-lit specular border, and Z-lift hover.
 * Automatically degrades to flat opacity/shadow on prefers-reduced-motion.
 */
export function GlassCard({
  children,
  className = "",
  style,
  maxTilt = 4,
  disableTilt = false,
  lift = true,
  glowRgb = "255, 255, 255",
  as = "section",
  onClick,
  onKeyDown,
  role,
  tabIndex,
  "aria-label": ariaLabel,
}: GlassCardProps) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);

  const rotateXRaw = useMotionValue(0);
  const rotateYRaw = useMotionValue(0);
  const pointerX = useMotionValue(50);
  const pointerY = useMotionValue(20);

  const rotateX = useSpring(rotateXRaw, SPATIAL_SPRING);
  const rotateY = useSpring(rotateYRaw, SPATIAL_SPRING);

  const sheenBg = useMotionTemplate`radial-gradient(420px circle at ${pointerX}% ${pointerY}%, rgba(${glowRgb}, 0.11), transparent 55%)`;

  const canTilt = !disableTilt && !prefersReduced;

  const handleMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!canTilt || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    pointerX.set(nx * 100);
    pointerY.set(ny * 100);
    rotateYRaw.set((nx - 0.5) * maxTilt * 2);
    rotateXRaw.set(-(ny - 0.5) * maxTilt * 2);
  };

  const handleLeave = () => {
    setHovered(false);
    rotateXRaw.set(0);
    rotateYRaw.set(0);
    pointerX.set(50);
    pointerY.set(10);
  };

  const MotionTag =
    as === "section"
      ? motion.section
      : as === "article"
      ? motion.article
      : motion.div;

  return (
    <MotionTag
      ref={ref as React.Ref<HTMLDivElement>}
      role={role}
      tabIndex={tabIndex}
      aria-label={ariaLabel}
      onClick={onClick}
      onKeyDown={onKeyDown}
      onPointerEnter={() => setHovered(true)}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={{
        ...style,
        transformPerspective: canTilt ? 950 : undefined,
        rotateX: canTilt ? rotateX : 0,
        rotateY: canTilt ? rotateY : 0,
        transformStyle: canTilt ? "preserve-3d" : undefined,
      }}
      whileHover={lift && !prefersReduced ? { y: -3 } : undefined}
      transition={SPATIAL_SPRING}
      className={`obsidian-glass relative overflow-hidden rounded-2xl ${className}`}
    >
      {canTilt && (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] rounded-[inherit] transition-opacity duration-300"
          style={{
            background: sheenBg,
            opacity: hovered ? 1 : 0,
          }}
        />
      )}
      <div className="relative z-[2] h-full">{children}</div>
    </MotionTag>
  );
}

interface OdometerNumberProps {
  value: string;
  className?: string;
}

/**
 * Mechanical odometer / slot-machine vertical digit roll for numeric readouts.
 * Animates each changing digit independently using GPU-composited spring physics.
 */
export function OdometerNumber({ value, className = "" }: OdometerNumberProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <span className={`tabular-nums ${className}`}>{value}</span>;
  }

  return (
    <span
      className={`inline-flex items-baseline tabular-nums leading-none ${className}`}
      aria-label={value}
    >
      {value.split("").map((ch, idx) => {
        const isDigit = /\d/.test(ch);
        if (!isDigit) {
          return (
            <span key={`sep-${idx}`} aria-hidden="true" className="inline-block">
              {ch === " " ? "\u00A0" : ch}
            </span>
          );
        }
        return (
          <span
            key={`slot-${idx}`}
            aria-hidden="true"
            className="relative inline-block h-[1.06em] w-[0.5em] overflow-hidden align-baseline"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={`${idx}-${ch}`}
                initial={{ y: "0.75em", opacity: 0, filter: "blur(2px)" }}
                animate={{ y: "0em", opacity: 1, filter: "blur(0px)" }}
                exit={{ y: "-0.75em", opacity: 0, filter: "blur(2px)" }}
                transition={{ type: "spring", stiffness: 420, damping: 32, mass: 0.7 }}
                className="absolute inset-0 flex items-center justify-center"
              >
                {ch}
              </motion.span>
            </AnimatePresence>
          </span>
        );
      })}
    </span>
  );
}

interface SpringButtonProps
  extends Omit<
    React.ComponentPropsWithoutRef<typeof motion.button>,
    "whileTap" | "transition"
  > {
  glowOnTap?: boolean;
}

/**
 * Tactile spring button compressing to scale(0.96) on press and rebounding.
 */
export function SpringButton({
  className = "",
  glowOnTap = false,
  children,
  ...props
}: SpringButtonProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.button
      whileTap={prefersReduced ? undefined : { scale: 0.96 }}
      whileHover={
        prefersReduced
          ? undefined
          : glowOnTap
          ? { scale: 1.02 }
          : undefined
      }
      transition={TACTILE_SPRING}
      className={className}
      {...props}
    >
      {children}
    </motion.button>
  );
}

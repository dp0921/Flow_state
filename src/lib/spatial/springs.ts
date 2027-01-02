import type { Transition } from "motion/react";

/**
 * Apple-calibrated damped harmonic spring physics for flow_state.
 * Zero linear easing across spatial transitions, presses, and detents.
 */
export const SPATIAL_SPRING: Transition = {
  type: "spring",
  stiffness: 320,
  damping: 28,
  mass: 0.9,
};

export const TACTILE_SPRING: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 26,
  mass: 0.75,
};

export const DETENT_SPRING: Transition = {
  type: "spring",
  stiffness: 520,
  damping: 32,
  mass: 0.65,
};

export const GENTLE_SPRING: Transition = {
  type: "spring",
  stiffness: 220,
  damping: 26,
  mass: 1.0,
};

export const ORBIT_SPRING: Transition = {
  type: "spring",
  stiffness: 260,
  damping: 22,
  mass: 0.85,
};

export const NUMERIC_SPRING = {
  stiffness: 320,
  damping: 28,
  mass: 0.9,
};

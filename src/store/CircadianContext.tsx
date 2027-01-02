"use client";

import { createContext, useContext, useEffect, useState } from "react";

export type CircadianPhase = "sunrise" | "day" | "sunset" | "night";

interface CircadianContextValue {
  phase: CircadianPhase;
  setPhaseOverride: (phase: CircadianPhase | null) => void;
  focusDimActive: boolean;
  setFocusDimActive: (active: boolean) => void;
  sleepHoursHint: number;
  setSleepHoursHint: (hours: number) => void;
}

const CircadianContext = createContext<CircadianContextValue>({
  phase: "night",
  setPhaseOverride: () => {},
  focusDimActive: false,
  setFocusDimActive: () => {},
  sleepHoursHint: 7.5,
  setSleepHoursHint: () => {},
});

function phaseForHour(hour: number): CircadianPhase {
  if (hour >= 5 && hour < 8) return "sunrise";
  if (hour >= 8 && hour < 17) return "day";
  if (hour >= 17 && hour < 20) return "sunset";
  return "night";
}

export function CircadianProvider({ children }: { children: React.ReactNode }) {
  const [autoPhase, setAutoPhase] = useState<CircadianPhase>("night");
  const [phaseOverride, setPhaseOverride] = useState<CircadianPhase | null>(null);
  const [focusDimActive, setFocusDimActive] = useState(false);
  const [sleepHoursHint, setSleepHoursHint] = useState(7.5);

  useEffect(() => {
    const sync = () => setAutoPhase(phaseForHour(new Date().getHours()));
    sync();
    const id = window.setInterval(sync, 60_000);
    return () => window.clearInterval(id);
  }, []);

  const phase = phaseOverride ?? autoPhase;

  useEffect(() => {
    document.documentElement.setAttribute("data-circadian", phase);
  }, [phase]);

  return (
    <CircadianContext.Provider
      value={{
        phase,
        setPhaseOverride,
        focusDimActive,
        setFocusDimActive,
        sleepHoursHint,
        setSleepHoursHint,
      }}
    >
      {children}
    </CircadianContext.Provider>
  );
}

export function useCircadian() {
  return useContext(CircadianContext);
}

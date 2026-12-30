"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { PlannerStoreState } from "@/store/createPlannerSlice";
import { useDemoStore } from "@/store/useDemoStore";
import { usePlannerStore } from "@/store/usePlannerStore";

interface PlannerContextValue {
  isDemoMode: boolean;
  enterDemoMode: () => void;
  exitDemoMode: () => void;
}

const PlannerContext = createContext<PlannerContextValue>({
  isDemoMode: false,
  enterDemoMode: () => {},
  exitDemoMode: () => {},
});

export function PlannerProvider({
  children,
  forceDemo = false,
}: {
  children: React.ReactNode;
  forceDemo?: boolean;
}) {
  const [isDemoMode, setIsDemoMode] = useState(forceDemo);
  const hydrate = usePlannerStore((s) => s.hydrate);
  const resetDemo = useDemoStore((s) => s.resetDemo);

  useEffect(() => {
    if (forceDemo) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("demo") === "1") {
      resetDemo();
      setIsDemoMode(true);
    }
    void hydrate();
  }, [forceDemo, hydrate, resetDemo]);

  const enterDemoMode = () => {
    resetDemo();
    setIsDemoMode(true);
  };

  const exitDemoMode = () => {
    setIsDemoMode(false);
  };

  return (
    <PlannerContext.Provider
      value={{ isDemoMode: forceDemo || isDemoMode, enterDemoMode, exitDemoMode }}
    >
      {children}
    </PlannerContext.Provider>
  );
}

export function usePlannerMode() {
  return useContext(PlannerContext);
}

export function useActivePlanner(): PlannerStoreState {
  const { isDemoMode } = usePlannerMode();
  const realState = usePlannerStore();
  const demoState = useDemoStore();
  return isDemoMode ? demoState : realState;
}

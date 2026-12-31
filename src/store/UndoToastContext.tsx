"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import { extractPayload } from "@/store/createPlannerSlice";
import { useActivePlanner } from "@/store/PlannerContext";
import { PlannerDataPayload } from "@/types/planner";

interface UndoEntry {
  id: number;
  message: string;
  previousPayload: PlannerDataPayload;
}

interface UndoToastContextValue {
  activeUndo: UndoEntry | null;
  runWithUndo: (message: string, action: () => void) => void;
  triggerUndo: () => void;
  dismissUndo: () => void;
}

const UndoToastContext = createContext<UndoToastContextValue | null>(null);

export function UndoToastProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const planner = useActivePlanner();
  const [activeUndo, setActiveUndo] = useState<UndoEntry | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismissUndo = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setActiveUndo(null);
  }, []);

  const runWithUndo = useCallback(
    (message: string, action: () => void) => {
      const snapshot = extractPayload(planner);
      action();

      if (timerRef.current) clearTimeout(timerRef.current);
      const entry: UndoEntry = {
        id: Date.now(),
        message,
        previousPayload: snapshot,
      };
      setActiveUndo(entry);
      timerRef.current = setTimeout(() => {
        setActiveUndo((curr) => (curr?.id === entry.id ? null : curr));
      }, 6000);
    },
    [planner]
  );

  const triggerUndo = useCallback(() => {
    if (!activeUndo) return;
    planner.replaceAllData(activeUndo.previousPayload);
    dismissUndo();
  }, [activeUndo, dismissUndo, planner]);

  return (
    <UndoToastContext.Provider
      value={{ activeUndo, runWithUndo, triggerUndo, dismissUndo }}
    >
      {children}
    </UndoToastContext.Provider>
  );
}

const FALLBACK_UNDO: UndoToastContextValue = {
  activeUndo: null,
  runWithUndo: (_msg, action) => action(),
  triggerUndo: () => {},
  dismissUndo: () => {},
};

export function useUndoToast() {
  const ctx = useContext(UndoToastContext);
  return ctx ?? FALLBACK_UNDO;
}

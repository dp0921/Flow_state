"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { CURRENT_YEAR } from "@/config/app";

interface ActiveYearContextValue {
  activeYear: number;
  setActiveYear: (year: number) => void;
  availableYears: number[];
}

const ActiveYearContext = createContext<ActiveYearContextValue>({
  activeYear: CURRENT_YEAR,
  setActiveYear: () => {},
  availableYears: [CURRENT_YEAR - 1, CURRENT_YEAR, CURRENT_YEAR + 1],
});

export function ActiveYearProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [baseYear, setBaseYear] = useState<number>(CURRENT_YEAR);
  const [activeYear, setActiveYear] = useState<number>(CURRENT_YEAR);

  useEffect(() => {
    const current = new Date().getFullYear();
    setBaseYear(current);
    setActiveYear((prev) => (prev === CURRENT_YEAR ? current : prev));
  }, []);

  const availableYears = useMemo(
    () =>
      Array.from(
        new Set([baseYear - 1, baseYear, baseYear + 1, activeYear])
      ).sort((a, b) => a - b),
    [baseYear, activeYear]
  );

  return (
    <ActiveYearContext.Provider
      value={{ activeYear, setActiveYear, availableYears }}
    >
      {children}
    </ActiveYearContext.Provider>
  );
}

export function useActiveYear() {
  return useContext(ActiveYearContext);
}

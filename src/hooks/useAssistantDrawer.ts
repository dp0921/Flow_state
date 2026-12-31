"use client";

import { useEffect } from "react";

/**
 * Global keyboard shortcut hook for toggling the AI Assistant drawer (`⌘J` / `Ctrl+J`).
 */
export function useAssistantDrawerShortcut(toggle: () => void): void {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggle]);
}

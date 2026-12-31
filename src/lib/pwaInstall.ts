"use client";

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

export function setDeferredInstallPrompt(evt: BeforeInstallPromptEvent | null) {
  deferredInstallPrompt = evt;
  listeners.forEach((cb) => cb());
}

export function usePwaInstall() {
  const [canInstall, setCanInstall] = useState(
    Boolean(deferredInstallPrompt)
  );

  useEffect(() => {
    const sync = () => setCanInstall(Boolean(deferredInstallPrompt));
    listeners.add(sync);
    sync();
    return () => {
      listeners.delete(sync);
    };
  }, []);

  const promptInstall = async (): Promise<boolean> => {
    if (!deferredInstallPrompt) return false;
    await deferredInstallPrompt.prompt();
    const res = await deferredInstallPrompt.userChoice;
    if (res.outcome === "accepted") {
      setDeferredInstallPrompt(null);
      return true;
    }
    return false;
  };

  return { canInstall, promptInstall };
}

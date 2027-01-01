"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { mergePlannerPayloads } from "@/lib/sync/conflictMerge";
import {
  decryptSnapshot,
  EncryptedSnapshotEnvelope,
  generateRecoveryKey,
  getStoredE2eePassphrase,
  setStoredE2eePassphrase,
} from "@/lib/sync/e2eeCrypto";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";
import {
  CalendarFeedRecord,
  fetchCalendarFeedSettings,
  generateCalendarFeedToken,
  upsertCalendarFeed,
} from "@/lib/supabase/calendarFeed";
import {
  CloudBackupRecord,
  DEFAULT_SUMMARY_PREFERENCES,
  fetchCloudBackup,
  fetchSummaryPreferences,
  payloadsDiffer,
  pushCloudBackup,
  saveSummaryPreferences,
  SummaryPreferences,
} from "@/lib/supabase/sync";
import { extractPayload } from "@/store/createPlannerSlice";
import { usePlannerMode } from "@/store/PlannerContext";
import { usePlannerStore } from "@/store/usePlannerStore";

export type CloudSyncStatus = "offline" | "idle" | "syncing" | "synced" | "error";

export interface CloudUserInfo {
  id: string;
  email: string;
}

interface CloudSyncContextValue {
  isConfigured: boolean;
  user: CloudUserInfo | null;
  loadingAuth: boolean;
  syncStatus: CloudSyncStatus;
  syncError: string | null;
  lastSyncedAt: string | null;
  pendingConflict: CloudBackupRecord | null;
  e2eeEnabled: boolean;
  e2eeLockedEnvelope: EncryptedSnapshotEnvelope | null;
  enableE2eePassphrase: (passphrase: string) => Promise<{ recoveryKey: string }>;
  unlockCloudWithPassphrase: (
    passphrase: string
  ) => Promise<{ ok: boolean; error?: string }>;
  disableE2eePassphrase: () => void;
  mergeCloudAndLocal: () => Promise<boolean>;
  calendarFeed: CalendarFeedRecord | null;
  calendarModalOpen: boolean;
  setCalendarModalOpen: (open: boolean) => void;
  toggleAppleCalendarFeed: (
    enabled: boolean
  ) => Promise<{ ok: boolean; error?: string }>;
  regenerateAppleCalendarToken: () => Promise<{ ok: boolean; error?: string }>;
  syncAppleCalendarFeedNow: () => Promise<{ ok: boolean; error?: string }>;
  summaryPrefs: SummaryPreferences;
  cloudModalOpen: boolean;
  setCloudModalOpen: (open: boolean) => void;
  summaryModalOpen: boolean;
  setSummaryModalOpen: (open: boolean) => void;
  sampleOnboardingOpen: boolean;
  pendingConfirmationEmail: string | null;
  dismissSampleOnboarding: () => void;
  signInWithPassword: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  signUpWithPassword: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; needsConfirmation?: boolean; error?: string }>;
  sendMagicLink: (email: string) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  pushLocalToCloud: () => Promise<boolean>;
  pullCloudToLocal: () => Promise<boolean>;
  updateSummaryPrefs: (
    patch: Partial<SummaryPreferences>
  ) => Promise<{ ok: boolean; error?: string }>;
}

const LOCAL_SUMMARY_KEY = "flow_state_summary_prefs_v1";
const PENDING_ONBOARDING_EMAIL_KEY = "flow_state_pending_onboarding_email_v1";

const CloudSyncContext = createContext<CloudSyncContextValue | null>(null);

function loadLocalSummaryPrefs(): SummaryPreferences {
  if (typeof window === "undefined") return DEFAULT_SUMMARY_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(LOCAL_SUMMARY_KEY);
    if (!raw) return DEFAULT_SUMMARY_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<SummaryPreferences>;
    return { ...DEFAULT_SUMMARY_PREFERENCES, ...parsed };
  } catch {
    return DEFAULT_SUMMARY_PREFERENCES;
  }
}

function saveLocalSummaryPrefs(prefs: SummaryPreferences) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_SUMMARY_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function CloudSyncProvider({ children }: { children: React.ReactNode }) {
  const { isDemoMode } = usePlannerMode();
  const isConfigured = isSupabaseConfigured();

  const [user, setUser] = useState<CloudUserInfo | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(isConfigured);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>("offline");
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [pendingConflict, setPendingConflict] =
    useState<CloudBackupRecord | null>(null);
  const [e2eeEnabled, setE2eeEnabled] = useState(false);
  const [e2eeLockedEnvelope, setE2eeLockedEnvelope] =
    useState<EncryptedSnapshotEnvelope | null>(null);
  const [summaryPrefs, setSummaryPrefs] = useState<SummaryPreferences>(
    DEFAULT_SUMMARY_PREFERENCES
  );
  const [cloudModalOpen, setCloudModalOpen] = useState(false);
  const [calendarModalOpen, setCalendarModalOpen] = useState(false);
  const [calendarFeed, setCalendarFeed] = useState<CalendarFeedRecord | null>(null);
  const [summaryModalOpen, setSummaryModalOpen] = useState(false);
  const [sampleOnboardingOpen, setSampleOnboardingOpen] = useState(false);
  const [pendingConfirmationEmail, setPendingConfirmationEmail] = useState<
    string | null
  >(null);

  const cloudSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const applyingRemoteRef = useRef(false);

  const clearPendingOnboardingMarker = useCallback(() => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(PENDING_ONBOARDING_EMAIL_KEY);
      } catch {
        // Ignore storage errors
      }
    }
    setPendingConfirmationEmail(null);
  }, []);

  const dismissSampleOnboarding = useCallback(() => {
    setSampleOnboardingOpen(false);
    clearPendingOnboardingMarker();
  }, [clearPendingOnboardingMarker]);

  const checkPendingOnboardingForEmail = useCallback((userEmail: string) => {
    if (typeof window === "undefined") return;
    try {
      const pending = window.localStorage.getItem(PENDING_ONBOARDING_EMAIL_KEY);
      if (pending && pending === userEmail.trim().toLowerCase()) {
        setPendingConfirmationEmail(null);
        setSampleOnboardingOpen(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Initialize local summary preferences & stored E2EE state on client mount
  useEffect(() => {
    setSummaryPrefs(loadLocalSummaryPrefs());
    setE2eeEnabled(Boolean(getStoredE2eePassphrase()));
  }, []);

  const hydrateCloudForUser = useCallback(
    async (userId: string) => {
      const supabase = createClient();
      if (!supabase) return;

      setSyncStatus("syncing");
      setSyncError(null);

      const [backupRes, prefsRes, feedRes] = await Promise.all([
        fetchCloudBackup(supabase, userId),
        fetchSummaryPreferences(supabase, userId),
        fetchCalendarFeedSettings(supabase, userId),
      ]);

      if (feedRes.data) {
        setCalendarFeed(feedRes.data);
      }

      if (prefsRes.data) {
        setSummaryPrefs(prefsRes.data);
        saveLocalSummaryPrefs(prefsRes.data);
      }

      if (backupRes.encryptedLocked) {
        setE2eeLockedEnvelope(backupRes.encryptedLocked);
        setSyncStatus("idle");
        setSyncError(backupRes.error);
        return;
      }

      setE2eeLockedEnvelope(null);

      if (backupRes.error) {
        setSyncStatus("error");
        setSyncError(backupRes.error);
        return;
      }

      const localPayload = extractPayload(usePlannerStore.getState());

      if (!backupRes.data) {
        // First time syncing this account: upload initial local data safely
        if (!isDemoMode) {
          const pushRes = await pushCloudBackup(supabase, userId, localPayload);
          if (pushRes.error) {
            setSyncStatus("error");
            setSyncError(pushRes.error);
            return;
          }
          setLastSyncedAt(pushRes.updatedAt);
          setSyncStatus("synced");
        } else {
          setSyncStatus("idle");
        }
        setPendingConflict(null);
        return;
      }

      if (payloadsDiffer(localPayload, backupRes.data.payload)) {
        // Hold before overwriting so user picks Cloud vs Local explicitly
        setPendingConflict(backupRes.data);
        setSyncStatus("idle");
      } else {
        setPendingConflict(null);
        setLastSyncedAt(backupRes.data.updatedAt);
        setSyncStatus("synced");
      }
    },
    [isDemoMode]
  );

  // Listen to Supabase Auth state
  useEffect(() => {
    if (!isConfigured) {
      setLoadingAuth(false);
      setSyncStatus("offline");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setLoadingAuth(false);
      return;
    }

    let mounted = true;

    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!mounted) return;
        if (data.user) {
          const info: CloudUserInfo = {
            id: data.user.id,
            email: data.user.email ?? "Signed-in user",
          };
          setUser(info);
          checkPendingOnboardingForEmail(info.email);
          void hydrateCloudForUser(info.id);
        } else {
          setUser(null);
          setSyncStatus("offline");
        }
        setLoadingAuth(false);
      })
      .catch(() => {
        if (!mounted) return;
        setLoadingAuth(false);
        setSyncStatus("offline");
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      if (session?.user) {
        const info: CloudUserInfo = {
          id: session.user.id,
          email: session.user.email ?? "Signed-in user",
        };
        setUser(info);
        checkPendingOnboardingForEmail(info.email);
        void hydrateCloudForUser(info.id);
      } else {
        setUser(null);
        setPendingConflict(null);
        setLastSyncedAt(null);
        setCalendarFeed(null);
        setSyncError(null);
        setSyncStatus("offline");
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [
    checkPendingOnboardingForEmail,
    hydrateCloudForUser,
    isConfigured,
  ]);

  const pushLocalToCloud = useCallback(async (): Promise<boolean> => {
    if (!user || isDemoMode) return false;
    const supabase = createClient();
    if (!supabase) return false;

    setSyncStatus("syncing");
    setSyncError(null);
    const localPayload = extractPayload(usePlannerStore.getState());
    const res = await pushCloudBackup(supabase, user.id, localPayload);
    if (res.error) {
      setSyncStatus("error");
      setSyncError(res.error);
      return false;
    }

    setPendingConflict(null);
    setLastSyncedAt(res.updatedAt);
    setSyncStatus("synced");

    if (calendarFeed?.enabled) {
      const feedRes = await upsertCalendarFeed(supabase, user.id, localPayload, {
        enabled: true,
        feedToken: calendarFeed.feedToken,
      });
      if (feedRes.data) {
        setCalendarFeed(feedRes.data);
      }
    }

    return true;
  }, [calendarFeed, isDemoMode, user]);

  const pullCloudToLocal = useCallback(async (): Promise<boolean> => {
    if (!user || isDemoMode) return false;
    const supabase = createClient();
    if (!supabase) return false;

    setSyncStatus("syncing");
    setSyncError(null);

    const record =
      pendingConflict ?? (await fetchCloudBackup(supabase, user.id)).data;
    if (!record) {
      setSyncStatus("idle");
      return false;
    }

    applyingRemoteRef.current = true;
    try {
      usePlannerStore.getState().replaceAllData(record.payload);
      setPendingConflict(null);
      setLastSyncedAt(record.updatedAt);
      setSyncStatus("synced");
      return true;
    } finally {
      window.setTimeout(() => {
        applyingRemoteRef.current = false;
      }, 600);
    }
  }, [isDemoMode, pendingConflict, user]);

  const mergeCloudAndLocal = useCallback(async (): Promise<boolean> => {
    if (!user || isDemoMode || !pendingConflict) return false;
    const supabase = createClient();
    if (!supabase) return false;

    setSyncStatus("syncing");
    setSyncError(null);
    const localPayload = extractPayload(usePlannerStore.getState());
    const merged = mergePlannerPayloads(localPayload, pendingConflict.payload);

    applyingRemoteRef.current = true;
    try {
      usePlannerStore.getState().replaceAllData(merged);
    } finally {
      window.setTimeout(() => {
        applyingRemoteRef.current = false;
      }, 600);
    }

    const pushRes = await pushCloudBackup(supabase, user.id, merged);
    if (pushRes.error) {
      setSyncStatus("error");
      setSyncError(pushRes.error);
      return false;
    }
    setPendingConflict(null);
    setLastSyncedAt(pushRes.updatedAt);
    setSyncStatus("synced");
    return true;
  }, [isDemoMode, pendingConflict, user]);

  const enableE2eePassphrase = useCallback(
    async (passphrase: string): Promise<{ recoveryKey: string }> => {
      const clean = passphrase.trim();
      setStoredE2eePassphrase(clean);
      setE2eeEnabled(Boolean(clean));
      setE2eeLockedEnvelope(null);
      const recoveryKey = generateRecoveryKey();
      if (clean && user && !isDemoMode) {
        const supabase = createClient();
        if (supabase) {
          const localPayload = extractPayload(usePlannerStore.getState());
          const pushRes = await pushCloudBackup(
            supabase,
            user.id,
            localPayload,
            clean
          );
          if (!pushRes.error) {
            setLastSyncedAt(pushRes.updatedAt);
            setSyncStatus("synced");
          }
        }
      }
      return { recoveryKey };
    },
    [isDemoMode, user]
  );

  const unlockCloudWithPassphrase = useCallback(
    async (passphrase: string): Promise<{ ok: boolean; error?: string }> => {
      const clean = passphrase.trim();
      if (!clean) {
        return { ok: false, error: "Please enter your E2EE passphrase." };
      }
      if (e2eeLockedEnvelope) {
        try {
          const decrypted = await decryptSnapshot(e2eeLockedEnvelope, clean);
          setStoredE2eePassphrase(clean);
          setE2eeEnabled(true);
          setE2eeLockedEnvelope(null);
          setSyncError(null);
          setPendingConflict({
            payload: decrypted,
            version: 1,
            payloadUpdatedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            wasEncrypted: true,
          });
          return { ok: true };
        } catch (err) {
          const msg =
            err instanceof Error
              ? err.message
              : "Incorrect E2EE passphrase — decryption failed.";
          setSyncError(msg);
          return { ok: false, error: msg };
        }
      }
      return { ok: true };
    },
    [e2eeLockedEnvelope]
  );

  const disableE2eePassphrase = useCallback(() => {
    setStoredE2eePassphrase("");
    setE2eeEnabled(false);
  }, []);

  // Debounced auto-sync when local planner state settles
  useEffect(() => {
    if (!user || isDemoMode || pendingConflict || e2eeLockedEnvelope) return;

    const unsubscribe = usePlannerStore.subscribe((state, prevState) => {
      if (applyingRemoteRef.current) return;
      if (!state.hydrated) return;
      if (
        state.saveState === "saved" &&
        prevState.saveState === "saving"
      ) {
        if (cloudSyncTimerRef.current) clearTimeout(cloudSyncTimerRef.current);
        cloudSyncTimerRef.current = setTimeout(() => {
          void pushLocalToCloud();
        }, 1200);
      }
    });

    return () => {
      unsubscribe();
      if (cloudSyncTimerRef.current) clearTimeout(cloudSyncTimerRef.current);
    };
  }, [e2eeLockedEnvelope, isDemoMode, pendingConflict, pushLocalToCloud, user]);

  const signInWithPassword = async (email: string, password: string) => {
    const supabase = createClient();
    if (!supabase) {
      return { ok: false, error: "Supabase environment variables are missing." };
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  };

  const signUpWithPassword = async (email: string, password: string) => {
    const supabase = createClient();
    if (!supabase) {
      return { ok: false, error: "Supabase environment variables are missing." };
    }
    const cleanEmail = email.trim();
    const emailRedirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}/auth/confirm`
        : undefined;
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: emailRedirectTo ? { emailRedirectTo } : undefined,
    });
    if (error) return { ok: false, error: error.message };
    const needsConfirmation = Boolean(data.user && !data.session);
    if (needsConfirmation) {
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(
            PENDING_ONBOARDING_EMAIL_KEY,
            cleanEmail.toLowerCase()
          );
        } catch {
          // Ignore storage errors
        }
      }
      setPendingConfirmationEmail(cleanEmail);
    } else {
      clearPendingOnboardingMarker();
    }
    setCloudModalOpen(false);
    setSampleOnboardingOpen(true);
    return { ok: true, needsConfirmation };
  };

  const sendMagicLink = async (email: string) => {
    const supabase = createClient();
    if (!supabase) {
      return { ok: false, error: "Supabase environment variables are missing." };
    }
    const emailRedirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}/auth/confirm`
        : undefined;
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: emailRedirectTo ? { emailRedirectTo } : undefined,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  };

  const signOut = async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setPendingConflict(null);
    setLastSyncedAt(null);
    setCalendarFeed(null);
    setSyncError(null);
    setSyncStatus("offline");
  };

  const toggleAppleCalendarFeed = useCallback(
    async (enabled: boolean): Promise<{ ok: boolean; error?: string }> => {
      if (!user || isDemoMode) {
        return {
          ok: false,
          error: "Sign in to Cloud Sync first to host an auto-sync webcal feed.",
        };
      }
      const supabase = createClient();
      if (!supabase) {
        return { ok: false, error: "Supabase environment variables are missing." };
      }
      const localPayload = extractPayload(usePlannerStore.getState());
      const res = await upsertCalendarFeed(supabase, user.id, localPayload, {
        enabled,
        feedToken: calendarFeed?.feedToken,
      });
      if (res.error || !res.data) {
        return { ok: false, error: res.error ?? "Failed to update calendar feed." };
      }
      setCalendarFeed(res.data);
      return { ok: true };
    },
    [calendarFeed?.feedToken, isDemoMode, user]
  );

  const regenerateAppleCalendarToken = useCallback(async (): Promise<{
    ok: boolean;
    error?: string;
  }> => {
    if (!user || isDemoMode) {
      return { ok: false, error: "Sign in required." };
    }
    const supabase = createClient();
    if (!supabase) {
      return { ok: false, error: "Supabase environment variables are missing." };
    }
    const localPayload = extractPayload(usePlannerStore.getState());
    const res = await upsertCalendarFeed(supabase, user.id, localPayload, {
      enabled: calendarFeed?.enabled ?? true,
      feedToken: generateCalendarFeedToken(),
    });
    if (res.error || !res.data) {
      return { ok: false, error: res.error ?? "Failed to regenerate link." };
    }
    setCalendarFeed(res.data);
    return { ok: true };
  }, [calendarFeed?.enabled, isDemoMode, user]);

  const syncAppleCalendarFeedNow = useCallback(async (): Promise<{
    ok: boolean;
    error?: string;
  }> => {
    if (!user || isDemoMode) {
      return { ok: false, error: "Sign in required." };
    }
    const supabase = createClient();
    if (!supabase) {
      return { ok: false, error: "Supabase environment variables are missing." };
    }
    const localPayload = extractPayload(usePlannerStore.getState());
    const res = await upsertCalendarFeed(supabase, user.id, localPayload, {
      enabled: true,
      feedToken: calendarFeed?.feedToken,
    });
    if (res.error || !res.data) {
      return { ok: false, error: res.error ?? "Failed to sync feed." };
    }
    setCalendarFeed(res.data);
    return { ok: true };
  }, [calendarFeed?.feedToken, isDemoMode, user]);

  const updateSummaryPrefs = async (patch: Partial<SummaryPreferences>) => {
    const next: SummaryPreferences = {
      ...summaryPrefs,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    setSummaryPrefs(next);
    saveLocalSummaryPrefs(next);

    if (user && !isDemoMode) {
      const supabase = createClient();
      if (supabase) {
        const res = await saveSummaryPreferences(supabase, user.id, next);
        if (res.error) {
          return { ok: false, error: res.error };
        }
        if (res.data) {
          setSummaryPrefs(res.data);
          saveLocalSummaryPrefs(res.data);
        }
      }
    }

    return { ok: true };
  };

  return (
    <CloudSyncContext.Provider
      value={{
        isConfigured,
        user,
        loadingAuth,
        syncStatus,
        syncError,
        lastSyncedAt,
        pendingConflict,
        e2eeEnabled,
        e2eeLockedEnvelope,
        enableE2eePassphrase,
        unlockCloudWithPassphrase,
        disableE2eePassphrase,
        mergeCloudAndLocal,
        calendarFeed,
        calendarModalOpen,
        setCalendarModalOpen,
        toggleAppleCalendarFeed,
        regenerateAppleCalendarToken,
        syncAppleCalendarFeedNow,
        summaryPrefs,
        cloudModalOpen,
        setCloudModalOpen,
        summaryModalOpen,
        setSummaryModalOpen,
        sampleOnboardingOpen,
        pendingConfirmationEmail,
        dismissSampleOnboarding,
        signInWithPassword,
        signUpWithPassword,
        sendMagicLink,
        signOut,
        pushLocalToCloud,
        pullCloudToLocal,
        updateSummaryPrefs,
      }}
    >
      {children}
    </CloudSyncContext.Provider>
  );
}

export function useCloudSync() {
  const ctx = useContext(CloudSyncContext);
  if (!ctx) {
    throw new Error("useCloudSync must be used inside CloudSyncProvider");
  }
  return ctx;
}

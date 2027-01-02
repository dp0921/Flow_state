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
import {
  isSupabaseConfigured,
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL,
} from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";
import {
  applyTwoWaySyncResponseToPlanner,
  buildGoogleCalendarEvents,
  GoogleSyncDirection,
  TwoWaySyncResponsePayload,
} from "@/lib/calendar/googleCalendarSync";
import {
  applyJarvisInboxItems,
  fetchJarvisFeedSettings,
  fetchPendingJarvisInbox,
  generateJarvisToken,
  JarvisFeedRecord,
  markJarvisInboxProcessed,
  upsertJarvisFeed,
} from "@/lib/supabase/jarvisBridge";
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
  googleCalendarConnected: boolean;
  googleCalendarSyncing: boolean;
  googleCalendarAutoSync: boolean;
  googleCalendarTarget: "primary" | "flow_state";
  googleCalendarDirection: GoogleSyncDirection;
  lastGoogleSyncAt: string | null;
  lastGoogleSyncStats: {
    created: number;
    updated: number;
    pulled: number;
    deletedRemote: number;
    deletedLocal: number;
    syncedAt: string;
  } | null;
  setGoogleCalendarAutoSync: (enabled: boolean) => void;
  setGoogleCalendarTarget: (target: "primary" | "flow_state") => void;
  setGoogleCalendarDirection: (dir: GoogleSyncDirection) => void;
  calendarModalOpen: boolean;
  setCalendarModalOpen: (open: boolean) => void;
  googleProviderEnabled: boolean | null;
  signInWithGoogle: () => Promise<{
    ok: boolean;
    providerDisabled?: boolean;
    error?: string;
  }>;
  syncGoogleCalendarNow: (options?: {
    silent?: boolean;
    direction?: GoogleSyncDirection;
  }) => Promise<{
    ok: boolean;
    created?: number;
    updated?: number;
    pulled?: number;
    deletedRemote?: number;
    deletedLocal?: number;
    needsReauth?: boolean;
    error?: string;
  }>;
  disconnectGoogleCalendar: () => Promise<void>;
  jarvisFeed: JarvisFeedRecord | null;
  jarvisModalOpen: boolean;
  setJarvisModalOpen: (open: boolean) => void;
  toggleJarvisFeed: (
    enabled: boolean
  ) => Promise<{ ok: boolean; error?: string }>;
  regenerateJarvisToken: () => Promise<{ ok: boolean; error?: string }>;
  syncJarvisNow: () => Promise<{
    ok: boolean;
    imported?: number;
    error?: string;
  }>;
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
const LOCAL_GCAL_PREFS_KEY = "flow_state_gcal_prefs_v1";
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
  const [googleCalendarConnected, setGoogleCalendarConnected] = useState(false);
  const [googleCalendarSyncing, setGoogleCalendarSyncing] = useState(false);
  const [googleProviderEnabled, setGoogleProviderEnabled] = useState<boolean | null>(null);
  const [googleCalendarAutoSync, setGoogleCalendarAutoSyncState] = useState(true);
  const [googleCalendarTarget, setGoogleCalendarTargetState] = useState<"primary" | "flow_state">("flow_state");
  const [googleCalendarDirection, setGoogleCalendarDirectionState] = useState<GoogleSyncDirection>("two_way");
  const [lastGoogleSyncAt, setLastGoogleSyncAt] = useState<string | null>(null);
  const [lastGoogleSyncStats, setLastGoogleSyncStats] = useState<{
    created: number;
    updated: number;
    pulled: number;
    deletedRemote: number;
    deletedLocal: number;
    syncedAt: string;
  } | null>(null);
  const [jarvisModalOpen, setJarvisModalOpen] = useState(false);
  const [jarvisFeed, setJarvisFeed] = useState<JarvisFeedRecord | null>(null);
  const [summaryModalOpen, setSummaryModalOpen] = useState(false);
  const [sampleOnboardingOpen, setSampleOnboardingOpen] = useState(false);
  const [pendingConfirmationEmail, setPendingConfirmationEmail] = useState<
    string | null
  >(null);

  const cloudSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const googleSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const googleSyncInFlightRef = useRef<Promise<{
    ok: boolean;
    created?: number;
    updated?: number;
    pulled?: number;
    deletedRemote?: number;
    deletedLocal?: number;
    needsReauth?: boolean;
    error?: string;
  }> | null>(null);
  const googleSyncQueuedRef = useRef(false);
  const lastGoogleSyncMsRef = useRef(0);
  const applyingRemoteRef = useRef(false);
  const applyingGoogleRemoteRef = useRef(false);
  const processingJarvisInboxRef = useRef(false);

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

  // Initialize local summary preferences, Google Calendar prefs & stored E2EE state on client mount
  useEffect(() => {
    setSummaryPrefs(loadLocalSummaryPrefs());
    setE2eeEnabled(Boolean(getStoredE2eePassphrase()));
    try {
      const raw = window.localStorage.getItem(LOCAL_GCAL_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          autoSync?: boolean;
          target?: "primary" | "flow_state";
          direction?: GoogleSyncDirection;
        };
        if (typeof parsed.autoSync === "boolean") {
          setGoogleCalendarAutoSyncState(parsed.autoSync);
        }
        if (parsed.target === "primary" || parsed.target === "flow_state") {
          setGoogleCalendarTargetState(parsed.target);
        }
        if (
          parsed.direction === "two_way" ||
          parsed.direction === "push_only" ||
          parsed.direction === "pull_only"
        ) {
          setGoogleCalendarDirectionState(parsed.direction);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const refreshGoogleCalendarStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/calendar/google/status", {
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = (await res.json()) as { connected?: boolean };
      setGoogleCalendarConnected(Boolean(json.connected));
    } catch {
      // Ignore offline errors
    }
  }, []);

  const hydrateCloudForUser = useCallback(
    async (userId: string) => {
      const supabase = createClient();
      if (!supabase) return;

      setSyncStatus("syncing");
      setSyncError(null);

      const [backupRes, prefsRes, jarvisRes] = await Promise.all([
        fetchCloudBackup(supabase, userId),
        fetchSummaryPreferences(supabase, userId),
        fetchJarvisFeedSettings(supabase, userId),
      ]);

      void refreshGoogleCalendarStatus();
      setJarvisFeed(jarvisRes.data ?? null);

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
    [isDemoMode, refreshGoogleCalendarStatus]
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
        setGoogleCalendarConnected(false);
        setJarvisFeed(null);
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

    if (jarvisFeed?.enabled) {
      const jRes = await upsertJarvisFeed(supabase, user.id, localPayload, {
        enabled: true,
        feedToken: jarvisFeed.feedToken,
      });
      if (jRes.data) {
        setJarvisFeed(jRes.data);
      }
    }

    return true;
  }, [isDemoMode, jarvisFeed, user]);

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

  const processJarvisInbox = useCallback(
    async (userId: string): Promise<number> => {
      if (
        processingJarvisInboxRef.current ||
        isDemoMode ||
        e2eeLockedEnvelope ||
        pendingConflict
      ) {
        return 0;
      }
      const plannerState = usePlannerStore.getState();
      if (!plannerState.hydrated) return 0;

      const supabase = createClient();
      if (!supabase) return 0;

      processingJarvisInboxRef.current = true;
      try {
        const res = await fetchPendingJarvisInbox(supabase, userId);
        if (res.error || res.items.length === 0) return 0;

        const { appliedCount, processedIds } = applyJarvisInboxItems(
          res.items,
          usePlannerStore.getState()
        );
        await markJarvisInboxProcessed(supabase, userId, processedIds);
        return appliedCount;
      } finally {
        processingJarvisInboxRef.current = false;
      }
    },
    [e2eeLockedEnvelope, isDemoMode, pendingConflict]
  );

  // Live Realtime + fallback polling for incoming Jarvis tasks/habits
  useEffect(() => {
    if (
      !user ||
      isDemoMode ||
      !jarvisFeed?.enabled ||
      e2eeLockedEnvelope ||
      pendingConflict
    ) {
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    void processJarvisInbox(user.id);

    const channel = supabase
      .channel(`jarvis-inbox-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "jarvis_inbox",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          void processJarvisInbox(user.id);
        }
      )
      .subscribe();

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void processJarvisInbox(user.id);
      }
    }, 20_000);

    return () => {
      window.clearInterval(intervalId);
      void supabase.removeChannel(channel);
    };
  }, [
    e2eeLockedEnvelope,
    isDemoMode,
    jarvisFeed?.enabled,
    pendingConflict,
    processJarvisInbox,
    user,
  ]);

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
    setGoogleCalendarConnected(false);
    setJarvisFeed(null);
    setSyncError(null);
    setSyncStatus("offline");
  };

  const persistGooglePrefs = useCallback(
    (
      autoSync: boolean,
      target: "primary" | "flow_state",
      direction: GoogleSyncDirection
    ) => {
      try {
        window.localStorage.setItem(
          LOCAL_GCAL_PREFS_KEY,
          JSON.stringify({ autoSync, target, direction })
        );
      } catch {
        // Ignore storage errors
      }
    },
    []
  );

  const setGoogleCalendarAutoSync = useCallback(
    (enabled: boolean) => {
      setGoogleCalendarAutoSyncState(enabled);
      persistGooglePrefs(enabled, googleCalendarTarget, googleCalendarDirection);
    },
    [googleCalendarDirection, googleCalendarTarget, persistGooglePrefs]
  );

  const setGoogleCalendarTarget = useCallback(
    (target: "primary" | "flow_state") => {
      setGoogleCalendarTargetState(target);
      persistGooglePrefs(googleCalendarAutoSync, target, googleCalendarDirection);
    },
    [googleCalendarAutoSync, googleCalendarDirection, persistGooglePrefs]
  );

  const setGoogleCalendarDirection = useCallback(
    (direction: GoogleSyncDirection) => {
      setGoogleCalendarDirectionState(direction);
      persistGooglePrefs(googleCalendarAutoSync, googleCalendarTarget, direction);
    },
    [googleCalendarAutoSync, googleCalendarTarget, persistGooglePrefs]
  );

  const signInWithGoogle = useCallback(async (): Promise<{
    ok: boolean;
    providerDisabled?: boolean;
    error?: string;
  }> => {
    const supabase = createClient();
    if (!supabase || !SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
      return { ok: false, error: "Supabase environment variables are missing." };
    }

    // Preflight Supabase Auth settings so users don't get dumped onto a raw JSON 400 page
    try {
      const settingsRes = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
        headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
      });
      if (settingsRes.ok) {
        const settingsJson = (await settingsRes.json()) as {
          external?: { google?: boolean };
        };
        const enabled = settingsJson.external?.google;
        if (typeof enabled === "boolean") {
          setGoogleProviderEnabled(enabled);
        }
        if (enabled === false) {
          return {
            ok: false,
            providerDisabled: true,
            error:
              "Google OAuth provider is not enabled yet in your Supabase project. Enable it under Authentication → Providers → Google, then try again.",
          };
        }
      }
    } catch {
      // Proceed to standard OAuth flow if preflight check is blocked
    }

    const redirectTo = `${window.location.origin}/auth/confirm`;
    const scopes = "https://www.googleapis.com/auth/calendar.events";

    if (user && typeof supabase.auth.linkIdentity === "function") {
      const { error: linkErr } = await supabase.auth.linkIdentity({
        provider: "google",
        options: {
          redirectTo,
          scopes,
          queryParams: { access_type: "offline", prompt: "consent" },
        },
      });
      if (!linkErr) return { ok: true };
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
        scopes,
        queryParams: { access_type: "offline", prompt: "consent" },
      },
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }, [user]);

  const syncGoogleCalendarNow = useCallback(
    async (options?: {
      silent?: boolean;
      direction?: GoogleSyncDirection;
    }): Promise<{
      ok: boolean;
      created?: number;
      updated?: number;
      pulled?: number;
      deletedRemote?: number;
      deletedLocal?: number;
      needsReauth?: boolean;
      error?: string;
    }> => {
      if (!user || isDemoMode) {
        return {
          ok: false,
          error: "Sign in with your flow_state account first.",
        };
      }

      if (googleSyncInFlightRef.current) {
        if (options?.silent) {
          googleSyncQueuedRef.current = true;
          return googleSyncInFlightRef.current;
        }
        await googleSyncInFlightRef.current;
      }

      googleSyncQueuedRef.current = false;

      const direction = options?.direction ?? googleCalendarDirection;

      const run = async () => {
        setGoogleCalendarSyncing(true);
        try {
          const localPayload = extractPayload(usePlannerStore.getState());
          const timeZone =
            Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
          const events = buildGoogleCalendarEvents(localPayload, { timeZone });

          const res = await fetch("/api/calendar/google/sync", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              events,
              deletedEvents: localPayload.deletedGoogleEvents ?? [],
              targetCalendar: googleCalendarTarget,
              direction,
              timeZone,
            }),
          });

          const json = (await res.json()) as Partial<TwoWaySyncResponsePayload> & {
            needsReauth?: boolean;
            error?: string;
          };

          if (!res.ok) {
            if (json.needsReauth) setGoogleCalendarConnected(false);
            return {
              ok: false,
              needsReauth: json.needsReauth,
              error: json.error ?? "Google Calendar sync failed.",
            };
          }

          if (json.ok && Array.isArray(json.pulledEvents)) {
            const latestState = usePlannerStore.getState();
            const reconciled = applyTwoWaySyncResponseToPlanner(
              {
                tasks: latestState.tasks,
                scheduleBlocks: latestState.scheduleBlocks ?? [],
                deletedGoogleEvents: latestState.deletedGoogleEvents ?? [],
              },
              json as TwoWaySyncResponsePayload
            );

            if (reconciled.changed) {
              applyingGoogleRemoteRef.current = true;
              try {
                latestState.applyGoogleSyncResult({
                  tasks: reconciled.tasks,
                  scheduleBlocks: reconciled.scheduleBlocks,
                  deletedGoogleEvents: reconciled.deletedGoogleEvents,
                });
              } finally {
                window.setTimeout(() => {
                  applyingGoogleRemoteRef.current = false;
                }, 800);
              }
            }
          }

          lastGoogleSyncMsRef.current = Date.now();
          setGoogleCalendarConnected(true);
          const syncedAt = json.syncedAt ?? new Date().toISOString();
          setLastGoogleSyncAt(syncedAt);
          setLastGoogleSyncStats({
            created: json.created ?? 0,
            updated: json.updated ?? 0,
            pulled: json.pulled ?? 0,
            deletedRemote: json.deletedRemote ?? 0,
            deletedLocal: json.deletedLocal ?? 0,
            syncedAt,
          });

          return {
            ok: true,
            created: json.created ?? 0,
            updated: json.updated ?? 0,
            pulled: json.pulled ?? 0,
            deletedRemote: json.deletedRemote ?? 0,
            deletedLocal: json.deletedLocal ?? 0,
          };
        } catch {
          return {
            ok: false,
            error: "Network error reaching Google Calendar.",
          };
        } finally {
          setGoogleCalendarSyncing(false);
          googleSyncInFlightRef.current = null;
        }
      };

      const promise = run();
      googleSyncInFlightRef.current = promise;
      const result = await promise;

      if (googleSyncQueuedRef.current) {
        googleSyncQueuedRef.current = false;
        window.setTimeout(() => {
          void syncGoogleCalendarNow({ silent: true });
        }, 350);
      }

      return result;
    },
    [googleCalendarDirection, googleCalendarTarget, isDemoMode, user]
  );

  // Async background two-way sync:
  // 1) Immediate pull+push when connected + auto-sync enabled
  // 2) Debounced async push+pull on local calendar/task/goal edits
  // 3) Window focus / tab visibility return sync + 45s background poll
  useEffect(() => {
    if (
      !user ||
      isDemoMode ||
      !googleCalendarConnected ||
      !googleCalendarAutoSync ||
      pendingConflict ||
      e2eeLockedEnvelope
    ) {
      return;
    }

    if (Date.now() - lastGoogleSyncMsRef.current > 8_000) {
      void syncGoogleCalendarNow({ silent: true });
    }

    const unsubscribe = usePlannerStore.subscribe((state, prevState) => {
      if (applyingGoogleRemoteRef.current || applyingRemoteRef.current) return;
      if (!state.hydrated) return;
      const calendarSliceChanged =
        state.tasks !== prevState.tasks ||
        state.scheduleBlocks !== prevState.scheduleBlocks ||
        state.goals !== prevState.goals ||
        state.deletedGoogleEvents !== prevState.deletedGoogleEvents;

      if (calendarSliceChanged) {
        if (googleSyncTimerRef.current) clearTimeout(googleSyncTimerRef.current);
        googleSyncTimerRef.current = setTimeout(() => {
          void syncGoogleCalendarNow({ silent: true });
        }, 1200);
      }
    });

    const handleVisibilityOrFocus = () => {
      if (
        document.visibilityState === "visible" &&
        Date.now() - lastGoogleSyncMsRef.current >= 12_000
      ) {
        void syncGoogleCalendarNow({ silent: true });
      }
    };

    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    const intervalId = window.setInterval(() => {
      if (
        document.visibilityState === "visible" &&
        Date.now() - lastGoogleSyncMsRef.current >= 40_000
      ) {
        void syncGoogleCalendarNow({ silent: true });
      }
    }, 45_000);

    return () => {
      unsubscribe();
      if (googleSyncTimerRef.current) clearTimeout(googleSyncTimerRef.current);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.clearInterval(intervalId);
    };
  }, [
    e2eeLockedEnvelope,
    googleCalendarAutoSync,
    googleCalendarConnected,
    isDemoMode,
    pendingConflict,
    syncGoogleCalendarNow,
    user,
  ]);

  const disconnectGoogleCalendar = useCallback(async () => {
    setGoogleCalendarConnected(false);
    setGoogleCalendarAutoSync(false);
    try {
      await fetch("/api/calendar/google/status", { method: "DELETE" });
    } catch {
      // Ignore network errors
    }
  }, [setGoogleCalendarAutoSync]);

  const toggleJarvisFeed = useCallback(
    async (enabled: boolean): Promise<{ ok: boolean; error?: string }> => {
      if (!user || isDemoMode) {
        return {
          ok: false,
          error: "Sign in to Cloud Sync first to enable Jarvis integration.",
        };
      }
      const supabase = createClient();
      if (!supabase) {
        return { ok: false, error: "Supabase environment variables are missing." };
      }
      const localPayload = extractPayload(usePlannerStore.getState());
      const res = await upsertJarvisFeed(supabase, user.id, localPayload, {
        enabled,
        feedToken: jarvisFeed?.feedToken,
      });
      if (res.error || !res.data) {
        return { ok: false, error: res.error ?? "Failed to update Jarvis sync." };
      }
      setJarvisFeed(res.data);
      if (enabled) {
        void processJarvisInbox(user.id);
      }
      return { ok: true };
    },
    [isDemoMode, jarvisFeed?.feedToken, processJarvisInbox, user]
  );

  const regenerateJarvisToken = useCallback(async (): Promise<{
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
    const res = await upsertJarvisFeed(supabase, user.id, localPayload, {
      enabled: jarvisFeed?.enabled ?? true,
      feedToken: generateJarvisToken(),
    });
    if (res.error || !res.data) {
      return { ok: false, error: res.error ?? "Failed to rotate Jarvis token." };
    }
    setJarvisFeed(res.data);
    return { ok: true };
  }, [isDemoMode, jarvisFeed?.enabled, user]);

  const syncJarvisNow = useCallback(async (): Promise<{
    ok: boolean;
    imported?: number;
    error?: string;
  }> => {
    if (!user || isDemoMode) {
      return { ok: false, error: "Sign in required." };
    }
    const supabase = createClient();
    if (!supabase) {
      return { ok: false, error: "Supabase environment variables are missing." };
    }
    const imported = await processJarvisInbox(user.id);
    const localPayload = extractPayload(usePlannerStore.getState());
    const res = await upsertJarvisFeed(supabase, user.id, localPayload, {
      enabled: true,
      feedToken: jarvisFeed?.feedToken,
    });
    if (res.error || !res.data) {
      return { ok: false, error: res.error ?? "Failed to sync Jarvis feed." };
    }
    setJarvisFeed(res.data);
    return { ok: true, imported };
  }, [isDemoMode, jarvisFeed?.feedToken, processJarvisInbox, user]);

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
        googleCalendarConnected,
        googleCalendarSyncing,
        googleCalendarAutoSync,
        googleCalendarTarget,
        googleCalendarDirection,
        lastGoogleSyncAt,
        lastGoogleSyncStats,
        setGoogleCalendarAutoSync,
        setGoogleCalendarTarget,
        setGoogleCalendarDirection,
        calendarModalOpen,
        setCalendarModalOpen,
        googleProviderEnabled,
        signInWithGoogle,
        syncGoogleCalendarNow,
        disconnectGoogleCalendar,
        jarvisFeed,
        jarvisModalOpen,
        setJarvisModalOpen,
        toggleJarvisFeed,
        regenerateJarvisToken,
        syncJarvisNow,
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

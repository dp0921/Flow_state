import { SupabaseClient } from "@supabase/supabase-js";
import { validateBackupJSON } from "@/db/backupSchema";
import {
  decryptSnapshot,
  EncryptedSnapshotEnvelope,
  encryptSnapshot,
  getStoredE2eePassphrase,
  isEncryptedEnvelope,
} from "@/lib/sync/e2eeCrypto";
import { PlannerDataPayload } from "@/types/planner";

export type SummaryFrequency = "daily" | "weekly";

export interface SummaryPreferences {
  enabled: boolean;
  frequency: SummaryFrequency;
  sendHour: number;
  includeHabits: boolean;
  includeTasks: boolean;
  includeWellness: boolean;
  includeFinance: boolean;
  lastDigestGeneratedAt: string | null;
  updatedAt: string | null;
}

export const DEFAULT_SUMMARY_PREFERENCES: SummaryPreferences = {
  enabled: false,
  frequency: "weekly",
  sendHour: 20,
  includeHabits: true,
  includeTasks: true,
  includeWellness: true,
  includeFinance: true,
  lastDigestGeneratedAt: null,
  updatedAt: null,
};

export interface CloudBackupRecord {
  payload: PlannerDataPayload;
  version: number;
  payloadUpdatedAt: string;
  updatedAt: string;
  wasEncrypted?: boolean;
}

interface PlannerBackupRow {
  user_id: string;
  payload: unknown;
  version: number;
  payload_updated_at: string;
  updated_at: string;
}

interface SummaryPreferencesRow {
  user_id: string;
  enabled: boolean;
  frequency: SummaryFrequency;
  send_hour: number;
  include_habits: boolean;
  include_tasks: boolean;
  include_wellness: boolean;
  include_finance: boolean;
  last_digest_generated_at: string | null;
  updated_at: string;
}

export function payloadsDiffer(
  local: PlannerDataPayload,
  remote: PlannerDataPayload
): boolean {
  return JSON.stringify(local) !== JSON.stringify(remote);
}

/**
 * Fetch and strictly validate the signed-in user's backup row (guarded by Supabase RLS).
 * Handles both plain legacy backups and AES-GCM E2EE encrypted envelopes.
 */
export async function fetchCloudBackup(
  supabase: SupabaseClient,
  userId: string,
  passphraseOverride?: string
): Promise<{
  data: CloudBackupRecord | null;
  encryptedLocked?: EncryptedSnapshotEnvelope | null;
  error: string | null;
}> {
  const { data, error } = await supabase
    .from("planner_backups")
    .select("user_id, payload, version, payload_updated_at, updated_at")
    .eq("user_id", userId)
    .maybeSingle<PlannerBackupRow>();

  if (error) {
    return { data: null, error: error.message };
  }

  if (!data) {
    return { data: null, error: null };
  }

  if (isEncryptedEnvelope(data.payload)) {
    const pass = (passphraseOverride ?? getStoredE2eePassphrase()).trim();
    if (!pass) {
      return {
        data: null,
        encryptedLocked: data.payload,
        error: null,
      };
    }
    try {
      const decrypted = await decryptSnapshot(data.payload, pass);
      return {
        data: {
          payload: decrypted,
          version: data.version ?? 1,
          payloadUpdatedAt: data.payload_updated_at,
          updatedAt: data.updated_at,
          wasEncrypted: true,
        },
        encryptedLocked: null,
        error: null,
      };
    } catch (err) {
      return {
        data: null,
        encryptedLocked: data.payload,
        error:
          err instanceof Error
            ? err.message
            : "Incorrect E2EE passphrase — decryption failed.",
      };
    }
  }

  const validated = validateBackupJSON(JSON.stringify(data.payload));
  if (!validated.valid || !validated.data) {
    return {
      data: null,
      error: validated.error ?? "Cloud backup payload failed validation.",
    };
  }

  return {
    data: {
      payload: validated.data,
      version: data.version ?? 1,
      payloadUpdatedAt: data.payload_updated_at,
      updatedAt: data.updated_at,
      wasEncrypted: false,
    },
    error: null,
  };
}

/**
 * Upsert the signed-in user's planner backup row (RLS enforces auth.uid() = user_id).
 * Encrypts client-side with AES-GCM 256-bit when an E2EE passphrase is active.
 */
export async function pushCloudBackup(
  supabase: SupabaseClient,
  userId: string,
  payload: PlannerDataPayload,
  passphraseOverride?: string
): Promise<{ updatedAt: string | null; error: string | null }> {
  const nowIso = new Date().toISOString();
  const pass = (passphraseOverride ?? getStoredE2eePassphrase()).trim();
  const storedPayload = pass ? await encryptSnapshot(payload, pass) : payload;

  const { data, error } = await supabase
    .from("planner_backups")
    .upsert(
      {
        user_id: userId,
        payload: storedPayload,
        version: payload.version ?? 1,
        payload_updated_at: nowIso,
      },
      { onConflict: "user_id" }
    )
    .select("updated_at")
    .single<{ updated_at: string }>();

  if (error) {
    return { updatedAt: null, error: error.message };
  }

  return { updatedAt: data?.updated_at ?? nowIso, error: null };
}

export async function fetchSummaryPreferences(
  supabase: SupabaseClient,
  userId: string
): Promise<{ data: SummaryPreferences | null; error: string | null }> {
  const { data, error } = await supabase
    .from("summary_preferences")
    .select(
      "user_id, enabled, frequency, send_hour, include_habits, include_tasks, include_wellness, include_finance, last_digest_generated_at, updated_at"
    )
    .eq("user_id", userId)
    .maybeSingle<SummaryPreferencesRow>();

  if (error) {
    return { data: null, error: error.message };
  }

  if (!data) {
    return { data: null, error: null };
  }

  return {
    data: {
      enabled: data.enabled,
      frequency: data.frequency === "daily" ? "daily" : "weekly",
      sendHour: data.send_hour,
      includeHabits: data.include_habits,
      includeTasks: data.include_tasks,
      includeWellness: data.include_wellness,
      includeFinance: data.include_finance,
      lastDigestGeneratedAt: data.last_digest_generated_at,
      updatedAt: data.updated_at,
    },
    error: null,
  };
}

export async function saveSummaryPreferences(
  supabase: SupabaseClient,
  userId: string,
  prefs: SummaryPreferences
): Promise<{ data: SummaryPreferences | null; error: string | null }> {
  const { data, error } = await supabase
    .from("summary_preferences")
    .upsert(
      {
        user_id: userId,
        enabled: prefs.enabled,
        frequency: prefs.frequency,
        send_hour: Math.max(0, Math.min(23, Math.round(prefs.sendHour))),
        include_habits: prefs.includeHabits,
        include_tasks: prefs.includeTasks,
        include_wellness: prefs.includeWellness,
        include_finance: prefs.includeFinance,
        last_digest_generated_at: prefs.lastDigestGeneratedAt,
      },
      { onConflict: "user_id" }
    )
    .select(
      "user_id, enabled, frequency, send_hour, include_habits, include_tasks, include_wellness, include_finance, last_digest_generated_at, updated_at"
    )
    .single<SummaryPreferencesRow>();

  if (error) {
    return { data: null, error: error.message };
  }

  return {
    data: {
      enabled: data.enabled,
      frequency: data.frequency === "daily" ? "daily" : "weekly",
      sendHour: data.send_hour,
      includeHabits: data.include_habits,
      includeTasks: data.include_tasks,
      includeWellness: data.include_wellness,
      includeFinance: data.include_finance,
      lastDigestGeneratedAt: data.last_digest_generated_at,
      updatedAt: data.updated_at,
    },
    error: null,
  };
}

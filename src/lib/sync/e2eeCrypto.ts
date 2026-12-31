import { validateBackupJSON } from "@/db/backupSchema";
import { PlannerDataPayload } from "@/types/planner";

export interface EncryptedSnapshotEnvelope {
  e2ee: true;
  version: 1;
  salt: string;
  iv: string;
  data: string;
  checksum?: string;
}

const E2EE_PASS_KEY = "flow_state_e2ee_passphrase_v1";
const RECOVERY_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

async function deriveAesKey(
  passphrase: string,
  salt: Uint8Array,
  usage: "encrypt" | "decrypt"
): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    "raw",
    enc.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: toArrayBuffer(salt),
      iterations: 310_000,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    [usage]
  );
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text)
  );
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function isEncryptedEnvelope(
  raw: unknown
): raw is EncryptedSnapshotEnvelope {
  if (!raw || typeof raw !== "object") return false;
  const o = raw as Record<string, unknown>;
  return (
    o.e2ee === true &&
    o.version === 1 &&
    typeof o.salt === "string" &&
    typeof o.iv === "string" &&
    typeof o.data === "string"
  );
}

/**
 * Encrypt a planner payload client-side with AES-GCM 256-bit (PBKDF2 310,000 SHA-256).
 */
export async function encryptSnapshot(
  payload: PlannerDataPayload,
  passphrase: string
): Promise<EncryptedSnapshotEnvelope> {
  const enc = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const aesKey = await deriveAesKey(passphrase, salt, "encrypt");

  const serialized = JSON.stringify(payload);
  const checksum = await sha256Hex(serialized);
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: toArrayBuffer(iv) },
    aesKey,
    enc.encode(serialized)
  );

  return {
    e2ee: true,
    version: 1,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    data: bytesToBase64(new Uint8Array(ciphertext)),
    checksum,
  };
}

/**
 * Decrypt an E2EE cloud snapshot envelope cleanly; throws on invalid passphrase or payload.
 */
export async function decryptSnapshot(
  envelope: EncryptedSnapshotEnvelope,
  passphrase: string
): Promise<PlannerDataPayload> {
  try {
    const salt = base64ToBytes(envelope.salt);
    const iv = base64ToBytes(envelope.iv);
    const cipherBytes = base64ToBytes(envelope.data);
    const aesKey = await deriveAesKey(passphrase, salt, "decrypt");
    const plainBuf = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: toArrayBuffer(iv) },
      aesKey,
      toArrayBuffer(cipherBytes)
    );
    const jsonText = new TextDecoder().decode(plainBuf);
    const validated = validateBackupJSON(jsonText);
    if (!validated.valid || !validated.data) {
      throw new Error(validated.error ?? "Decrypted payload failed validation.");
    }
    return validated.data;
  } catch (err) {
    if (err instanceof DOMException || (err as Error)?.name === "OperationError") {
      throw new Error("Incorrect E2EE passphrase — decryption failed.");
    }
    throw err instanceof Error
      ? err
      : new Error("Unable to decrypt cloud backup.");
  }
}

/**
 * Generate a 24-character human-readable recovery key (grouped as 6x4 for backup).
 */
export function generateRecoveryKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  let raw = "";
  for (let i = 0; i < 24; i++) {
    raw += RECOVERY_ALPHABET[bytes[i] % RECOVERY_ALPHABET.length];
  }
  return raw.match(/.{1,4}/g)?.join("-") ?? raw;
}

export function getStoredE2eePassphrase(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(E2EE_PASS_KEY) ?? "";
  } catch {
    return "";
  }
}

export function setStoredE2eePassphrase(passphrase: string): void {
  if (typeof window === "undefined") return;
  try {
    const clean = passphrase.trim();
    if (clean) window.localStorage.setItem(E2EE_PASS_KEY, clean);
    else window.localStorage.removeItem(E2EE_PASS_KEY);
  } catch {
    // Ignore storage errors
  }
}

import { DEFAULT_CATEGORY_COLORS, LanguageCode } from "@/config/app";
import { PlannerDataPayload, ThemeId } from "@/types/planner";

const VALID_THEMES: ThemeId[] = [
  "midnight",
  "forest",
  "lavender",
  "rose",
  "paper",
  "charcoal",
];
const VALID_CURRENCIES = ["₹", "$", "€", "£"];
const VALID_LANGUAGES: LanguageCode[] = ["en", "hi", "es"];
const MAX_BACKUP_BYTES = 5 * 1024 * 1024; // 5 MB safety limit

export interface BackupValidationResult {
  valid: boolean;
  data?: PlannerDataPayload;
  error?: string;
}

export interface ValidateBackupOptions {
  /** Maximum allowed UTF-8 byte length; pass null for trusted local snapshots. */
  maxBytes?: number | null;
}

function isObject(v: unknown): v is Record<string, unknown> {
  return (
    typeof v === "object" &&
    v !== null &&
    !Array.isArray(v) &&
    !Object.prototype.hasOwnProperty.call(v, "__proto__")
  );
}

function sanitizeOptionalObjectArray<T>(raw: unknown): T[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  return raw.filter((item): item is T => isObject(item));
}

/**
 * Strictly validate an imported backup JSON string before overwriting Dexie data.
 */
export function validateBackupJSON(
  rawText: string,
  options: ValidateBackupOptions = {}
): BackupValidationResult {
  const maxBytes =
    options.maxBytes === undefined ? MAX_BACKUP_BYTES : options.maxBytes;

  if (maxBytes !== null) {
    const byteLength = new TextEncoder().encode(rawText).byteLength;
    if (byteLength > maxBytes) {
      return { valid: false, error: "Backup file exceeds 5 MB safety limit." };
    }
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { valid: false, error: "File is not valid JSON." };
  }

  if (!isObject(parsed)) {
    return { valid: false, error: "Backup root must be a JSON object." };
  }

  const requiredArrays = [
    "habits",
    "habitLogs",
    "tasks",
    "goals",
    "visionBoard",
    "wellnessDays",
    "journalEntries",
    "books",
    "transactions",
  ] as const;

  for (const key of requiredArrays) {
    if (!Array.isArray(parsed[key])) {
      return { valid: false, error: `Missing or invalid "${key}" array.` };
    }
    if (!(parsed[key] as unknown[]).every((item) => isObject(item))) {
      return { valid: false, error: `Entries inside "${key}" must be objects.` };
    }
  }

  if (!isObject(parsed.settings)) {
    return { valid: false, error: 'Missing or invalid "settings" object.' };
  }

  const s = parsed.settings;
  if (
    typeof s.name !== "string" ||
    typeof s.dailyWaterGoal !== "number" ||
    typeof s.monthlyBudget !== "number"
  ) {
    return {
      valid: false,
      error: "Settings contain invalid name, water goal, or budget.",
    };
  }

  if (!VALID_THEMES.includes(s.theme as ThemeId)) {
    return { valid: false, error: "Settings contain an unsupported theme." };
  }

  if (!VALID_CURRENCIES.includes(String(s.currencySymbol))) {
    return {
      valid: false,
      error: "Settings contain an unsupported currency symbol.",
    };
  }

  for (const tx of parsed.transactions as unknown[]) {
    if (!isObject(tx) || typeof tx.amount !== "number" || !Number.isFinite(tx.amount)) {
      return {
        valid: false,
        error: "One or more transactions have invalid amounts.",
      };
    }
  }

  const rawColors = isObject(s.categoryColors) ? s.categoryColors : null;
  const categoryColors = rawColors
    ? {
        work: typeof rawColors.work === "string" ? rawColors.work : DEFAULT_CATEGORY_COLORS.work,
        fitness:
          typeof rawColors.fitness === "string"
            ? rawColors.fitness
            : DEFAULT_CATEGORY_COLORS.fitness,
        self: typeof rawColors.self === "string" ? rawColors.self : DEFAULT_CATEGORY_COLORS.self,
        home: typeof rawColors.home === "string" ? rawColors.home : DEFAULT_CATEGORY_COLORS.home,
        personal:
          typeof rawColors.personal === "string"
            ? rawColors.personal
            : DEFAULT_CATEGORY_COLORS.personal,
      }
    : { ...DEFAULT_CATEGORY_COLORS };

  const normalized: PlannerDataPayload = {
    version: typeof parsed.version === "number" ? parsed.version : 2,
    habits: parsed.habits as PlannerDataPayload["habits"],
    habitLogs: parsed.habitLogs as PlannerDataPayload["habitLogs"],
    tasks: parsed.tasks as PlannerDataPayload["tasks"],
    goals: parsed.goals as PlannerDataPayload["goals"],
    visionBoard: parsed.visionBoard as PlannerDataPayload["visionBoard"],
    wellnessDays: parsed.wellnessDays as PlannerDataPayload["wellnessDays"],
    journalEntries: parsed.journalEntries as PlannerDataPayload["journalEntries"],
    books: parsed.books as PlannerDataPayload["books"],
    transactions: parsed.transactions as PlannerDataPayload["transactions"],
    projects:
      sanitizeOptionalObjectArray<PlannerDataPayload["projects"][number]>(
        parsed.projects
      ) ?? [],
    scheduleBlocks: sanitizeOptionalObjectArray(parsed.scheduleBlocks) ?? [],
    groceries: sanitizeOptionalObjectArray(parsed.groceries) ?? [],
    mealPlans: sanitizeOptionalObjectArray(parsed.mealPlans) ?? [],
    routines: sanitizeOptionalObjectArray(parsed.routines) ?? [],
    supplements: sanitizeOptionalObjectArray(parsed.supplements) ?? [],
    workouts: sanitizeOptionalObjectArray(parsed.workouts) ?? [],
    notes: sanitizeOptionalObjectArray(parsed.notes) ?? [],
    bills: sanitizeOptionalObjectArray(parsed.bills) ?? [],
    assistantMessages: sanitizeOptionalObjectArray(parsed.assistantMessages) ?? [],
    deletedGoogleEvents:
      sanitizeOptionalObjectArray(parsed.deletedGoogleEvents) ?? [],
    settings: {
      name: s.name,
      dailyWaterGoal: s.dailyWaterGoal,
      currencySymbol:
        s.currencySymbol as PlannerDataPayload["settings"]["currencySymbol"],
      waterUnit: s.waterUnit === "oz" ? "oz" : "ml",
      monthlyBudget: s.monthlyBudget,
      theme: s.theme as ThemeId,
      language: VALID_LANGUAGES.includes(s.language as LanguageCode)
        ? (s.language as LanguageCode)
        : "en",
      categoryColors,
    },
  };

  return { valid: true, data: normalized };
}

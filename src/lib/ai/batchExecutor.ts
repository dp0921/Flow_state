import { PlannerCategory } from "@/config/app";
import { guessCategory, guessGroceryAisle } from "@/lib/assistant";
import { playChime } from "@/lib/audio";
import { formatCurrency } from "@/lib/finance";
import { extractPayload, PlannerStoreState } from "@/store/createPlannerSlice";
import {
  AssistantToolCall,
  ExecutedMutation,
  GroceryAisle,
} from "@/types/assistant";
import { MoodLevel, PlannerDataPayload } from "@/types/planner";

function mapScheduleCategory(raw?: string): PlannerCategory {
  const s = (raw ?? "").toLowerCase();
  if (s.includes("deep") || s.includes("work") || s.includes("meeting")) {
    return "work";
  }
  if (s.includes("well") || s.includes("fit") || s.includes("breathe")) {
    return "fitness";
  }
  if (s.includes("routine") || s.includes("home")) return "home";
  if (s.includes("self")) return "self";
  return raw ? guessCategory(raw) : "work";
}

function mapGroceryAisle(rawAisle: string, itemName: string): GroceryAisle {
  const norm = rawAisle.trim().toLowerCase();
  if (norm === "produce") return "Produce";
  if (norm === "dairy") return "Dairy";
  if (norm === "pantry" || norm === "bakery" || norm === "beverages") {
    return "Pantry";
  }
  return guessGroceryAisle(itemName);
}

function mapExpenseCategory(raw: string): string {
  const norm = raw.trim().toLowerCase();
  if (norm.includes("food") || norm.includes("drink")) return "Food";
  if (norm.includes("transport") || norm.includes("travel")) return "Travel";
  if (norm.includes("housing") || norm.includes("bill")) return "Bills";
  if (norm.includes("health")) return "Health";
  if (norm.includes("entertain")) return "Entertainment";
  if (norm.includes("shop")) return "Shopping";
  return raw || "Other";
}

export interface BatchExecutionOutput {
  mutations: ExecutedMutation[];
  previousPayload: PlannerDataPayload;
}

/**
 * Execute an array of structured Tier 1/Tier 2 tool calls against the active planner
 * store while capturing a pre-mutation snapshot for 10-second atomic batch rollback.
 */
export function executeBatchToolCalls(
  toolCalls: AssistantToolCall[],
  planner: PlannerStoreState
): BatchExecutionOutput {
  const previousPayload = extractPayload(planner);
  const mutations: ExecutedMutation[] = [];

  for (const call of toolCalls) {
    switch (call.name) {
      case "addTask": {
        const pri =
          call.args.priority === "high" || call.args.priority === 1
            ? 1
            : call.args.priority === "low" || call.args.priority === 3
            ? 3
            : 2;
        const date = call.args.dueDate || planner.selectedDate;
        const title = call.args.title.trim();
        if (!title) break;
        planner.addTask({
          title,
          date,
          completed: false,
          projectId: call.args.projectId,
          category: guessCategory(title),
          priority: pri,
        });
        mutations.push({
          store: "tasks",
          key: title,
          summary: `Added task "${title}" (${date})`,
        });
        break;
      }

      case "scheduleTimeBlock": {
        const title = call.args.title.trim();
        if (!title) break;
        const cat = mapScheduleCategory(call.args.category || title);
        planner.addScheduleBlock({
          date: planner.selectedDate,
          time: call.args.startTime || "16:00",
          title,
          category: cat,
          completed: false,
        });
        mutations.push({
          store: "scheduleBlocks",
          key: `${planner.selectedDate}-${call.args.startTime}`,
          summary: `Scheduled "${title}" at ${call.args.startTime}${
            call.args.endTime ? `–${call.args.endTime}` : ""
          }`,
        });
        break;
      }

      case "toggleHabit": {
        const targetDate = call.args.targetDate || planner.selectedDate;
        const query = call.args.habitName.trim().toLowerCase();
        const habit = planner.habits.find(
          (h) => !h.archived && h.title.toLowerCase().includes(query)
        );
        if (!habit) break;
        const existingLog = planner.habitLogs.find((l) => l.date === targetDate);
        const alreadyDone =
          existingLog?.completedHabitIds.includes(habit.id) ?? false;
        if (alreadyDone !== call.args.status) {
          planner.toggleHabitForDate(habit.id, targetDate);
        }
        mutations.push({
          store: "habitLogs",
          key: `${targetDate}-${habit.id}`,
          summary: `${call.args.status ? "Completed" : "Unchecked"} habit "${habit.title}"`,
        });
        break;
      }

      case "logWellness": {
        const date = planner.selectedDate;
        const current = planner.wellnessDays.find((d) => d.date === date);
        if (call.args.metric === "water") {
          const prev = current?.waterGlasses ?? 0;
          const next = Math.min(20, prev + Math.max(1, call.args.value));
          planner.setWaterGlasses(date, next);
          mutations.push({
            store: "wellnessDays",
            key: `${date}-water`,
            summary: `Logged +${call.args.value} water (${next} / ${planner.settings.dailyWaterGoal} glasses)`,
          });
        } else if (call.args.metric === "sleep") {
          const hrs = Math.max(0, Math.min(24, Number(call.args.value)));
          planner.setSleepHours(date, hrs);
          mutations.push({
            store: "wellnessDays",
            key: `${date}-sleep`,
            summary: `Logged ${hrs.toFixed(1)}h sleep`,
          });
        } else if (call.args.metric === "mood") {
          const lvl = Math.max(
            1,
            Math.min(5, Math.round(call.args.value))
          ) as MoodLevel;
          planner.setMood(date, lvl);
          mutations.push({
            store: "wellnessDays",
            key: `${date}-mood`,
            summary: `Updated mood to ${lvl}/5`,
          });
        } else if (call.args.metric === "energy") {
          const val = Number(call.args.value);
          const pct =
            val <= 5 ? Math.max(20, Math.min(100, Math.round(val) * 20)) : Math.min(100, val);
          planner.setEnergyPercent(date, pct);
          mutations.push({
            store: "wellnessDays",
            key: `${date}-energy`,
            summary: `Updated energy to ${pct}%`,
          });
        }
        break;
      }

      case "logExpense": {
        const amount = Number(call.args.amount);
        if (!Number.isFinite(amount) || amount <= 0) break;
        const category = mapExpenseCategory(call.args.category);
        const desc = call.args.description.trim() || "Expense";
        planner.addTransaction({
          title: desc[0].toUpperCase() + desc.slice(1),
          date: planner.selectedDate,
          type: "expense",
          category,
          amount,
        });
        mutations.push({
          store: "transactions",
          key: desc,
          summary: `Logged ${formatCurrency(
            amount,
            planner.settings.currencySymbol
          )} (${category}: ${desc})`,
        });
        break;
      }

      case "addGroceryItems": {
        const added: string[] = [];
        for (const item of call.args.items) {
          const name = item.name.trim();
          if (!name) continue;
          const cleanName = name[0].toUpperCase() + name.slice(1);
          const aisle = mapGroceryAisle(item.aisle, cleanName);
          planner.addGrocery({
            name: cleanName,
            qty: item.quantity?.trim() || "1",
            category: aisle,
            done: false,
          });
          added.push(`${cleanName} (${aisle})`);
        }
        if (added.length > 0) {
          mutations.push({
            store: "groceries",
            key: added.join(", "),
            summary: `Added groceries: ${added.join(", ")}`,
          });
        }
        break;
      }

      case "appendJournalEntry": {
        const text = call.args.content.trim();
        if (!text) break;
        const existing = planner.journalEntries.find(
          (e) => e.date === planner.selectedDate
        );
        const tagPrefix = call.args.promptTag
          ? `[${call.args.promptTag}] `
          : "";
        const mergedMind = existing?.mindText
          ? `${existing.mindText}\n${tagPrefix}${text}`
          : `${tagPrefix}${text}`;
        planner.saveJournalEntry(
          planner.selectedDate,
          mergedMind,
          existing?.gratitudeItems ?? ""
        );
        mutations.push({
          store: "journalEntries",
          key: planner.selectedDate,
          summary: `Appended reflection to Journal (${planner.selectedDate})`,
        });
        break;
      }

      case "updateBookProgress": {
        const query = call.args.bookId.trim().toLowerCase();
        const book =
          planner.books.find((b) => b.id === call.args.bookId) ??
          planner.books.find((b) => b.title.toLowerCase().includes(query));
        if (!book) break;
        const val = Math.max(
          0,
          Math.min(100, Math.round(call.args.currentPageRead))
        );
        planner.updateBookProgress(book.id, val);
        mutations.push({
          store: "books",
          key: book.id,
          summary: `Updated "${book.title}" to ${val}% read`,
        });
        break;
      }

      case "addProjectMilestone": {
        const query = call.args.projectId.trim().toLowerCase();
        const project =
          planner.projects.find((p) => p.id === call.args.projectId) ??
          planner.projects.find(
            (p) => !p.archived && p.title.toLowerCase().includes(query)
          ) ??
          planner.projects.find((p) => !p.archived);
        if (!project) break;
        const title = call.args.title.trim();
        if (!title) break;
        planner.addProjectMilestone(project.id, title, call.args.dueDate);
        mutations.push({
          store: "projects",
          key: project.id,
          summary: `Added milestone "${title}" to ${project.title}`,
        });
        break;
      }

      case "updateSettings": {
        const patch: Partial<PlannerStoreState["settings"]> = {};
        if (call.args.theme) patch.theme = call.args.theme;
        if (call.args.language) patch.language = call.args.language;
        if (Object.keys(patch).length === 0) break;
        planner.updateSettings(patch);
        mutations.push({
          store: "settings",
          key: "user-settings",
          summary: `Updated settings (${Object.entries(patch)
            .map(([k, v]) => `${k}: ${v}`)
            .join(", ")})`,
        });
        break;
      }
    }
  }

  if (mutations.length > 0) {
    playChime();
  }

  return { mutations, previousPayload };
}

export interface LegacyIDBMutation {
  store: string;
  key: IDBValidKey;
  previousValue: unknown | undefined;
  summary: string;
}

/**
 * Low-level IndexedDB object-store rollback helper for raw transaction recovery.
 */
export async function rollbackBatch(
  mutations: LegacyIDBMutation[],
  db: IDBDatabase
): Promise<void> {
  if (mutations.length === 0) return;
  const stores = Array.from(new Set(mutations.map((m) => m.store)));
  const tx = db.transaction(stores, "readwrite");
  for (const m of mutations) {
    const store = tx.objectStore(m.store);
    if (m.previousValue === undefined) {
      store.delete(m.key);
    } else {
      store.put(m.previousValue, m.key);
    }
  }
}

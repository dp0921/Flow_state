import Dexie, { Table } from "dexie";
import {
  Book,
  DailyHabitLog,
  Goal,
  Habit,
  JournalEntry,
  Project,
  Snapshot,
  Task,
  Transaction,
  UserSettings,
  VisionItem,
  WellnessDay,
} from "@/types/planner";

export interface SettingsRecord {
  id: string; // "primary"
  data: UserSettings;
}

export interface MetaRecord {
  key: string;
  value: string;
}

class FlowStateDB extends Dexie {
  habits!: Table<Habit, string>;
  habitLogs!: Table<DailyHabitLog, string>;
  tasks!: Table<Task, string>;
  goals!: Table<Goal, string>;
  visionBoard!: Table<VisionItem, string>;
  wellnessDays!: Table<WellnessDay, string>;
  journalEntries!: Table<JournalEntry, string>;
  books!: Table<Book, string>;
  transactions!: Table<Transaction, string>;
  projects!: Table<Project, string>;
  settings!: Table<SettingsRecord, string>;
  snapshots!: Table<Snapshot, string>;
  meta!: Table<MetaRecord, string>;

  constructor() {
    super("flow_state_db");
    this.version(1).stores({
      habits: "id, archived",
      habitLogs: "date",
      tasks: "id, date, projectId",
      goals: "id",
      visionBoard: "id, year",
      wellnessDays: "date",
      journalEntries: "date",
      books: "id",
      transactions: "id, date, type",
      projects: "id, status",
      settings: "id",
      snapshots: "id, createdAt",
      meta: "key",
    });
  }
}

export const db = new FlowStateDB();

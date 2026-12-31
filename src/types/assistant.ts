import { LanguageCode, PlannerCategory, ThemeId } from "@/config/app";
import {
  AssistantPrivacyMode,
  GroceryAisle,
  PlannerDataPayload,
} from "@/types/planner";

export type { AssistantPrivacyMode, GroceryAisle, LanguageCode, PlannerCategory, ThemeId };

export type AssistantToolName =
  | "addTask"
  | "scheduleTimeBlock"
  | "toggleHabit"
  | "logWellness"
  | "logExpense"
  | "addGroceryItems"
  | "appendJournalEntry"
  | "updateBookProgress"
  | "addProjectMilestone"
  | "updateSettings";

export type AssistantToolCall =
  | {
      name: "addTask";
      args: {
        title: string;
        priority?: "low" | "medium" | "high" | 1 | 2 | 3;
        dueDate?: string;
        projectId?: string;
      };
    }
  | {
      name: "scheduleTimeBlock";
      args: {
        title: string;
        startTime: string;
        endTime?: string;
        category?: string;
      };
    }
  | {
      name: "toggleHabit";
      args: {
        habitName: string;
        status: boolean;
        targetDate?: string;
      };
    }
  | {
      name: "logWellness";
      args: {
        metric: "water" | "sleep" | "mood" | "energy";
        value: number;
        notes?: string;
      };
    }
  | {
      name: "logExpense";
      args: {
        amount: number;
        category: string;
        description: string;
        paymentMethod?: string;
      };
    }
  | {
      name: "addGroceryItems";
      args: {
        items: Array<{
          name: string;
          aisle: string;
          quantity?: string;
        }>;
      };
    }
  | {
      name: "appendJournalEntry";
      args: {
        content: string;
        promptTag?: string;
        sentimentScore?: number;
      };
    }
  | {
      name: "updateBookProgress";
      args: {
        bookId: string;
        currentPageRead: number;
      };
    }
  | {
      name: "addProjectMilestone";
      args: {
        projectId: string;
        title: string;
        dueDate?: string;
      };
    }
  | {
      name: "updateSettings";
      args: {
        theme?: ThemeId;
        language?: LanguageCode;
      };
    };

export interface FocalEntityContext {
  type: "project" | "book" | "goal";
  id: string;
  title: string;
  summary?: string;
}

export interface WorkspaceContextSnapshot {
  system_time: string;
  selected_date: string;
  today_metrics: {
    water_glasses: number;
    water_goal: number;
    sleep_hours: number;
    mood_avg: number;
    energy: number;
  };
  active_habits: Array<{
    id: string;
    name: string;
    completed: boolean;
    streak: number;
  }>;
  pending_tasks: Array<{
    id: string;
    title: string;
    priority: string;
    due: string;
  }>;
  books: Array<{
    id: string;
    title: string;
    progressPercent: number;
  }>;
  projects: Array<{
    id: string;
    title: string;
    status: string;
  }>;
  budget: {
    monthly_limit: number;
    spent_to_date: number;
    currency: string;
  };
  active_route: string;
  focused_entity?: FocalEntityContext;
}

export interface ExecutedMutation {
  store: string;
  key: string;
  summary: string;
}

export type ExecutionTier =
  | "tier1_offline"
  | "tier2_proxy"
  | "tier2_byok"
  | "tier2_local_fallback"
  | "unmatched_offline"
  | "error";

export interface AssistantBatchCard {
  id: string;
  tier: ExecutionTier;
  reply: string;
  mutations: ExecutedMutation[];
  previousPayload?: PlannerDataPayload;
  undoExpiresAt?: number;
  undone?: boolean;
  timestamp: string;
}

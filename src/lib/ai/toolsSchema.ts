import { WorkspaceContextSnapshot } from "@/types/assistant";

export interface ToolFunctionDeclaration {
  name: string;
  description: string;
  parameters: {
    type: "object";
    properties: Record<string, unknown>;
    required?: string[];
  };
}

/**
 * Strongly typed 10-action Gemini / OpenAPI function-calling declarations
 * mapped directly to flow_state's client-side IndexedDB stores.
 */
export const ASSISTANT_TOOL_DECLARATIONS: ToolFunctionDeclaration[] = [
  {
    name: "addTask",
    description: "Create a new task in the calendar/tasks store",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string", description: "Actionable task title" },
        priority: {
          type: "string",
          enum: ["high", "medium", "low"],
          description: "Task priority level",
        },
        dueDate: {
          type: "string",
          description: "Target date in YYYY-MM-DD format",
        },
        projectId: {
          type: "string",
          description: "Optional project ID to link this task to",
        },
      },
      required: ["title"],
    },
  },
  {
    name: "scheduleTimeBlock",
    description: "Add an event or focused work block to the daily schedule",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string", description: "Title of the block" },
        startTime: {
          type: "string",
          description: "24-hour time format, e.g. '16:00'",
        },
        endTime: {
          type: "string",
          description: "24-hour time format, e.g. '17:30'",
        },
        category: {
          type: "string",
          enum: ["Deep Work", "Wellness", "Meeting", "Routine", "Personal"],
        },
      },
      required: ["title", "startTime", "endTime"],
    },
  },
  {
    name: "toggleHabit",
    description: "Mark an active daily habit complete or incomplete",
    parameters: {
      type: "object",
      properties: {
        habitName: {
          type: "string",
          description: "Name or partial title of the habit",
        },
        status: {
          type: "boolean",
          description: "True to mark complete, false to undo",
        },
        targetDate: {
          type: "string",
          description: "Optional YYYY-MM-DD date (defaults to selected date)",
        },
      },
      required: ["habitName", "status"],
    },
  },
  {
    name: "logWellness",
    description:
      "Log daily wellness markers including water, sleep, mood, and energy",
    parameters: {
      type: "object",
      properties: {
        metric: {
          type: "string",
          enum: ["water", "sleep", "mood", "energy"],
        },
        value: {
          type: "number",
          description:
            "Glasses to add for water, total hours for sleep, scale 1-5 for mood and energy",
        },
        notes: {
          type: "string",
          description: "Optional contextual reflection",
        },
      },
      required: ["metric", "value"],
    },
  },
  {
    name: "logExpense",
    description: "Log an expense or purchase into the finance tracker",
    parameters: {
      type: "object",
      properties: {
        amount: { type: "number", description: "Monetary value spent" },
        category: {
          type: "string",
          enum: [
            "Food & Drink",
            "Transport",
            "Housing",
            "Entertainment",
            "Health",
            "Shopping",
            "Other",
          ],
        },
        description: {
          type: "string",
          description: "Brief description of the purchase",
        },
        paymentMethod: {
          type: "string",
          description: "Optional payment method note",
        },
      },
      required: ["amount", "category", "description"],
    },
  },
  {
    name: "addGroceryItems",
    description:
      "Add one or multiple ingredients or products to the grocery list",
    parameters: {
      type: "object",
      properties: {
        items: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              aisle: {
                type: "string",
                enum: [
                  "Produce",
                  "Dairy",
                  "Bakery",
                  "Pantry",
                  "Meat",
                  "Beverages",
                  "Household",
                  "Other",
                ],
              },
              quantity: {
                type: "string",
                description: "Optional quantity, e.g. '2 bunches' or '500g'",
              },
            },
            required: ["name", "aisle"],
          },
        },
      },
      required: ["items"],
    },
  },
  {
    name: "appendJournalEntry",
    description: "Append a reflection or quick note into the daily journal",
    parameters: {
      type: "object",
      properties: {
        content: { type: "string", description: "Journal reflection text" },
        promptTag: { type: "string", description: "Optional prompt label" },
        sentimentScore: {
          type: "number",
          description: "Optional sentiment score 1-5",
        },
      },
      required: ["content"],
    },
  },
  {
    name: "updateBookProgress",
    description:
      "Update reading progress percentage or page count for a book on Bookshelf",
    parameters: {
      type: "object",
      properties: {
        bookId: {
          type: "string",
          description: "Book ID or title from context",
        },
        currentPageRead: {
          type: "number",
          description: "Progress increment or target percentage (0-100)",
        },
      },
      required: ["bookId", "currentPageRead"],
    },
  },
  {
    name: "addProjectMilestone",
    description: "Add a deliverable milestone inside an active project",
    parameters: {
      type: "object",
      properties: {
        projectId: {
          type: "string",
          description: "Project ID or title from context",
        },
        title: { type: "string", description: "Milestone title" },
        dueDate: {
          type: "string",
          description: "Target date (YYYY-MM-DD)",
        },
      },
      required: ["projectId", "title"],
    },
  },
  {
    name: "updateSettings",
    description: "Switch planner visual theme or UI language",
    parameters: {
      type: "object",
      properties: {
        theme: {
          type: "string",
          enum: ["midnight", "forest", "lavender", "rose", "paper", "charcoal"],
        },
        language: {
          type: "string",
          enum: ["en", "hi", "es"],
        },
      },
    },
  },
];

export function buildAssistantSystemPrompt(
  snapshot: WorkspaceContextSnapshot
): string {
  return [
    "You are the flow_state Executive Assistant, an intelligent co-pilot for a calm, offline-first personal operating system.",
    "Your goal is to organize the user's workspace, habits, wellness, and finances with minimal friction.",
    "GUIDELINES:",
    "1. Always prefer executing structured tool calls over writing lengthy explanations.",
    "2. If the user's intent spans multiple domains, emit all appropriate tool calls simultaneously in one turn.",
    "3. Be concise, grounded, warm, and intentional. Embody the calm, focused philosophy of flow_state.",
    "4. When planning schedules, consult the user's logged sleep and energy levels: if sleep < 6h or energy <= 2, recommend lighter workloads, push heavy blocks later, and suggest a 5-minute 4-4-6 Breathing break.",
    "5. Never invent or hallucinate financial transactions or habit records; only act on provided context.",
    "CURRENT WORKSPACE CONTEXT:",
    JSON.stringify(snapshot),
  ].join("\n");
}

import { NavRouteId } from "@/config/app";
import { guessCategory, guessGroceryAisle, parseWhen } from "@/lib/assistant";
import { formatToolbarDate } from "@/lib/date";
import { PlannerStoreState } from "@/store/createPlannerSlice";
import { AssistantToolCall, WorkspaceContextSnapshot } from "@/types/assistant";

export interface Tier1Match {
  toolCalls: AssistantToolCall[];
  instantReply?: string;
  focusMinutes?: number;
  navigateTo?: NavRouteId;
}

function isCompoundSentence(text: string): boolean {
  const commaCount = (text.match(/,/g) ?? []).length;
  const hasConjunction = /\b(and|then|also)\b/i.test(text);
  const clauseMarkers =
    (
      text.match(
        /\b(spent|paid|buy|schedule|move|finished|drank|read|break down|energy|mood|note:)\b/gi
      ) ?? []
    ).length;
  return commaCount >= 1 || (hasConjunction && clauseMarkers >= 2) || clauseMarkers >= 2;
}

/**
 * Tier 1 zero-latency offline deterministic parser (< 5ms, zero network).
 * Handles crisp single imperatives; leaves compound/conversational prompts for Tier 2.
 */
export function parseDeterministicCommand(
  raw: string,
  planner: PlannerStoreState
): Tier1Match | null {
  const text = raw.trim();
  if (!text) return null;
  const lower = text.toLowerCase();

  // Read-only Help
  if (/^(help|\?|commands)$/i.test(lower)) {
    return {
      toolCalls: [],
      instantReply: [
        "Tier 1 Offline Commands (zero latency):",
        '• "mood 5" or "energy 80"',
        '• "drank 2 glasses" / "water 3"',
        '• "focus 25" / "start timer"',
        '• "spent 250 on coffee"',
        '• "buy oat milk" / "add to groceries spinach"',
        '• "add task review architecture at 5pm"',
        '• "note: finish chapter 4"',
        '• "done evening walk"',
        '• "plan my day" / "what\'s left today?"',
      ].join("\n"),
    };
  }

  // Compound or project-context queries delegate to Tier 2 unless pure single command
  if (isCompoundSentence(text)) {
    return null;
  }

  // Conversational / AI breakdown queries -> Tier 2
  if (
    /^(break|suggest|why|how|correlate|analyze|draft|create a meal plan|adapt)/i.test(
      lower
    )
  ) {
    return null;
  }

  // Summary / Status check
  if (/^(plan my day|what'?s left\??|what'?s left today\??|summary|status)$/i.test(lower)) {
    const todayTasks = planner.tasks.filter(
      (t) => t.date === planner.selectedDate
    );
    const pending = todayTasks.filter((t) => !t.completed);
    const activeHabits = planner.habits.filter((h) => !h.archived);
    const doneHabitIds =
      planner.habitLogs.find((l) => l.date === planner.selectedDate)
        ?.completedHabitIds ?? [];
    const todayBlocks = (planner.scheduleBlocks ?? []).filter(
      (b) => b.date === planner.selectedDate && !b.completed
    );
    const w = planner.wellnessDays.find((d) => d.date === planner.selectedDate);
    const lowEnergy = (w?.sleepHours ?? 7.5) < 6 || (w?.energyPercent ?? 75) <= 40;

    return {
      toolCalls: [],
      instantReply: [
        `Summary for ${formatToolbarDate(planner.selectedDate)}:`,
        `• Habits: ${doneHabitIds.length}/${activeHabits.length} done`,
        pending.length > 0
          ? `• Pending tasks (${pending.length}): ${pending
              .map((t) => (t.time ? `${t.time} ${t.title}` : t.title))
              .join(", ")}`
          : "• All scheduled tasks completed!",
        todayBlocks.length > 0
          ? `• Next time block: ${todayBlocks[0].time} ${todayBlocks[0].title}`
          : "• No pending schedule blocks.",
        ...(lowEnergy
          ? [
              "• Energy tip: Sleep/energy is low — consider a 5-min 4-4-6 Breathe break before deep work.",
            ]
          : []),
      ].join("\n"),
    };
  }

  // Complete task: "done evening walk"
  const doneMatch = text.match(/^(?:done|complete|finish)\s+(.+)$/i);
  if (doneMatch) {
    const query = doneMatch[1].trim().toLowerCase();
    const target = planner.tasks.find(
      (t) => !t.completed && t.title.toLowerCase().includes(query)
    );
    if (target) {
      planner.toggleTask(target.id);
      return {
        toolCalls: [],
        instantReply: `Checked off task "${target.title}".`,
      };
    }
    return {
      toolCalls: [],
      instantReply: `Could not find an open task matching "${doneMatch[1].trim()}".`,
    };
  }

  // Water: "drank 2 glasses of water" or "water 3"
  const waterMatch = text.match(
    /^(?:drank|water|drink)\s+(\d+)\s*(?:glass(?:es)?(?:\s+of\s+water)?)?$/i
  );
  if (waterMatch) {
    const val = Number(waterMatch[1]);
    if (Number.isFinite(val) && val > 0) {
      return {
        toolCalls: [{ name: "logWellness", args: { metric: "water", value: val } }],
      };
    }
  }

  // Mood 1-5
  const moodMatch = text.match(/^mood\s+([1-5])$/i);
  if (moodMatch) {
    return {
      toolCalls: [
        {
          name: "logWellness",
          args: { metric: "mood", value: Number(moodMatch[1]) },
        },
      ],
    };
  }

  // Energy 1-5 or 0-100
  const energyMatch = text.match(/^energy\s+(\d{1,3})$/i);
  if (energyMatch) {
    return {
      toolCalls: [
        {
          name: "logWellness",
          args: { metric: "energy", value: Number(energyMatch[1]) },
        },
      ],
    };
  }

  // Focus timer: "focus 25", "start focus 25", "timer"
  const focusMatch = text.match(
    /^(?:start\s+)?(?:focus|pomodoro|timer)(?:\s+(\d{1,3}))?$/i
  );
  if (focusMatch) {
    const mins = Math.max(
      5,
      Math.min(120, Number(focusMatch[1] ?? "25") || 25)
    );
    return {
      toolCalls: [],
      focusMinutes: mins,
      navigateTo: "overview",
      instantReply: `Started a ${mins}-minute Pomodoro focus session on Overview.`,
    };
  }

  // Expense: "spent 250 on coffee"
  const spentMatch = text.match(
    /^(?:spent|paid|expense)\s+(?:₹|\$|€|£)?(\d+(?:\.\d+)?)\s*(?:on|for)?\s+(.+)$/i
  );
  if (spentMatch) {
    const amount = Number(spentMatch[1]);
    const desc = spentMatch[2].trim();
    if (Number.isFinite(amount) && amount > 0 && desc) {
      const cat = /coffee|lunch|dinner|groceries|food|oat|smoothie/i.test(desc)
        ? "Food & Drink"
        : /cab|bus|train|uber|commute|fuel/i.test(desc)
        ? "Transport"
        : "Other";
      return {
        toolCalls: [
          {
            name: "logExpense",
            args: { amount, category: cat, description: desc },
          },
        ],
      };
    }
  }

  // Grocery: "buy oat milk", "add to groceries spinach"
  const groceryMatch = text.match(
    /^(?:buy|groceries?:?|add to groceries)\s+(.+)$/i
  );
  if (groceryMatch) {
    const name = groceryMatch[1].trim();
    return {
      toolCalls: [
        {
          name: "addGroceryItems",
          args: {
            items: [{ name, aisle: guessGroceryAisle(name) }],
          },
        },
      ],
    };
  }

  // Quick journal / note: "note: ..."
  const noteMatch = text.match(/^note\s*[:\-]\s*(.+)$/i);
  if (noteMatch) {
    return {
      toolCalls: [
        {
          name: "appendJournalEntry",
          args: { content: noteMatch[1].trim(), promptTag: "Quick note" },
        },
      ],
    };
  }

  // Explicit task creation: "add task ..." / "remind me to ..." / "meeting ..."
  const taskMatch = text.match(
    /^(?:add task|task|remind me to|remind me|meeting)\s+(.+)$/i
  );
  if (taskMatch) {
    const { date, time, cleanedText } = parseWhen(
      taskMatch[1].trim(),
      planner.selectedDate
    );
    const title = cleanedText || taskMatch[1].trim();
    return {
      toolCalls: [
        {
          name: "addTask",
          args: {
            title: title[0].toUpperCase() + title.slice(1),
            dueDate: date,
            priority: time ? "high" : "medium",
          },
        },
      ],
    };
  }

  return null;
}

/**
 * Deterministic multi-intent / focal-context parser used when Privacy Proxy is
 * running without a configured GEMINI_API_KEY env var.
 */
export function parseCompoundFallback(
  raw: string,
  snapshot: WorkspaceContextSnapshot
): { toolCalls: AssistantToolCall[]; reply: string } {
  const toolCalls: AssistantToolCall[] = [];
  const clauses = raw
    .split(/(?:\band\b|,|;)/i)
    .map((c) => c.trim())
    .filter(Boolean);

  // Check focal project milestone breakdown request
  const milestoneBreakMatch = raw.match(
    /break\s+(?:this|it|project)?\s*(?:down)?\s*(?:into)?\s*(\d+)?\s*milestones?/i
  );
  if (milestoneBreakMatch && snapshot.focused_entity?.type === "project") {
    const count = Math.max(
      2,
      Math.min(5, Number(milestoneBreakMatch[1] ?? "4") || 4)
    );
    const baseTitles = [
      `Define scope for ${snapshot.focused_entity.title}`,
      "Draft core implementation",
      "Run verification & polish",
      "Finalize & ship review",
      "Retrospective notes",
    ].slice(0, count);
    for (const msTitle of baseTitles) {
      toolCalls.push({
        name: "addProjectMilestone",
        args: {
          projectId: snapshot.focused_entity.id,
          title: msTitle,
          dueDate: snapshot.selected_date,
        },
      });
    }
    return {
      toolCalls,
      reply: `Broke "${snapshot.focused_entity.title}" into ${baseTitles.length} milestones.`,
    };
  }

  // Energy-aware schedule planning
  if (
    /\b(plan|schedule|reschedule|overwhelmed|tired)\b/i.test(raw) &&
    (snapshot.today_metrics.sleep_hours < 6 || snapshot.today_metrics.energy <= 2)
  ) {
    toolCalls.push({
      name: "scheduleTimeBlock",
      args: {
        title: "5-min 4-4-6 Breathing reset",
        startTime: "14:00",
        endTime: "14:15",
        category: "Wellness",
      },
    });
    toolCalls.push({
      name: "scheduleTimeBlock",
      args: {
        title: "Lighter deep work sprint",
        startTime: "16:00",
        endTime: "17:00",
        category: "Deep Work",
      },
    });
    return {
      toolCalls,
      reply: `Noticed ${snapshot.today_metrics.sleep_hours}h sleep & ${snapshot.today_metrics.energy}/5 energy — scheduled a 4-4-6 Breathing break first and shifted deep work to 16:00.`,
    };
  }

  for (const clause of clauses) {
    const lower = clause.toLowerCase();

    // Workout / run / walk / yoga -> energy + habit/block
    if (/\b(finished|completed|did)\b.*\b(run|workout|walk|yoga|gym)\b/i.test(lower)) {
      toolCalls.push({
        name: "logWellness",
        args: { metric: "energy", value: 4, notes: clause },
      });
      continue;
    }

    // Expense clause
    const spent = clause.match(
      /(?:spent|paid|expense)\s+(?:₹|\$|€|£)?(\d+(?:\.\d+)?)\s*(?:on|for)?\s+(.+)/i
    );
    if (spent) {
      const amount = Number(spent[1]);
      const description = spent[2].trim();
      const cat = /coffee|smoothie|lunch|dinner|food|grocer/i.test(description)
        ? "Food & Drink"
        : /cab|uber|bus|train|transport/i.test(description)
        ? "Transport"
        : "Other";
      toolCalls.push({
        name: "logExpense",
        args: { amount, category: cat, description },
      });
      continue;
    }

    // Schedule/move time block clause
    const moveOrSched = clause.match(
      /(?:move|schedule|block)\s+(?:my\s+)?(.+?)\s+(?:to|at)\s+(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)/i
    );
    if (moveOrSched) {
      const parsed = parseWhen(
        `at ${moveOrSched[2]}`,
        snapshot.selected_date
      );
      const startTime = parsed.time || "16:00";
      const [hh, mm] = startTime.split(":").map(Number);
      const endH = String((hh + 1) % 24).padStart(2, "0");
      const title =
        moveOrSched[1].trim()[0].toUpperCase() + moveOrSched[1].trim().slice(1);
      toolCalls.push({
        name: "scheduleTimeBlock",
        args: {
          title,
          startTime,
          endTime: `${endH}:${String(mm || 0).padStart(2, "0")}`,
          category:
            guessCategory(title) === "work" ? "Deep Work" : "Personal",
        },
      });
      continue;
    }

    // Grocery clause
    const buy = clause.match(/^(?:buy|get|need|add)\s+(.+)$/i);
    if (buy) {
      const name = buy[1].trim();
      toolCalls.push({
        name: "addGroceryItems",
        args: {
          items: [{ name, aisle: guessGroceryAisle(name) }],
        },
      });
      continue;
    }

    // Water clause
    const water = clause.match(/drank\s+(\d+)\s+glass/i);
    if (water) {
      toolCalls.push({
        name: "logWellness",
        args: { metric: "water", value: Number(water[1]) },
      });
      continue;
    }
  }

  if (toolCalls.length > 0) {
    return {
      toolCalls,
      reply: `Executed ${toolCalls.length} structured action${
        toolCalls.length === 1 ? "" : "s"
      } from your request.`,
    };
  }

  // Fallback: single task creation
  const { date, time, cleanedText } = parseWhen(raw, snapshot.selected_date);
  const title = cleanedText || raw.trim();
  return {
    toolCalls: [
      {
        name: "addTask",
        args: {
          title: title[0].toUpperCase() + title.slice(1),
          dueDate: date,
          priority: time ? "high" : "medium",
        },
      },
    ],
    reply: `Added "${title}" to your planner (${date}).`,
  };
}

"use client";

import { useState } from "react";
import { Bot, Send, ShieldCheck, Trash2 } from "lucide-react";
import { CATEGORY_LABELS, NavRouteId } from "@/config/app";
import {
  guessCategory,
  guessGroceryAisle,
  parseWhen,
} from "@/lib/assistant";
import { playChime } from "@/lib/audio";
import { formatToolbarDate } from "@/lib/date";
import { formatCurrency } from "@/lib/finance";
import { useActivePlanner } from "@/store/PlannerContext";
import { MoodLevel } from "@/types/planner";

interface AssistantViewProps {
  onNavigate?: (route: NavRouteId) => void;
  onStartFocusMinutes?: (minutes: number) => void;
}

const PROMPT_CHIPS = [
  "Plan my day",
  "What's left today?",
  "Remind me to drink water at 4pm",
  "Spent 250 on coffee",
  "Buy oat milk",
  "Mood 5",
  "Start focus 25",
  "Help",
];

export function AssistantView({
  onNavigate,
  onStartFocusMinutes,
}: AssistantViewProps) {
  const planner = useActivePlanner();
  const [input, setInput] = useState("");

  const messages = planner.assistantMessages ?? [];

  const handleCommand = (rawCommand: string) => {
    const text = rawCommand.trim();
    if (!text) return;

    planner.appendAssistantMessage("user", text);
    setInput("");

    const reply = executeOfflineCommand(text);
    planner.appendAssistantMessage("assistant", reply);
  };

  const executeOfflineCommand = (text: string): string => {
    const lower = text.toLowerCase();

    // 1. Help
    if (/^(help|\?|commands)$/i.test(lower)) {
      return [
        "Try natural offline commands like:",
        '• "add task review architecture at 5pm"',
        '• "meeting tomorrow at 10am"',
        '• "spent 45 on groceries"',
        '• "buy oat milk" / "add to groceries spinach"',
        '• "note: finish reading chapter 4"',
        '• "drank 2 glasses of water"',
        '• "mood 5" or "energy 80"',
        '• "focus 25" / "start timer"',
        '• "done evening walk"',
        '• "plan my day" / "what\'s left today?"',
      ].join("\n");
    }

    // 2. Plan / Status
    if (/\b(plan my day|what'?s left|summary|status)\b/i.test(lower)) {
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

      return [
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
      ].join("\n");
    }

    // 3. Complete task: "done review draft"
    const doneMatch = text.match(/^(?:done|complete|finish)\s+(.+)$/i);
    if (doneMatch) {
      const query = doneMatch[1].trim().toLowerCase();
      const target = planner.tasks.find(
        (t) => !t.completed && t.title.toLowerCase().includes(query)
      );
      if (target) {
        planner.toggleTask(target.id);
        return `Checked off task "${target.title}".`;
      }
      return `Could not find an open task matching "${doneMatch[1].trim()}".`;
    }

    // 4. Water logging: "drank 2 glasses of water" or "water 3"
    const waterMatch = text.match(
      /(?:drank|water|drink)\s+(\d+)\s*(?:glass(?:es)?(?:\s+of\s+water)?)?/i
    );
    if (waterMatch && !/\bremind me\b/i.test(lower)) {
      const delta = Number(waterMatch[1]);
      if (Number.isFinite(delta) && delta > 0) {
        const current =
          planner.wellnessDays.find((d) => d.date === planner.selectedDate)
            ?.waterGlasses ?? 0;
        const next = Math.min(20, current + delta);
        planner.setWaterGlasses(planner.selectedDate, next);
        return `Logged +${delta} glass${delta === 1 ? "" : "es"} of water (${next} / ${planner.settings.dailyWaterGoal} today).`;
      }
    }

    // 5. Mood & Energy updates
    const moodMatch = text.match(/\bmood\s+([1-5])\b/i);
    if (moodMatch) {
      const level = Number(moodMatch[1]) as MoodLevel;
      planner.setMood(planner.selectedDate, level);
      return `Updated today's mood to ${level}/5.`;
    }
    const energyMatch = text.match(/\benergy\s+(\d{1,3})\b/i);
    if (energyMatch) {
      const raw = Number(energyMatch[1]);
      const pct = raw <= 5 ? raw * 20 : Math.min(100, raw);
      planner.setEnergyPercent(planner.selectedDate, pct);
      return `Updated today's energy level to ${pct}%.`;
    }

    // 6. Focus Pomodoro timer
    const focusMatch = text.match(
      /\b(?:focus|pomodoro|start timer|timer)\s*(\d{1,3})?\b/i
    );
    if (focusMatch && !/\btask\b/i.test(lower)) {
      const mins = Math.max(
        5,
        Math.min(120, Number(focusMatch[1] ?? "25") || 25)
      );
      playChime();
      if (onStartFocusMinutes) {
        onStartFocusMinutes(mins);
        onNavigate?.("overview");
      }
      return `Started a ${mins}-minute Pomodoro focus session on Overview.`;
    }

    // 7. Expense logging: "spent 45 on groceries"
    const spentMatch = text.match(
      /^(?:spent|paid|expense)\s+(\d+(?:\.\d+)?)\s*(?:on|for)?\s*(.+)$/i
    );
    if (spentMatch) {
      const amount = Number(spentMatch[1]);
      const title = spentMatch[2].trim();
      if (Number.isFinite(amount) && amount > 0 && title) {
        const catMap: Record<string, string> = {
          work: "Work",
          fitness: "Health",
          self: "Health",
          home: "Home",
          personal: "Food",
        };
        const guessed = catMap[guessCategory(title)] ?? "Other";
        planner.addTransaction({
          title: title[0].toUpperCase() + title.slice(1),
          date: planner.selectedDate,
          type: "expense",
          category: /coffee|lunch|dinner|groceries|food|oat/i.test(title)
            ? "Food"
            : /cab|bus|train|uber|commute|fuel/i.test(title)
            ? "Travel"
            : guessed,
          amount,
        });
        return `Logged expense ${formatCurrency(amount, planner.settings.currencySymbol)} for "${title}" on ${formatToolbarDate(planner.selectedDate)}.`;
      }
    }

    // 8. Groceries: "buy oat milk", "add to groceries spinach"
    const groceryMatch = text.match(
      /^(?:buy|groceries?:?|add to groceries)\s+(.+)$/i
    );
    if (groceryMatch) {
      const itemName = groceryMatch[1].trim();
      const cleanName = itemName[0].toUpperCase() + itemName.slice(1);
      const aisle = guessGroceryAisle(itemName);
      planner.addGrocery({
        name: cleanName,
        qty: "1",
        category: aisle,
        done: false,
      });
      return `Added "${cleanName}" to Groceries under ${aisle}.`;
    }

    // 9. Quick note: "note: ..."
    const noteMatch = text.match(/^note\s*[:\-]\s*(.+)$/i);
    if (noteMatch) {
      const content = noteMatch[1].trim();
      const title = content.length > 36 ? `${content.slice(0, 36)}…` : content;
      planner.addNote(title, content);
      return `Saved quick note "${title}" in Journal & Notes.`;
    }

    // 10 & 11. Calendar meeting / task / fallback task creation
    const taskPrefix = text.match(
      /^(?:add task|task|remind me to|remind me|schedule|meeting)\s+(.+)$/i
    );
    const body = taskPrefix ? taskPrefix[1].trim() : text;
    const { date, time, cleanedText } = parseWhen(body, planner.selectedDate);
    const finalTitle = cleanedText || body;
    const category = guessCategory(finalTitle);
    const formatted =
      finalTitle[0].toUpperCase() + finalTitle.slice(1);

    planner.addTask({
      title: formatted,
      date,
      time,
      completed: false,
      category,
      priority: 2,
    });

    const whenLabel = `${formatToolbarDate(date)}${time ? ` at ${time}` : ""}`;
    return `Added "${formatted}" for ${whenLabel} under ${CATEGORY_LABELS[category]}.`;
  };

  return (
    <div className="mx-auto max-w-4xl p-4 md:p-6">
      <section className="flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 md:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-[var(--accent-soft)]" />
              <h2 className="font-heading text-2xl text-[var(--text-primary)]">
                Offline Assistant
              </h2>
            </div>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--status-success)]" />
              <span>
                Simple built-in commands. Nothing leaves this device.
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => planner.clearAssistantMessages()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-white/5 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-white/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear chat
          </button>
        </div>

        {/* Message Thread */}
        <div className="mb-4 max-h-[420px] min-h-[260px] space-y-2.5 overflow-y-auto pr-1">
          {messages.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                    isUser
                      ? "bg-[var(--accent-primary)] font-medium text-white"
                      : "border border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-primary)]"
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            );
          })}
        </div>

        {/* Quick Command Chips */}
        <div className="mb-3 flex flex-wrap gap-1.5">
          {PROMPT_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => handleCommand(chip)}
              className="rounded-full border border-[var(--border-subtle)] bg-white/5 px-3 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-soft)]/50 hover:bg-white/10 hover:text-[var(--text-primary)]"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Command Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleCommand(input);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='Try: "add task call mom at 6pm" or "spent 120 on lunch"'
            aria-label="Enter an offline planner command"
            className="flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-input)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
          >
            <Send className="h-3.5 w-3.5" />
            Send
          </button>
        </form>
      </section>
    </div>
  );
}

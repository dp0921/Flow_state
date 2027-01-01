import { addDays, format, parse, isValid } from "date-fns";
import { PlannerDataPayload } from "@/types/planner";

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function foldIcsLine(line: string): string {
  if (line.length <= 74) return line;
  const parts: string[] = [];
  let i = 0;
  while (i < line.length) {
    const chunkLen = i === 0 ? 74 : 73;
    const chunk = line.slice(i, i + chunkLen);
    parts.push(i === 0 ? chunk : ` ${chunk}`);
    i += chunkLen;
  }
  return parts.join("\r\n");
}

function formatIcsDateCompact(dateKey: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  return dateKey.replace(/-/g, "");
}

function formatIcsDateTimeRange(
  dateKey: string,
  timeStr: string,
  durationMinutes: number
): { dtStart: string; dtEnd: string } | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
  if (!match) return null;
  const baseDate = parse(`${dateKey} ${match[1].padStart(2, "0")}:${match[2]}`, "yyyy-MM-dd HH:mm", new Date());
  if (!isValid(baseDate)) return null;
  const endDate = new Date(baseDate.getTime() + durationMinutes * 60_000);
  return {
    dtStart: format(baseDate, "yyyyMMdd'T'HHmmss"),
    dtEnd: format(endDate, "yyyyMMdd'T'HHmmss"),
  };
}

function parseFlexibleTargetDate(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  for (const fmt of ["d MMM yyyy", "dd MMM yyyy", "MMM d, yyyy", "MMMM d, yyyy"]) {
    const parsed = parse(trimmed, fmt, new Date());
    if (isValid(parsed)) {
      return format(parsed, "yyyy-MM-dd");
    }
  }
  return null;
}

export interface BuildIcsOptions {
  includeCompleted?: boolean;
  includeTasks?: boolean;
  includeScheduleBlocks?: boolean;
  includeGoals?: boolean;
  calendarName?: string;
}

/**
 * Compile PlannerDataPayload items into a standards-compliant RFC 5545 `.ics`
 * calendar string readable by macOS Calendar (`Calendar.app`) and iOS.
 */
export function buildIcsCalendar(
  payload: PlannerDataPayload,
  options: BuildIcsOptions = {}
): string {
  const {
    includeCompleted = true,
    includeTasks = true,
    includeScheduleBlocks = true,
    includeGoals = true,
    calendarName = "flow_state Planner",
  } = options;

  const dtStamp = format(new Date(), "yyyyMMdd'T'HHmmss'Z'");
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//flow_state//Personal OS Calendar//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(calendarName)}`,
    "X-PUBLISHED-TTL:PT15M",
    "REFRESH-INTERVAL;VALUE=DURATION:PT15M",
  ];

  if (includeTasks) {
    for (const task of payload.tasks ?? []) {
      if (!includeCompleted && task.completed) continue;
      const compactDate = formatIcsDateCompact(task.date);
      if (!compactDate) continue;

      const summary = `${task.completed ? "✓ " : ""}${task.title}`;
      const categoryLabel = task.category ?? "personal";
      const descParts = [
        `Category: ${categoryLabel}`,
        task.topThree ? "Top 3 Priority" : null,
        `Status: ${task.completed ? "Completed" : "Open"}`,
      ].filter(Boolean);

      lines.push("BEGIN:VEVENT");
      lines.push(`UID:task-${task.id}@flow-state.app`);
      lines.push(`DTSTAMP:${dtStamp}`);

      const range = task.time
        ? formatIcsDateTimeRange(task.date, task.time, 30)
        : null;
      if (range) {
        lines.push(`DTSTART:${range.dtStart}`);
        lines.push(`DTEND:${range.dtEnd}`);
      } else {
        const nextDate = format(
          addDays(parse(task.date, "yyyy-MM-dd", new Date()), 1),
          "yyyyMMdd"
        );
        lines.push(`DTSTART;VALUE=DATE:${compactDate}`);
        lines.push(`DTEND;VALUE=DATE:${nextDate}`);
      }

      lines.push(`SUMMARY:${escapeIcsText(summary)}`);
      lines.push(`DESCRIPTION:${escapeIcsText(descParts.join(" · "))}`);
      lines.push(`CATEGORIES:${escapeIcsText(categoryLabel)}`);
      lines.push(`STATUS:${task.completed ? "COMPLETED" : "CONFIRMED"}`);

      if (!task.completed && range) {
        lines.push("BEGIN:VALARM");
        lines.push("TRIGGER:-PT15M");
        lines.push("ACTION:DISPLAY");
        lines.push(`DESCRIPTION:${escapeIcsText(task.title)}`);
        lines.push("END:VALARM");
      }

      lines.push("END:VEVENT");
    }
  }

  if (includeScheduleBlocks) {
    for (const block of payload.scheduleBlocks ?? []) {
      if (!includeCompleted && block.completed) continue;
      const compactDate = formatIcsDateCompact(block.date);
      if (!compactDate) continue;

      const range = formatIcsDateTimeRange(block.date, block.time, 60);
      if (!range) continue;

      lines.push("BEGIN:VEVENT");
      lines.push(`UID:block-${block.id}@flow-state.app`);
      lines.push(`DTSTAMP:${dtStamp}`);
      lines.push(`DTSTART:${range.dtStart}`);
      lines.push(`DTEND:${range.dtEnd}`);
      lines.push(
        `SUMMARY:${escapeIcsText(`${block.completed ? "✓ " : "⏱ "}${block.title}`)}`
      );
      lines.push(
        `DESCRIPTION:${escapeIcsText(`Time block · Category: ${block.category}`)}`
      );
      lines.push(`CATEGORIES:${escapeIcsText(block.category)}`);
      lines.push("END:VEVENT");
    }
  }

  if (includeGoals) {
    for (const goal of payload.goals ?? []) {
      const targetIso = parseFlexibleTargetDate(goal.targetDate);
      if (!targetIso) continue;
      const compactDate = formatIcsDateCompact(targetIso);
      if (!compactDate) continue;
      const nextDate = format(
        addDays(parse(targetIso, "yyyy-MM-dd", new Date()), 1),
        "yyyyMMdd"
      );

      lines.push("BEGIN:VEVENT");
      lines.push(`UID:goal-${goal.id}@flow-state.app`);
      lines.push(`DTSTAMP:${dtStamp}`);
      lines.push(`DTSTART;VALUE=DATE:${compactDate}`);
      lines.push(`DTEND;VALUE=DATE:${nextDate}`);
      lines.push(`SUMMARY:${escapeIcsText(`🎯 Goal: ${goal.title}`)}`);
      lines.push(
        `DESCRIPTION:${escapeIcsText(
          `Progress: ${goal.progress}%${goal.notes ? ` · ${goal.notes}` : ""}`
        )}`
      );
      lines.push("CATEGORIES:Goal");
      lines.push("END:VEVENT");
    }
  }

  lines.push("END:VCALENDAR");

  return `${lines.map(foldIcsLine).join("\r\n")}\r\n`;
}

/**
 * Trigger an immediate `.ics` download that opens in macOS Calendar.app.
 */
export function downloadIcsFile(
  icsContent: string,
  filename = "flow-state-calendar.ics"
): void {
  const blob = new Blob([icsContent], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

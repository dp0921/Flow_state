import { PlannerCategory } from "@/config/app";
import { shiftDateKey, toLocalDateKey } from "@/lib/date";
import { GroceryAisle } from "@/types/planner";

const WEEKDAY_INDEX: Record<string, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

const MONTH_INDEX: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

export interface ParsedWhen {
  date: string;
  time?: string;
  cleanedText: string;
}

/**
 * Offline temporal parser (when(s) from the PDF spec).
 * Extracts relative dates, month/day pairs, and 12h/24h times.
 */
export function parseWhen(input: string, baseDateKey: string): ParsedWhen {
  let working = input.trim();
  let date = baseDateKey;
  let time: string | undefined;

  if (/\bday after tomorrow\b/i.test(working)) {
    date = shiftDateKey(baseDateKey, 2);
    working = working.replace(/\bday after tomorrow\b/gi, "");
  } else if (/\btomorrow\b/i.test(working)) {
    date = shiftDateKey(baseDateKey, 1);
    working = working.replace(/\btomorrow\b/gi, "");
  } else if (/\btoday\b/i.test(working)) {
    date = baseDateKey;
    working = working.replace(/\btoday\b/gi, "");
  }

  const inDays = working.match(/\bin\s+(\d+)\s+days?\b/i);
  if (inDays) {
    const n = Number(inDays[1]);
    if (Number.isFinite(n)) {
      date = shiftDateKey(baseDateKey, n);
    }
    working = working.replace(inDays[0], "");
  }

  const nextDay = working.match(
    /\bnext\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i
  );
  if (nextDay) {
    const targetDay = WEEKDAY_INDEX[nextDay[1].toLowerCase()];
    const base = new Date(`${baseDateKey}T12:00:00`);
    const currentDay = base.getDay();
    let delta = (targetDay - currentDay + 7) % 7;
    if (delta === 0) delta = 7;
    date = shiftDateKey(baseDateKey, delta);
    working = working.replace(nextDay[0], "");
  }

  const dayMonthMatch = working.match(
    /\b(\d{1,2})\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i
  );
  const monthDayMatch = working.match(
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})\b/i
  );

  if (dayMonthMatch) {
    const year = Number(baseDateKey.slice(0, 4));
    const day = Number(dayMonthMatch[1]);
    const month = MONTH_INDEX[dayMonthMatch[2].toLowerCase()];
    if (month !== undefined && day >= 1 && day <= 31) {
      date = toLocalDateKey(new Date(year, month, day, 12, 0, 0));
      working = working.replace(dayMonthMatch[0], "");
    }
  } else if (monthDayMatch) {
    const year = Number(baseDateKey.slice(0, 4));
    const month = MONTH_INDEX[monthDayMatch[1].toLowerCase()];
    const day = Number(monthDayMatch[2]);
    if (month !== undefined && day >= 1 && day <= 31) {
      date = toLocalDateKey(new Date(year, month, day, 12, 0, 0));
      working = working.replace(monthDayMatch[0], "");
    }
  }

  // Time: "at 5pm", "at 16:30", "4:30 pm", "noon"
  if (/\b(?:at\s+)?noon\b/i.test(working)) {
    time = "12:00";
    working = working.replace(/\b(?:at\s+)?noon\b/gi, "");
  } else {
    const t12 = working.match(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
    const t24 = working.match(/\b(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)\b/i);
    if (t12) {
      let hr = Number(t12[1]);
      const min = Number(t12[2] ?? "0");
      const mer = t12[3].toLowerCase();
      if (mer === "pm" && hr < 12) hr += 12;
      if (mer === "am" && hr === 12) hr = 0;
      time = `${String(hr).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
      working = working.replace(t12[0], "");
    } else if (t24) {
      const hr = Number(t24[1]);
      const min = Number(t24[2]);
      time = `${String(hr).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
      working = working.replace(t24[0], "");
    }
  }

  const cleanedText = working
    .replace(/\s+(?:on|at|for)\s*$/i, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  return { date, time, cleanedText };
}

/**
 * Semantic category auto-assignment (`guess(s)` from the PDF blueprint).
 */
export function guessCategory(text: string): PlannerCategory {
  const s = text.toLowerCase();
  if (
    /\b(client|meeting|sync|review|slide|deck|email|invoice|deploy|code|sprint|report|project|work|call)\b/.test(
      s
    )
  ) {
    return "work";
  }
  if (
    /\b(yoga|run|walk|gym|workout|pilates|stretch|steps|swim|cycle|fitness|exercise)\b/.test(
      s
    )
  ) {
    return "fitness";
  }
  if (
    /\b(water|meditate|journal|read|sleep|skincare|tea|rest|breathe|self|therapy)\b/.test(
      s
    )
  ) {
    return "self";
  }
  if (
    /\b(clean|laundry|groceries|cook|dishes|cleanse|tidy|bill|rent|utility|home|plant)\b/.test(
      s
    )
  ) {
    return "home";
  }
  return "personal";
}

/**
 * Grocery aisle classifier (`gGuess(s)` from the PDF blueprint).
 */
export function guessGroceryAisle(text: string): GroceryAisle {
  const s = text.toLowerCase();
  if (
    /\b(apples?|bananas?|spinach|tomato(?:es)?|avocados?|onions?|potato(?:es)?|fruits?|berr(?:y|ies)|lettuce|carrots?|lemons?|herbs?|coriander|vegetables?|produce)\b/.test(
      s
    )
  ) {
    return "Produce";
  }
  if (/\b(milk|oat milk|yogurts?|curds?|paneer|cheeses?|butter|cream|eggs?|dairy)\b/.test(s)) {
    return "Dairy";
  }
  if (
    /\b(rice|oats|oils?|beans?|chickpeas?|flour|pasta|coffee|teas?|salt|sugar|almonds?|breads?|cereals?|sauces?|spices?|pantry)\b/.test(
      s
    )
  ) {
    return "Pantry";
  }
  return "Other";
}

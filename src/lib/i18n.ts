import { LanguageCode, NavRouteId } from "@/config/app";
import { parseLocalDateKey } from "@/lib/date";

const LOCALE_BY_LANG: Record<LanguageCode, string> = {
  en: "en-US",
  hi: "hi-IN",
  es: "es-ES",
};

interface Dictionary {
  newTask: string;
  saved: string;
  saving: string;
  offlinePlanner: string;
  cloudSynced: string;
  quickSearchPlaceholder: string;
  dailyBalance: string;
  timeBlocking: string;
  nav: Record<NavRouteId, string>;
}

const DICTIONARIES: Record<LanguageCode, Dictionary> = {
  en: {
    newTask: "New task",
    saved: "Saved",
    saving: "Saving…",
    offlinePlanner: "Offline planner",
    cloudSynced: "Cloud synced",
    quickSearchPlaceholder: "Quick search tasks, habits...",
    dailyBalance: "Daily balance",
    timeBlocking: "Time-blocking schedule",
    nav: {
      overview: "Overview",
      calendar: "Calendar",
      habits: "Habits & Routines",
      goals: "Goals & Vision",
      assistant: "Assistant",
      groceries: "Groceries & Meals",
      journal: "Journal & Notes",
      wellness: "Wellness & Fitness",
      finance: "Finance",
      bookshelf: "Bookshelf",
      projects: "Projects",
      "year-review": "Year review",
      settings: "Settings",
    },
  },
  hi: {
    newTask: "नया कार्य",
    saved: "सहेजा गया",
    saving: "सहेज रहे हैं…",
    offlinePlanner: "ऑफ़लाइन प्लानर",
    cloudSynced: "क्लाउड सिंक",
    quickSearchPlaceholder: "कार्य और आदतें खोजें...",
    dailyBalance: "दैनिक संतुलन",
    timeBlocking: "समय ब्लॉक शेड्यूल",
    nav: {
      overview: "सारांश",
      calendar: "कैलेंडर",
      habits: "आदतें व दिनचर्या",
      goals: "लक्ष्य व विज़न",
      assistant: "सहायक",
      groceries: "किराना व भोजन",
      journal: "डायरी व नोट्स",
      wellness: "स्वास्थ्य व फ़िटनेस",
      finance: "वित्त",
      bookshelf: "पुस्तकालय",
      projects: "परियोजनाएँ",
      "year-review": "वार्षिक समीक्षा",
      settings: "सेटिंग्स",
    },
  },
  es: {
    newTask: "Nueva tarea",
    saved: "Guardado",
    saving: "Guardando…",
    offlinePlanner: "Agenda local",
    cloudSynced: "Sincronizado",
    quickSearchPlaceholder: "Buscar tareas y hábitos...",
    dailyBalance: "Balance diario",
    timeBlocking: "Bloques horarios",
    nav: {
      overview: "Resumen",
      calendar: "Calendario",
      habits: "Hábitos y rutinas",
      goals: "Metas y visión",
      assistant: "Asistente",
      groceries: "Compras y comidas",
      journal: "Diario y notas",
      wellness: "Bienestar y fitness",
      finance: "Finanzas",
      bookshelf: "Biblioteca",
      projects: "Proyectos",
      "year-review": "Resumen anual",
      settings: "Ajustes",
    },
  },
};

export function getDictionary(lang: LanguageCode = "en"): Dictionary {
  return DICTIONARIES[lang] ?? DICTIONARIES.en;
}

export function formatLocalizedToolbarDate(
  dateKey: string,
  lang: LanguageCode = "en"
): string {
  try {
    return new Intl.DateTimeFormat(LOCALE_BY_LANG[lang] ?? "en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(parseLocalDateKey(dateKey));
  } catch {
    return dateKey;
  }
}

export function formatLocalizedWeekday(
  dateKey: string,
  lang: LanguageCode = "en"
): string {
  try {
    return new Intl.DateTimeFormat(LOCALE_BY_LANG[lang] ?? "en-US", {
      weekday: "short",
    }).format(parseLocalDateKey(dateKey));
  } catch {
    return dateKey;
  }
}

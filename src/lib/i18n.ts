import { LanguageCode, NavRouteId } from "@/config/app";
import { parseLocalDateKey } from "@/lib/date";

const LOCALE_BY_LANG: Record<LanguageCode, string> = {
  en: "en-US",
  hi: "hi-IN",
  es: "es-ES",
};

export interface Dictionary {
  newTask: string;
  saved: string;
  saving: string;
  offlinePlanner: string;
  cloudSynced: string;
  quickSearchPlaceholder: string;
  dailyBalance: string;
  timeBlocking: string;
  overview: {
    dailyHabits: string;
    todaysTasks: string;
    water: string;
    sleep: string;
    lastNight: string;
    moodAndEnergy: string;
    quickCheckIn: string;
    energyLevel: string;
    addTaskPlaceholder: string;
    noTasksMatch: string;
    markDone: string;
    undo: string;
    details: string;
    doneSuffix: string;
    leftSuffix: string;
  };
  habits: {
    dailyRoutines: string;
    morningRoutine: string;
    eveningRoutine: string;
    supplements: string;
    consistency: string;
  };
  finance: {
    income: string;
    expense: string;
    savings: string;
    monthlyBudget: string;
    remaining: string;
    overBudget: string;
    transactions: string;
    exportCsv: string;
    whereItWent: string;
    recurringBills: string;
    noExpensesYet: string;
    noTransactionsYet: string;
  };
  settings: {
    accountStorage: string;
    makeItYours: string;
    yourName: string;
    dailyGlasses: string;
    currency: string;
    waterUnit: string;
    saveChanges: string;
    colourThemes: string;
    language: string;
    categoryColours: string;
    aiPrivacy: string;
    localBackup: string;
    downloadBackup: string;
    restoreFromFile: string;
    simulateBackup: string;
    clearSampleData: string;
    restoreSampleData: string;
  };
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
    overview: {
      dailyHabits: "Daily habits",
      todaysTasks: "Today's tasks",
      water: "Water",
      sleep: "Sleep",
      lastNight: "Last night",
      moodAndEnergy: "Mood & Energy",
      quickCheckIn: "Quick daily check-in",
      energyLevel: "Energy level",
      addTaskPlaceholder: "+ Add a task for today...",
      noTasksMatch: "No tasks match this filter.",
      markDone: "Mark done",
      undo: "Undo",
      details: "Details",
      doneSuffix: "done",
      leftSuffix: "left",
    },
    habits: {
      dailyRoutines: "Daily routines",
      morningRoutine: "Morning routine",
      eveningRoutine: "Evening routine",
      supplements: "Supplements",
      consistency: "Consistency",
    },
    finance: {
      income: "Income",
      expense: "Expense",
      savings: "Savings",
      monthlyBudget: "Monthly expense budget",
      remaining: "remaining",
      overBudget: "over budget",
      transactions: "Transactions",
      exportCsv: "Export CSV",
      whereItWent: "Where it went",
      recurringBills: "Recurring bills",
      noExpensesYet: "No expenses recorded this month yet.",
      noTransactionsYet: "No transactions for",
    },
    settings: {
      accountStorage: "Account & Storage",
      makeItYours: "Make it yours",
      yourName: "Your name",
      dailyGlasses: "Daily glasses",
      currency: "Currency",
      waterUnit: "Water unit",
      saveChanges: "Save changes",
      colourThemes: "Colour themes",
      language: "Language",
      categoryColours: "Category colours",
      aiPrivacy: "AI Executive Assistant Privacy",
      localBackup: "Local Backup & Portability",
      downloadBackup: "Download Local JSON Backup",
      restoreFromFile: "Restore from File",
      simulateBackup: "Simulate Backup Snapshot",
      clearSampleData: "Clear sample data",
      restoreSampleData: "Restore sample data",
    },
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
    overview: {
      dailyHabits: "दैनिक आदतें",
      todaysTasks: "आज के कार्य",
      water: "पानी",
      sleep: "नींद",
      lastNight: "पिछली रात",
      moodAndEnergy: "मूड व ऊर्जा",
      quickCheckIn: "दैनिक स्थिति",
      energyLevel: "ऊर्जा स्तर",
      addTaskPlaceholder: "+ आज का नया कार्य जोड़ें...",
      noTasksMatch: "कोई कार्य नहीं मिला।",
      markDone: "पूर्ण करें",
      undo: "वापस लें",
      details: "विवरण",
      doneSuffix: "पूर्ण",
      leftSuffix: "शेष",
    },
    habits: {
      dailyRoutines: "दैनिक दिनचर्या",
      morningRoutine: "सुबह की दिनचर्या",
      eveningRoutine: "शाम की दिनचर्या",
      supplements: "सप्लीमेंट्स",
      consistency: "निरंतरता",
    },
    finance: {
      income: "आय",
      expense: "खर्च",
      savings: "बचत",
      monthlyBudget: "मासिक खर्च बजट",
      remaining: "शेष",
      overBudget: "बजट से अधिक",
      transactions: "लेन-देन",
      exportCsv: "CSV निर्यात करें",
      whereItWent: "खर्च का विवरण",
      recurringBills: "नियमित बिल",
      noExpensesYet: "इस महीने अभी कोई खर्च दर्ज नहीं है।",
      noTransactionsYet: "कोई लेन-देन नहीं:",
    },
    settings: {
      accountStorage: "खाता व स्टोरेज",
      makeItYours: "अपनी पसंद चुनें",
      yourName: "आपका नाम",
      dailyGlasses: "दैनिक गिलास",
      currency: "मुद्रा",
      waterUnit: "पानी की इकाई",
      saveChanges: "बदलाव सहेजें",
      colourThemes: "रंग थीम",
      language: "भाषा",
      categoryColours: "श्रेणी के रंग",
      aiPrivacy: "AI सहायक गोपनीयता",
      localBackup: "स्थानीय बैकअप व पोर्टेबिलिटी",
      downloadBackup: "JSON बैकअप डाउनलोड करें",
      restoreFromFile: "फ़ाइल से पुनर्स्थापित करें",
      simulateBackup: "बैकअप स्नैपशॉट जांचें",
      clearSampleData: "नमूना डेटा हटाएँ",
      restoreSampleData: "नमूना डेटा वापस लाएँ",
    },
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
    overview: {
      dailyHabits: "Hábitos diarios",
      todaysTasks: "Tareas de hoy",
      water: "Agua",
      sleep: "Sueño",
      lastNight: "Anoche",
      moodAndEnergy: "Ánimo y energía",
      quickCheckIn: "Registro rápido",
      energyLevel: "Nivel de energía",
      addTaskPlaceholder: "+ Añadir tarea para hoy...",
      noTasksMatch: "No hay tareas con este filtro.",
      markDone: "Completar",
      undo: "Deshacer",
      details: "Detalles",
      doneSuffix: "hechos",
      leftSuffix: "pendientes",
    },
    habits: {
      dailyRoutines: "Rutinas diarias",
      morningRoutine: "Rutina matutina",
      eveningRoutine: "Rutina nocturna",
      supplements: "Suplementos",
      consistency: "Constancia",
    },
    finance: {
      income: "Ingresos",
      expense: "Gastos",
      savings: "Ahorros",
      monthlyBudget: "Presupuesto mensual",
      remaining: "restante",
      overBudget: "sobre presupuesto",
      transactions: "Transacciones",
      exportCsv: "Exportar CSV",
      whereItWent: "Distribución de gastos",
      recurringBills: "Facturas recurrentes",
      noExpensesYet: "Sin gastos registrados este mes.",
      noTransactionsYet: "Sin transacciones para",
    },
    settings: {
      accountStorage: "Cuenta y almacenamiento",
      makeItYours: "Personalización",
      yourName: "Tu nombre",
      dailyGlasses: "Vasos diarios",
      currency: "Moneda",
      waterUnit: "Unidad de agua",
      saveChanges: "Guardar cambios",
      colourThemes: "Temas de color",
      language: "Idioma",
      categoryColours: "Colores de categoría",
      aiPrivacy: "Privacidad del Asistente AI",
      localBackup: "Copia de seguridad local",
      downloadBackup: "Descargar respaldo JSON",
      restoreFromFile: "Restaurar desde archivo",
      simulateBackup: "Simular instantánea",
      clearSampleData: "Limpiar datos de prueba",
      restoreSampleData: "Restaurar datos de prueba",
    },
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

export function formatLocalizedMonthYear(
  dateKey: string,
  lang: LanguageCode = "en"
): string {
  try {
    return new Intl.DateTimeFormat(LOCALE_BY_LANG[lang] ?? "en-US", {
      month: "long",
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

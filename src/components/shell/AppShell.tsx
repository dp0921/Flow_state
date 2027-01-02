"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { NavRouteId, DEFAULT_DATE_ISO } from "@/config/app";
import { useAssistantDrawerShortcut } from "@/hooks/useAssistantDrawer";
import { guessCategory } from "@/lib/assistant";
import { toLocalDateKey } from "@/lib/date";
import { SPATIAL_SPRING } from "@/lib/spatial/springs";
import { useActiveYear } from "@/store/ActiveYearContext";
import { CircadianProvider } from "@/store/CircadianContext";
import { useCloudSync } from "@/store/CloudSyncContext";
import { useActivePlanner, usePlannerMode } from "@/store/PlannerContext";
import { UndoToastProvider } from "@/store/UndoToastContext";
import { FocalEntityContext } from "@/types/assistant";
import { Sidebar } from "@/components/shell/Sidebar";
import { TopToolbar } from "@/components/shell/TopToolbar";
import { NewTaskModal } from "@/components/shell/NewTaskModal";
import { CommandPaletteModal } from "@/components/shell/CommandPaletteModal";
import { UndoToast } from "@/components/shell/UndoToast";
import { OverviewView } from "@/components/overview/OverviewView";
import { HabitsView } from "@/components/habits/HabitsView";
import { CalendarView } from "@/components/calendar/CalendarView";
import { AssistantDrawer } from "@/components/assistant/AssistantDrawer";
import { AssistantView } from "@/components/assistant/AssistantView";
import { GroceriesMealsView } from "@/components/groceries/GroceriesMealsView";
import { WellnessView } from "@/components/wellness/WellnessView";
import { SettingsView } from "@/components/settings/SettingsView";
import { CloudSyncModal } from "@/components/settings/CloudSyncModal";
import { EmailSummaryModal } from "@/components/settings/EmailSummaryModal";
import { JarvisSyncModal } from "@/components/settings/JarvisSyncModal";
import { SampleDataOnboardingModal } from "@/components/settings/SampleDataOnboardingModal";
import { GoogleCalendarModal } from "@/components/calendar/GoogleCalendarModal";

function ModuleSkeleton() {
  return (
    <div
      className="mx-auto max-w-6xl space-y-4 p-4 md:p-6"
      aria-busy="true"
      aria-label="Loading module"
    >
      <div className="h-24 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="h-56 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]" />
        <div className="h-56 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]" />
      </div>
    </div>
  );
}

const GoalsView = dynamic(
  () => import("@/components/goals/GoalsView").then((m) => m.GoalsView),
  { loading: () => <ModuleSkeleton /> }
);
const JournalView = dynamic(
  () => import("@/components/journal/JournalView").then((m) => m.JournalView),
  { loading: () => <ModuleSkeleton /> }
);
const FinanceView = dynamic(
  () => import("@/components/finance/FinanceView").then((m) => m.FinanceView),
  { loading: () => <ModuleSkeleton /> }
);
const BookshelfView = dynamic(
  () =>
    import("@/components/bookshelf/BookshelfView").then(
      (m) => m.BookshelfView
    ),
  { loading: () => <ModuleSkeleton /> }
);
const ProjectsView = dynamic(
  () =>
    import("@/components/projects/ProjectsView").then((m) => m.ProjectsView),
  { loading: () => <ModuleSkeleton /> }
);
const YearReviewView = dynamic(
  () =>
    import("@/components/review/YearReviewView").then(
      (m) => m.YearReviewView
    ),
  { loading: () => <ModuleSkeleton /> }
);

export function AppShell() {
  const [activeRoute, setActiveRoute] = useState<NavRouteId>("overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [cmdkOpen, setCmdkOpen] = useState(false);
  const [taskModalDate, setTaskModalDate] = useState<string | null>(null);
  const [taskModalTime, setTaskModalTime] = useState<string | undefined>(undefined);
  const [focusTrigger, setFocusTrigger] = useState(0);
  const [focusMinutes, setFocusMinutes] = useState<number | undefined>(
    undefined
  );
  const [assistantDrawerOpen, setAssistantDrawerOpen] = useState(false);
  const [focusedProjectId, setFocusedProjectId] = useState<string | null>(null);

  useAssistantDrawerShortcut(() => setAssistantDrawerOpen((o) => !o));

  const planner = useActivePlanner();
  const { isDemoMode, exitDemoMode } = usePlannerMode();
  const { setActiveYear } = useActiveYear();
  const { user, setCloudModalOpen } = useCloudSync();
  const language = planner.settings.language ?? "en";

  const focusedEntity = useMemo<FocalEntityContext | undefined>(() => {
    if (activeRoute === "projects") {
      const targetProj =
        planner.projects.find((p) => p.id === focusedProjectId && !p.archived) ??
        planner.projects.find((p) => !p.archived);
      if (targetProj) {
        return {
          type: "project",
          id: targetProj.id,
          title: targetProj.title,
          summary: `${targetProj.status} · ${targetProj.milestones.length} milestones`,
        };
      }
    }
    if (activeRoute === "bookshelf" && planner.books.length > 0) {
      const b = planner.books[0];
      return {
        type: "book",
        id: b.id,
        title: b.title,
        summary: `${b.progressPercent}% read`,
      };
    }
    if (activeRoute === "goals" && planner.goals.length > 0) {
      const g = planner.goals[0];
      return {
        type: "goal",
        id: g.id,
        title: g.title,
        summary: `${g.progress}% progress`,
      };
    }
    return undefined;
  }, [activeRoute, focusedProjectId, planner.books, planner.goals, planner.projects]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", planner.settings.theme);
  }, [planner.settings.theme]);

  // Support PWA manifest shortcut deep-links (?module=focus|finance|journal)
  // and sync non-demo workspace to today's local date after mount.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const mod = params.get("module");
    if (mod === "focus") {
      setActiveRoute("overview");
      setFocusMinutes(25);
      setFocusTrigger((c) => c + 1);
    } else if (mod === "finance") {
      setActiveRoute("finance");
    } else if (mod === "journal") {
      setActiveRoute("journal");
    }
    if (!isDemoMode) {
      const now = new Date();
      const todayKey = toLocalDateKey(now);
      if (planner.selectedDate === DEFAULT_DATE_ISO && todayKey !== DEFAULT_DATE_ISO) {
        setActiveYear(now.getFullYear());
        planner.setSelectedDate(todayKey);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdkOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const openTaskModalForDate = (date?: string, time?: string) => {
    setTaskModalDate(date ?? planner.selectedDate);
    setTaskModalTime(time);
    setNewTaskOpen(true);
  };

  const handleToggleLightDark = () => {
    const nextTheme =
      planner.settings.theme === "paper" ? "charcoal" : "paper";
    planner.updateSettings({ theme: nextTheme });
  };

  const renderMainView = () => {
    switch (activeRoute) {
      case "overview":
        return (
          <OverviewView
            onNavigate={setActiveRoute}
            focusTrigger={focusTrigger}
            focusMinutes={focusMinutes}
          />
        );
      case "calendar":
        return (
          <CalendarView
            onQuickAddTask={(date, time) => openTaskModalForDate(date, time)}
          />
        );
      case "habits":
        return <HabitsView />;
      case "goals":
        return <GoalsView />;
      case "assistant":
        return (
          <AssistantView
            onNavigate={setActiveRoute}
            onStartFocusMinutes={(mins) => {
              setFocusMinutes(mins);
              setFocusTrigger((c) => c + 1);
            }}
            focusedEntity={focusedEntity}
          />
        );
      case "groceries":
        return <GroceriesMealsView />;
      case "journal":
        return <JournalView />;
      case "wellness":
        return <WellnessView />;
      case "finance":
        return <FinanceView />;
      case "bookshelf":
        return <BookshelfView />;
      case "projects":
        return (
          <ProjectsView onSelectProjectForAi={(id) => setFocusedProjectId(id)} />
        );
      case "year-review":
        return <YearReviewView />;
      case "settings":
        return <SettingsView />;
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <CircadianProvider>
        <UndoToastProvider>
          <div className="relative min-h-screen w-full p-0 md:p-4 lg:p-6">
            <div
              aria-hidden="true"
              className="circadian-backdrop pointer-events-none fixed inset-0 z-0"
            />
            <div className="relative z-10 mx-auto flex min-h-screen max-w-[1400px] overflow-hidden border-[var(--border-subtle)] bg-[var(--bg-app)]/92 shadow-[0_32px_90px_-24px_rgba(2,6,23,0.75)] backdrop-blur-xl md:min-h-[calc(100vh-3rem)] md:rounded-2xl md:border">
          <Sidebar
            activeRoute={activeRoute}
            onSelectRoute={setActiveRoute}
            mobileOpen={mobileOpen}
            onCloseMobile={() => setMobileOpen(false)}
            cloudUserEmail={user?.email ?? null}
            onOpenCloudSync={() => setCloudModalOpen(true)}
            language={language}
          />

          <div className="flex min-w-0 flex-1 flex-col">
            <TopToolbar
              activeRoute={activeRoute}
              selectedDate={planner.selectedDate}
              onDateChange={(nextDate) => {
                planner.setSelectedDate(nextDate);
                const parsedYr = Number(nextDate.slice(0, 4));
                if (Number.isFinite(parsedYr)) setActiveYear(parsedYr);
              }}
              onOpenMobileMenu={() => setMobileOpen(true)}
              onOpenNewTask={() => openTaskModalForDate()}
              onOpenCommandPalette={() => setCmdkOpen(true)}
              onOpenSettings={() => setActiveRoute("settings")}
              saveState={planner.saveState}
              userName={planner.settings.name}
              isCloudConnected={Boolean(user)}
              theme={planner.settings.theme}
              onToggleLightDark={handleToggleLightDark}
              language={language}
              onChangeLanguage={(lang) =>
                planner.updateSettings({ language: lang })
              }
            />

            {isDemoMode && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/25 bg-amber-400/10 px-4 py-2 text-xs text-amber-200 md:px-6">
                <span>
                  Demo mode active (in-memory only — your saved IndexedDB data is
                  untouched).
                </span>
                <button
                  type="button"
                  onClick={exitDemoMode}
                  className="rounded-lg border border-amber-300/40 bg-amber-400/15 px-2.5 py-1 font-semibold hover:bg-amber-400/25"
                >
                  Exit demo
                </button>
              </div>
            )}

            <main className="relative flex-1 overflow-y-auto" style={{ perspective: 1200 }}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeRoute}
                  initial={{ opacity: 0, y: 12, scale: 0.992 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.992 }}
                  transition={SPATIAL_SPRING}
                  className="min-h-full"
                >
                  {renderMainView()}
                </motion.div>
              </AnimatePresence>
            </main>
          </div>
        </div>

        <NewTaskModal
          open={newTaskOpen}
          defaultDate={taskModalDate ?? planner.selectedDate}
          defaultTime={taskModalTime}
          onClose={() => setNewTaskOpen(false)}
          onSaveTask={(input) =>
            planner.addTask({
              title: input.title,
              date: input.date,
              time: input.time,
              completed: false,
              category: guessCategory(input.title),
              priority: 2,
            })
          }
        />

        <CommandPaletteModal
          open={cmdkOpen}
          onClose={() => setCmdkOpen(false)}
          onNavigate={setActiveRoute}
          onOpenNewTask={() => openTaskModalForDate()}
          onStartFocusTimer={() => setFocusTrigger((c) => c + 1)}
        />

        <CloudSyncModal />
        <GoogleCalendarModal />
        <JarvisSyncModal />
        <EmailSummaryModal />
        <SampleDataOnboardingModal />
        <UndoToast />
        <AssistantDrawer
          open={assistantDrawerOpen}
          onToggle={() => setAssistantDrawerOpen((o) => !o)}
          onClose={() => setAssistantDrawerOpen(false)}
          activeRoute={activeRoute}
          focusedEntity={focusedEntity}
          onNavigate={setActiveRoute}
          onStartFocusMinutes={(mins) => {
            setFocusMinutes(mins);
            setFocusTrigger((c) => c + 1);
          }}
        />
      </div>
    </UndoToastProvider>
    </CircadianProvider>
    </MotionConfig>
  );
}

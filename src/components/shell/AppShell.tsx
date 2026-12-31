"use client";

import { useEffect, useMemo, useState } from "react";
import { NavRouteId } from "@/config/app";
import { useAssistantDrawerShortcut } from "@/hooks/useAssistantDrawer";
import { guessCategory } from "@/lib/assistant";
import { useActiveYear } from "@/store/ActiveYearContext";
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
import { GoalsView } from "@/components/goals/GoalsView";
import { AssistantDrawer } from "@/components/assistant/AssistantDrawer";
import { AssistantView } from "@/components/assistant/AssistantView";
import { GroceriesMealsView } from "@/components/groceries/GroceriesMealsView";
import { JournalView } from "@/components/journal/JournalView";
import { WellnessView } from "@/components/wellness/WellnessView";
import { FinanceView } from "@/components/finance/FinanceView";
import { BookshelfView } from "@/components/bookshelf/BookshelfView";
import { ProjectsView } from "@/components/projects/ProjectsView";
import { YearReviewView } from "@/components/review/YearReviewView";
import { SettingsView } from "@/components/settings/SettingsView";
import { CloudSyncModal } from "@/components/settings/CloudSyncModal";
import { EmailSummaryModal } from "@/components/settings/EmailSummaryModal";
import { SampleDataOnboardingModal } from "@/components/settings/SampleDataOnboardingModal";

export function AppShell() {
  const [activeRoute, setActiveRoute] = useState<NavRouteId>("overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [cmdkOpen, setCmdkOpen] = useState(false);
  const [taskModalDate, setTaskModalDate] = useState<string | null>(null);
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

  const openTaskModalForDate = (date?: string) => {
    setTaskModalDate(date ?? planner.selectedDate);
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
          <CalendarView onQuickAddTask={(date) => openTaskModalForDate(date)} />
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
    <UndoToastProvider>
      <div className="min-h-screen w-full p-0 md:p-4 lg:p-6">
        <div className="mx-auto flex min-h-screen max-w-[1400px] overflow-hidden border-[var(--border-subtle)] bg-[var(--bg-app)] shadow-2xl md:min-h-[calc(100vh-3rem)] md:rounded-2xl md:border">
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

            <main className="flex-1 overflow-y-auto">{renderMainView()}</main>
          </div>
        </div>

        <NewTaskModal
          open={newTaskOpen}
          defaultDate={taskModalDate ?? planner.selectedDate}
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
  );
}

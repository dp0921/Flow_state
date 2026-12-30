"use client";

import { useEffect, useState } from "react";
import { NavRouteId } from "@/config/app";
import { useCloudSync } from "@/store/CloudSyncContext";
import { useActivePlanner, usePlannerMode } from "@/store/PlannerContext";
import { Sidebar } from "@/components/shell/Sidebar";
import { TopToolbar } from "@/components/shell/TopToolbar";
import { NewTaskModal } from "@/components/shell/NewTaskModal";
import { CommandPaletteModal } from "@/components/shell/CommandPaletteModal";
import { OverviewView } from "@/components/overview/OverviewView";
import { HabitsView } from "@/components/habits/HabitsView";
import { CalendarView } from "@/components/calendar/CalendarView";
import { GoalsView } from "@/components/goals/GoalsView";
import { WellnessView } from "@/components/wellness/WellnessView";
import { JournalView } from "@/components/journal/JournalView";
import { BookshelfView } from "@/components/bookshelf/BookshelfView";
import { FinanceView } from "@/components/finance/FinanceView";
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

  const planner = useActivePlanner();
  const { isDemoMode, exitDemoMode } = usePlannerMode();
  const { user, setCloudModalOpen } = useCloudSync();

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", planner.settings.theme);
  }, [planner.settings.theme]);

  // Global Cmd/Ctrl + K shortcut for Command Palette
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

  const renderMainView = () => {
    switch (activeRoute) {
      case "overview":
        return (
          <OverviewView
            onNavigate={setActiveRoute}
            focusTrigger={focusTrigger}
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
      case "journal":
        return <JournalView />;
      case "wellness":
        return <WellnessView />;
      case "finance":
        return <FinanceView />;
      case "bookshelf":
        return <BookshelfView />;
      case "projects":
        return <ProjectsView />;
      case "year-review":
        return <YearReviewView />;
      case "settings":
        return <SettingsView />;
    }
  };

  return (
    <div className="min-h-screen w-full p-0 md:p-4 lg:p-6">
      <div className="mx-auto flex min-h-screen max-w-[1400px] overflow-hidden border-[var(--border-subtle)] bg-[var(--bg-app)] shadow-2xl md:min-h-[calc(100vh-3rem)] md:rounded-2xl md:border">
        <Sidebar
          activeRoute={activeRoute}
          onSelectRoute={setActiveRoute}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          cloudUserEmail={user?.email ?? null}
          onOpenCloudSync={() => setCloudModalOpen(true)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <TopToolbar
            activeRoute={activeRoute}
            selectedDate={planner.selectedDate}
            onDateChange={planner.setSelectedDate}
            onOpenMobileMenu={() => setMobileOpen(true)}
            onOpenNewTask={() => openTaskModalForDate()}
            onOpenCommandPalette={() => setCmdkOpen(true)}
            onOpenSettings={() => setActiveRoute("settings")}
            saveState={planner.saveState}
            userName={planner.settings.name}
            isCloudConnected={Boolean(user)}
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
    </div>
  );
}

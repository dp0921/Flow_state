import { NextRequest, NextResponse } from "next/server";
import { createJarvisRpcClient } from "@/lib/supabase/jarvisApi";
import { DailyHabitLog, Habit, Task } from "@/types/planner";

interface JarvisStateRpcRow {
  tasks: Task[] | null;
  habits: Habit[] | null;
  habit_logs: DailyHabitLog[] | null;
  updated_at: string;
}

/**
 * Token-authenticated endpoint for Jarvis to read tasks, habits, and habitLogs
 * synced from flow_state (works even when E2EE is enabled on planner_backups).
 */
export async function GET(req: NextRequest) {
  const ctx = createJarvisRpcClient(req);
  if (!ctx.ok) return ctx.response;

  try {
    const { data, error } = await ctx.supabase
      .rpc("get_jarvis_state_by_token", { p_token: ctx.token })
      .returns<JarvisStateRpcRow[]>();

    if (error) {
      return NextResponse.json(
        { ok: false, error: "Unable to read Jarvis feed." },
        { status: 500 }
      );
    }

    const row = Array.isArray(data) ? data[0] : null;
    if (!row) {
      return NextResponse.json(
        { ok: false, error: "Jarvis feed not found or disabled." },
        { status: 404 }
      );
    }

    const tasks = Array.isArray(row.tasks) ? row.tasks : [];
    const habits = Array.isArray(row.habits) ? row.habits : [];
    const habitLogs = Array.isArray(row.habit_logs) ? row.habit_logs : [];

    return NextResponse.json(
      {
        ok: true,
        updatedAt: row.updated_at,
        tasks,
        pendingTasks: tasks.filter((t) => !t.completed),
        habits,
        activeHabits: habits.filter((h) => !h.archived),
        habitLogs,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, max-age=0",
          "Last-Modified": new Date(row.updated_at).toUTCString(),
        },
      }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Jarvis state service unavailable." },
      { status: 500 }
    );
  }
}

import { useCallback, useState } from "react";

import { WorkspaceFrame } from "~/shared/components/workspace-frame";

import { useTasks } from "../hooks/use-tasks";
import type { Task } from "../types";
import { TaskBoard } from "./task-board";
import { TaskDetailDialog } from "./task-detail-dialog";
import { TaskListView } from "./task-list-view";
import { TasksToolbar } from "./tasks-toolbar";

export function TasksView() {
  const {
    grouped,
    view,
    setView,
    filters,
    setFilters,
    clearFilters,
    hasActiveFilters,
    calendarSystem,
    openCount,
    todayIso,
    error,
    addTask,
    updateTask,
    moveTask,
    removeTask,
  } = useTasks();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  const openNewTask = useCallback(() => {
    setSelectedTask(null);
    setDialogOpen(true);
  }, []);

  const openEditTask = useCallback((task: Task) => {
    setSelectedTask(task);
    setDialogOpen(true);
  }, []);

  return (
    <WorkspaceFrame className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <TasksToolbar
        view={view}
        openCount={openCount}
        filters={filters}
        hasActiveFilters={hasActiveFilters}
        onViewChange={setView}
        onFiltersChange={setFilters}
        onClearFilters={clearFilters}
        onNewTask={openNewTask}
      />

      {error ? (
        <div
          role="alert"
          className="border-b border-border bg-destructive/10 px-4 py-2 text-xs text-destructive"
        >
          {error}
        </div>
      ) : null}

      {view === "board" ? (
        <TaskBoard
          grouped={grouped}
          todayIso={todayIso}
          calendarSystem={calendarSystem}
          onSelectTask={openEditTask}
          onCreateTask={addTask}
          onMoveTask={moveTask}
        />
      ) : (
        <TaskListView
          grouped={grouped}
          todayIso={todayIso}
          calendarSystem={calendarSystem}
          hasActiveFilters={hasActiveFilters}
          onSelectTask={openEditTask}
          onMoveTask={moveTask}
        />
      )}

      <TaskDetailDialog
        open={dialogOpen}
        task={selectedTask}
        todayIso={todayIso}
        calendarSystem={calendarSystem}
        onOpenChange={setDialogOpen}
        onCreate={addTask}
        onUpdate={updateTask}
        onDelete={removeTask}
      />
    </WorkspaceFrame>
  );
}

import { useCallback, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";

import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";

import type {
  Task,
  TaskCalendarSystem,
  TaskCreateInput,
  TaskStatus,
} from "../types";
import { TASK_COLUMNS } from "../utils/task-filters";
import { TaskCard } from "./task-card";

interface TaskBoardProps {
  grouped: Record<TaskStatus, Task[]>;
  todayIso: string;
  calendarSystem: TaskCalendarSystem;
  onSelectTask: (task: Task) => void;
  onCreateTask: (input: TaskCreateInput) => Promise<boolean | void>;
  onMoveTask: (id: string, status: TaskStatus) => Promise<boolean | void>;
}

export function TaskBoard({
  grouped,
  todayIso,
  calendarSystem,
  onSelectTask,
  onCreateTask,
  onMoveTask,
}: TaskBoardProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<TaskStatus | null>(null);
  const [addingStatus, setAddingStatus] = useState<TaskStatus | null>(null);
  const [draftTitle, setDraftTitle] = useState("");

  const handleDragStart = useCallback((taskId: string) => {
    setDraggingId(taskId);
  }, []);

  const handleDragEnd = useCallback(() => {
    setDraggingId(null);
    setDropTarget(null);
  }, []);

  async function handleInlineSubmit(
    event: FormEvent<HTMLFormElement>,
    status: TaskStatus,
  ) {
    event.preventDefault();
    const trimmed = draftTitle.trim();
    if (!trimmed) {
      return;
    }

    await onCreateTask({ title: trimmed, status });
    setDraftTitle("");
    setAddingStatus(null);
  }

  return (
    <div className="grid min-h-0 flex-1 grid-cols-3 gap-4 overflow-x-auto bg-background p-4">
      {TASK_COLUMNS.map((column) => {
        const items = grouped[column.status];
        const isOver = dropTarget === column.status;

        return (
          <section
            key={column.status}
            aria-label={column.label}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              if (dropTarget !== column.status) {
                setDropTarget(column.status);
              }
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setDropTarget(null);
              }
            }}
            onDrop={(e) => {
              e.preventDefault();
              const id = e.dataTransfer.getData("text/plain") || draggingId;
              setDropTarget(null);
              setDraggingId(null);
              if (id) {
                void onMoveTask(id, column.status);
              }
            }}
            className={cn(
              "flex min-h-0 min-w-64 flex-col overflow-hidden rounded-xl border border-foreground/15 bg-muted/70 transition-colors dark:bg-muted/35",
              isOver && "border-foreground/40 bg-muted ring-1 ring-foreground/20",
            )}
          >
            <header className="flex shrink-0 items-center justify-between border-b border-border px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <span
                  className={cn("size-2 rounded-full", column.dotClass)}
                  aria-hidden="true"
                />
                <h2 className="text-xs font-semibold tracking-tight text-foreground">
                  {column.label}
                </h2>
                <span className="rounded-full bg-background px-1.5 py-0.5 text-[11px] leading-none font-medium text-muted-foreground tabular-nums ring-1 ring-border">
                  {items.length}
                </span>
              </div>

              <button
                type="button"
                aria-label={`Create in ${column.label}`}
                title={`Create in ${column.label}`}
                onClick={() => {
                  setAddingStatus(column.status);
                  setDraftTitle("");
                }}
                className="flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                <Plus className="size-3.5" aria-hidden="true" />
              </button>
            </header>

            <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto p-3">
              {addingStatus === column.status ? (
                <form
                  onSubmit={(e) => void handleInlineSubmit(e, column.status)}
                  className="flex flex-col gap-2.5 rounded-lg border border-ring bg-background p-3 shadow-xs dark:bg-card"
                >
                  <input
                    type="text"
                    value={draftTitle}
                    autoFocus
                    placeholder="Issue title…"
                    aria-label={`New ${column.label} issue title`}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        setAddingStatus(null);
                        setDraftTitle("");
                      }
                    }}
                    className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                  />
                  <div className="flex justify-end gap-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => {
                        setAddingStatus(null);
                        setDraftTitle("");
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      size="xs"
                      disabled={!draftTitle.trim()}
                    >
                      Add
                    </Button>
                  </div>
                </form>
              ) : null}

              {items.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  todayIso={todayIso}
                  calendarSystem={calendarSystem}
                  isDragging={draggingId === task.id}
                  onSelect={onSelectTask}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

import { LayoutGrid, List, Plus, Search, X } from "lucide-react";

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { cn } from "~/lib/utils";

import type {
  TaskFilters,
  TaskPriority,
  TaskStatus,
  TaskViewMode,
} from "../types";
import { TASK_COLUMNS, TASK_PRIORITIES } from "../utils/task-filters";

interface TasksToolbarProps {
  view: TaskViewMode;
  openCount: number;
  filters: TaskFilters;
  hasActiveFilters: boolean;
  onViewChange: (view: TaskViewMode) => void;
  onFiltersChange: (filters: TaskFilters) => void;
  onClearFilters: () => void;
  onNewTask: () => void;
}

export function TasksToolbar({
  view,
  openCount,
  filters,
  hasActiveFilters,
  onViewChange,
  onFiltersChange,
  onClearFilters,
  onNewTask,
}: TasksToolbarProps) {
  return (
    <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border px-4">
      <div className="flex min-w-0 items-baseline gap-2.5">
        <h1 className="text-base font-semibold tracking-tight text-foreground">
          Tasks
        </h1>
        {openCount > 0 ? (
          <span className="text-xs text-muted-foreground tabular-nums">
            {openCount} open
          </span>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-2 size-3.5 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={filters.query}
            onChange={(e) =>
              onFiltersChange({ ...filters, query: e.target.value })
            }
            placeholder="Search…"
            aria-label="Search issues"
            className="h-7 w-40 pr-6 pl-7 text-xs md:text-xs"
          />
          {filters.query ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => onFiltersChange({ ...filters, query: "" })}
              className="absolute right-1.5 rounded-sm p-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <Select
          value={filters.status}
          onValueChange={(value) =>
            onFiltersChange({
              ...filters,
              status: value as TaskStatus | "all",
            })
          }
        >
          <SelectTrigger
            size="sm"
            aria-label="Filter by status"
            className="w-[7.25rem] text-xs"
          >
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent position="popper" align="end">
            <SelectItem value="all" className="text-xs">
              All statuses
            </SelectItem>
            {TASK_COLUMNS.map((column) => (
              <SelectItem
                key={column.status}
                value={column.status}
                className="text-xs"
              >
                <span
                  className={cn(
                    "size-2 shrink-0 rounded-full",
                    column.dotClass,
                  )}
                  aria-hidden="true"
                />
                <span>{column.label}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.priority}
          onValueChange={(value) =>
            onFiltersChange({
              ...filters,
              priority: value as TaskPriority | "all",
            })
          }
        >
          <SelectTrigger
            size="sm"
            aria-label="Filter by priority"
            className="w-[6.75rem] text-xs"
          >
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent position="popper" align="end">
            <SelectItem value="all" className="text-xs">
              All priorities
            </SelectItem>
            {TASK_PRIORITIES.map((priority) => (
              <SelectItem
                key={priority.value}
                value={priority.value}
                className="text-xs"
              >
                {priority.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasActiveFilters ? (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={onClearFilters}
            className="text-muted-foreground"
          >
            Reset
          </Button>
        ) : null}

        <div
          role="group"
          aria-label="Tasks view"
          className="flex items-center rounded-md border border-border bg-muted/50 p-0.5"
        >
          <button
            type="button"
            aria-pressed={view === "board"}
            aria-label="Board view"
            onClick={() => onViewChange("board")}
            className={cn(
              "flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
              view === "board"
                ? "bg-background font-medium text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <LayoutGrid className="size-3.5" aria-hidden="true" />
            <span>Board</span>
          </button>
          <button
            type="button"
            aria-pressed={view === "list"}
            aria-label="List view"
            onClick={() => onViewChange("list")}
            className={cn(
              "flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
              view === "list"
                ? "bg-background font-medium text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <List className="size-3.5" aria-hidden="true" />
            <span>List</span>
          </button>
        </div>

        <Button type="button" size="sm" onClick={onNewTask}>
          <Plus aria-hidden="true" />
          <span>New issue</span>
        </Button>
      </div>
    </div>
  );
}

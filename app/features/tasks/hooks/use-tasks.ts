import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from "react";

import { CALENDAR_SYSTEM_STORAGE_KEY } from "~/lib/nepali-date";

import type { TaskRepository } from "../data/task-repository";
import { createSqliteTaskRepository } from "../data/sqlite-task-repository";
import type {
  Task,
  TaskCalendarSystem,
  TaskCreateInput,
  TaskFilters,
  TaskStatus,
  TaskUpdateInput,
  TaskViewMode,
} from "../types";
import { readCalendarSystem } from "../utils/due-date";
import {
  filterTasks,
  getLocalTodayIso,
  groupTasksByStatus,
} from "../utils/task-filters";

const VIEW_STORAGE_KEY = "slate.tasks.view";

let cachedDefaultRepository: TaskRepository | null = null;

function getDefaultRepository(): TaskRepository {
  if (!cachedDefaultRepository) {
    cachedDefaultRepository = createSqliteTaskRepository();
  }
  return cachedDefaultRepository;
}

const DEFAULT_FILTERS: TaskFilters = {
  query: "",
  status: "all",
  priority: "all",
};

function readSavedView(): TaskViewMode {
  if (typeof window === "undefined") {
    return "board";
  }

  try {
    const saved = window.localStorage.getItem(VIEW_STORAGE_KEY);
    return saved === "list" ? "list" : "board";
  } catch {
    return "board";
  }
}

function saveView(view: TaskViewMode): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(VIEW_STORAGE_KEY, view);
  } catch {
    // Ignore storage write errors.
  }
}

export function useTasks(repository?: TaskRepository) {
  const activeRepository = repository ?? getDefaultRepository();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [view, setView] = useState<TaskViewMode>(() => readSavedView());
  const [filters, setFilters] = useState<TaskFilters>(DEFAULT_FILTERS);
  const deferredFilters = useDeferredValue(filters);
  const [calendarSystem, setCalendarSystem] = useState<TaskCalendarSystem>(() =>
    readCalendarSystem(),
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const todayIso = useMemo(() => getLocalTodayIso(), []);

  useEffect(() => {
    saveView(view);
  }, [view]);

  useEffect(() => {
    function handleFocus() {
      setCalendarSystem(readCalendarSystem());
    }

    function handleStorage(event: StorageEvent) {
      if (event.key === null || event.key === CALENDAR_SYSTEM_STORAGE_KEY) {
        setCalendarSystem(readCalendarSystem());
      }
    }

    window.addEventListener("focus", handleFocus);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        setError(null);
        const list = await activeRepository.list();
        if (active) {
          setTasks(list);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load tasks",
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [activeRepository]);

  const addTask = useCallback(
    async (input: TaskCreateInput): Promise<boolean> => {
      const title = input.title.trim();
      if (!title) {
        return false;
      }

      try {
        setError(null);
        const created = await activeRepository.create({
          ...input,
          title,
          description: (input.description ?? "").trim(),
          dueDate: input.dueDate || null,
        });
        setTasks((prev) => [created, ...prev]);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to create task");
        return false;
      }
    },
    [activeRepository],
  );

  const updateTask = useCallback(
    async (id: string, input: TaskUpdateInput): Promise<boolean> => {
      const title = input.title.trim();
      if (!title) {
        return false;
      }

      try {
        setError(null);
        const updated = await activeRepository.update(id, {
          ...input,
          title,
          description: input.description.trim(),
          dueDate: input.dueDate || null,
        });
        setTasks((prev) =>
          prev.map((task) => (task.id === id ? updated : task)),
        );
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to update task");
        return false;
      }
    },
    [activeRepository],
  );

  const moveTask = useCallback(
    async (id: string, status: TaskStatus): Promise<boolean> => {
      try {
        setError(null);
        const updated = await activeRepository.moveStatus(id, status);
        setTasks((prev) =>
          prev.map((task) => (task.id === id ? updated : task)),
        );
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to move task");
        return false;
      }
    },
    [activeRepository],
  );

  const removeTask = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        setError(null);
        await activeRepository.remove(id);
        setTasks((prev) => prev.filter((task) => task.id !== id));
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to delete task");
        return false;
      }
    },
    [activeRepository],
  );

  const clearFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const hasActiveFilters =
    filters.query.trim().length > 0 ||
    filters.status !== "all" ||
    filters.priority !== "all";

  const filteredTasks = useMemo(
    () => filterTasks(tasks, deferredFilters),
    [tasks, deferredFilters],
  );
  const grouped = useMemo(
    () => groupTasksByStatus(filteredTasks),
    [filteredTasks],
  );
  const openCount = useMemo(
    () => tasks.filter((task) => task.status !== "done").length,
    [tasks],
  );

  return {
    tasks,
    filteredTasks,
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
    isLoading,
    error,
    addTask,
    updateTask,
    moveTask,
    removeTask,
  };
}

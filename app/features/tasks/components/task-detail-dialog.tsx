import { useState, type FormEvent } from "react";
import { Trash2, X } from "lucide-react";

import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Textarea } from "~/components/ui/textarea";
import { cn } from "~/lib/utils";

import type {
  Task,
  TaskCalendarSystem,
  TaskCreateInput,
  TaskPriority,
  TaskStatus,
  TaskUpdateInput,
} from "../types";
import {
  BS_MONTH_NAMES,
  getBsDaysInMonth,
  getBsYearOptions,
  toAdIso,
  toBsDate,
} from "../utils/due-date";
import {
  formatIssueKey,
  getPriorityMeta,
  getStatusMeta,
  TASK_COLUMNS,
  TASK_PRIORITIES,
} from "../utils/task-filters";
import { TaskPriorityIcon } from "./task-priority-icon";

interface TaskDetailDialogProps {
  open: boolean;
  task: Task | null;
  todayIso: string;
  calendarSystem: TaskCalendarSystem;
  onOpenChange: (open: boolean) => void;
  onCreate: (input: TaskCreateInput) => Promise<boolean | void>;
  onUpdate: (id: string, input: TaskUpdateInput) => Promise<boolean | void>;
  onDelete: (id: string) => Promise<boolean | void>;
}

export function TaskDetailDialog({
  open,
  task,
  todayIso,
  calendarSystem,
  onOpenChange,
  onCreate,
  onUpdate,
  onDelete,
}: TaskDetailDialogProps) {
  const formKey = task
    ? `edit-${task.id}-${task.updatedAt}`
    : `new-${open ? "open" : "closed"}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {task ? formatIssueKey(task.issueNumber) : "New issue"}
          </DialogTitle>
          <DialogDescription>
            {task ? "Update issue details." : "Create a new issue on the board."}
          </DialogDescription>
        </DialogHeader>

        <TaskDetailForm
          key={formKey}
          task={task}
          todayIso={todayIso}
          calendarSystem={calendarSystem}
          onClose={() => onOpenChange(false)}
          onCreate={onCreate}
          onUpdate={onUpdate}
          onDelete={onDelete}
        />
      </DialogContent>
    </Dialog>
  );
}

interface BsDueDatePickerProps {
  value: string;
  todayIso: string;
  onChange: (nextAdIso: string) => void;
}

function BsDueDatePicker({ value, todayIso, onChange }: BsDueDatePickerProps) {
  const baseParts = toBsDate(value || todayIso);
  const years = getBsYearOptions(todayIso);
  const daysInMonth = getBsDaysInMonth(baseParts.year, baseParts.month);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  function updatePart(next: { year?: number; month?: number; day?: number }) {
    const year = next.year ?? baseParts.year;
    const month = next.month ?? baseParts.month;
    const maxDay = getBsDaysInMonth(year, month);
    const day = Math.min(next.day ?? baseParts.day, maxDay);
    onChange(toAdIso(year, month, day));
  }

  if (!value) {
    return (
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onChange(todayIso)}
          className="h-8 text-xs font-normal text-muted-foreground"
        >
          Set BS due date
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Select
        value={String(baseParts.year)}
        onValueChange={(v) => updatePart({ year: Number(v) })}
      >
        <SelectTrigger
          id="issue-due-bs-year"
          aria-label="Due year (BS)"
          className="w-24 text-xs"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper">
          {years.map((year) => (
            <SelectItem key={year} value={String(year)} className="text-xs">
              {year}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={String(baseParts.month)}
        onValueChange={(v) => updatePart({ month: Number(v) })}
      >
        <SelectTrigger
          aria-label="Due month (BS)"
          className="flex-1 text-xs"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper">
          {BS_MONTH_NAMES.map((name, idx) => (
            <SelectItem key={name} value={String(idx + 1)} className="text-xs">
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={String(baseParts.day)}
        onValueChange={(v) => updatePart({ day: Number(v) })}
      >
        <SelectTrigger aria-label="Due day (BS)" className="w-18 text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper">
          {days.map((day) => (
            <SelectItem key={day} value={String(day)} className="text-xs">
              {day}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Clear due date"
        onClick={() => onChange("")}
      >
        <X className="size-3.5" aria-hidden="true" />
      </Button>
    </div>
  );
}

interface TaskDetailFormProps {
  task: Task | null;
  todayIso: string;
  calendarSystem: TaskCalendarSystem;
  onClose: () => void;
  onCreate: (input: TaskCreateInput) => Promise<boolean | void>;
  onUpdate: (id: string, input: TaskUpdateInput) => Promise<boolean | void>;
  onDelete: (id: string) => Promise<boolean | void>;
}

function TaskDetailForm({
  task,
  todayIso,
  calendarSystem,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}: TaskDetailFormProps) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? "todo");
  const [priority, setPriority] = useState<TaskPriority>(
    task?.priority ?? "medium",
  );
  const [dueDate, setDueDate] = useState(task?.dueDate ?? "");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedStatusMeta = getStatusMeta(status);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError("Title is required.");
      return;
    }

    setFormError(null);
    setIsSubmitting(true);

    try {
      const ok = task
        ? await onUpdate(task.id, {
            title: trimmedTitle,
            description,
            status,
            priority,
            dueDate: dueDate || null,
          })
        : await onCreate({
            title: trimmedTitle,
            description,
            status,
            priority,
            dueDate: dueDate || null,
          });

      if (ok === false) {
        setFormError(
          task ? "Failed to save issue." : "Failed to create issue.",
        );
        return;
      }

      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : task
            ? "Failed to save issue."
            : "Failed to create issue.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!task) {
      return;
    }

    setFormError(null);
    setIsSubmitting(true);

    try {
      const ok = await onDelete(task.id);
      if (ok === false) {
        setFormError("Failed to delete issue.");
        return;
      }
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to delete issue.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="issue-title">Title</Label>
        <Input
          id="issue-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Issue summary"
          autoFocus
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="issue-status">Status</Label>
          <Select
            value={status}
            onValueChange={(value) => setStatus(value as TaskStatus)}
          >
            <SelectTrigger id="issue-status" className="w-full text-xs">
              <SelectValue>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className={cn(
                      "size-2 shrink-0 rounded-full",
                      selectedStatusMeta.dotClass,
                    )}
                    aria-hidden="true"
                  />
                  <span>{selectedStatusMeta.label}</span>
                </span>
              </SelectValue>
            </SelectTrigger>
            <SelectContent position="popper">
              {TASK_COLUMNS.map((col) => (
                <SelectItem
                  key={col.status}
                  value={col.status}
                  className="text-xs"
                >
                  <span
                    className={cn(
                      "size-2 shrink-0 rounded-full",
                      col.dotClass,
                    )}
                    aria-hidden="true"
                  />
                  <span>{col.label}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="issue-priority">Priority</Label>
          <Select
            value={priority}
            onValueChange={(value) => setPriority(value as TaskPriority)}
          >
            <SelectTrigger id="issue-priority" className="w-full text-xs">
              <SelectValue>
                <span className="inline-flex items-center gap-1.5">
                  <TaskPriorityIcon priority={priority} />
                  <span>{getPriorityMeta(priority).label}</span>
                </span>
              </SelectValue>
            </SelectTrigger>
            <SelectContent position="popper">
              {TASK_PRIORITIES.map((item) => (
                <SelectItem
                  key={item.value}
                  value={item.value}
                  className="text-xs"
                >
                  <TaskPriorityIcon priority={item.value} />
                  <span>{item.label}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor={calendarSystem === "bs" ? "issue-due-bs-year" : "issue-due"}
        >
          Due date ({calendarSystem.toUpperCase()})
        </Label>
        {calendarSystem === "bs" ? (
          <BsDueDatePicker
            value={dueDate}
            todayIso={todayIso}
            onChange={setDueDate}
          />
        ) : (
          <Input
            id="issue-due"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="text-xs md:text-xs"
          />
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="issue-description">Description</Label>
        <Textarea
          id="issue-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Add details…"
          rows={4}
        />
      </div>

      {formError ? (
        <p role="alert" className="text-xs text-destructive">
          {formError}
        </p>
      ) : null}

      <DialogFooter className="flex-row items-center justify-between gap-2 sm:justify-between">
        {task ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isSubmitting}
            onClick={() => void handleDelete()}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 aria-hidden="true" />
            <span>Delete</span>
          </Button>
        ) : (
          <span />
        )}

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isSubmitting}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={isSubmitting}>
            {task ? "Save" : "Create"}
          </Button>
        </div>
      </DialogFooter>
    </form>
  );
}

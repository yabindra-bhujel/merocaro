import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TasksView } from "./tasks-view";

const mockState = vi.hoisted(() => ({
  store: new Map<
    string,
    {
      id: string;
      issueNumber: number;
      title: string;
      description: string;
      status: "todo" | "in_progress" | "done";
      priority: "low" | "medium" | "high";
      dueDate: string | null;
      createdAt: string;
      updatedAt: string;
    }
  >(),
  seq: 1,
  failNextUpdate: false,
}));

vi.mock("../data/sqlite-task-repository", () => ({
  createSqliteTaskRepository: () => ({
    async list() {
      return [...mockState.store.values()];
    },
    async create(input: {
      title: string;
      description?: string;
      status?: "todo" | "in_progress" | "done";
      priority?: "low" | "medium" | "high";
      dueDate?: string | null;
    }) {
      const now = "2026-12-30T00:00:00Z";
      const task = {
        id: `t-${mockState.seq}`,
        issueNumber: mockState.seq++,
        title: input.title,
        description: input.description ?? "",
        status: input.status ?? "todo",
        priority: input.priority ?? "medium",
        dueDate: input.dueDate ?? null,
        createdAt: now,
        updatedAt: now,
      };
      mockState.store.set(task.id, task);
      return task;
    },
    async update(
      id: string,
      input: {
        title: string;
        description: string;
        status: "todo" | "in_progress" | "done";
        priority: "low" | "medium" | "high";
        dueDate: string | null;
      },
    ) {
      if (mockState.failNextUpdate) {
        mockState.failNextUpdate = false;
        throw new Error("DB write failed");
      }
      const updated = { ...mockState.store.get(id)!, ...input };
      mockState.store.set(id, updated);
      return updated;
    },
    async moveStatus(id: string, status: "todo" | "in_progress" | "done") {
      const updated = { ...mockState.store.get(id)!, status };
      mockState.store.set(id, updated);
      return updated;
    },
    async remove(id: string) {
      mockState.store.delete(id);
    },
  }),
}));

describe("TasksView", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockState.store.clear();
    mockState.seq = 1;
    mockState.failNextUpdate = false;
  });

  it("renders board columns, creates/edits/drags issues, switches to flat list with inline status change, and filters", async () => {
    const user = userEvent.setup();
    render(<TasksView />);

    const todoCol = screen.getByRole("region", { name: "To Do" });
    const inProgressCol = screen.getByRole("region", { name: "In Progress" });
    const doneCol = screen.getByRole("region", { name: "Done" });
    expect(todoCol).toBeVisible();
    expect(inProgressCol).toBeVisible();
    expect(doneCol).toBeVisible();

    // Quick-create inside To Do column via header + button
    await user.click(
      within(todoCol).getByRole("button", { name: "Create in To Do" }),
    );
    await user.type(
      screen.getByRole("textbox", { name: "New To Do issue title" }),
      "Design landing page{Enter}",
    );
    const card = await within(todoCol).findByRole("button", {
      name: /Design landing page/,
    });
    expect(card).toHaveTextContent("TSK-1");

    // Drag card from To Do to In Progress
    const dataTransfer = {
      data: {} as Record<string, string>,
      setData(k: string, v: string) {
        this.data[k] = v;
      },
      getData(k: string) {
        return this.data[k] ?? "";
      },
      effectAllowed: "move",
      dropEffect: "move",
    };
    fireEvent.dragStart(card, { dataTransfer });
    fireEvent.dragOver(inProgressCol, { dataTransfer });
    fireEvent.drop(inProgressCol, { dataTransfer });

    const movedCard = await within(inProgressCol).findByRole("button", {
      name: /Design landing page/,
    });

    // Open detail dialog and update status to Done + priority High using shadcn Select
    await user.click(movedCard);
    const dialog = await screen.findByRole("dialog");

    await user.click(within(dialog).getByLabelText("Status"));
    await user.click(await screen.findByRole("option", { name: "Done" }));

    await user.click(within(dialog).getByLabelText("Priority"));
    await user.click(await screen.findByRole("option", { name: "High" }));

    // Simulate failed save first and confirm dialog shows inline error and stays open
    mockState.failNextUpdate = true;
    await user.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Failed to save issue.",
    );

    // Retry save cleanly
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    expect(
      await within(doneCol).findByRole("button", {
        name: /Design landing page/,
      }),
    ).toHaveTextContent("High");

    // Switch to List view (flat single list) and change status inline
    await user.click(screen.getByRole("button", { name: "List view" }));
    const issuesList = screen.getByRole("list", { name: "Issues" });
    expect(
      within(issuesList).getByRole("button", { name: /TSK-1/ }),
    ).toBeVisible();
    expect(
      screen.queryByRole("heading", { name: "To Do" }),
    ).not.toBeInTheDocument();

    const statusTrigger = within(issuesList).getByRole("combobox", {
      name: "Status for TSK-1",
    });
    expect(statusTrigger).toHaveTextContent("Done");
    await user.click(statusTrigger);
    await user.click(await screen.findByRole("option", { name: "To Do" }));
    expect(statusTrigger).toHaveTextContent("To Do");

    // Search filters out non-matching issues and Reset restores them
    const searchInput = screen.getByRole("searchbox", {
      name: "Search issues",
    });
    await user.type(searchInput, "nonexistent");
    expect(screen.getByText("No matching issues")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(
      screen.getByRole("button", { name: /Design landing page/ }),
    ).toBeVisible();
  });

  it("uses BS due date labels and picker when calendar system is BS", async () => {
    window.localStorage.setItem("slate.calendar.system", "bs");
    mockState.store.set("t-1", {
      id: "t-1",
      issueNumber: 1,
      title: "Dashain prep",
      description: "",
      status: "todo",
      priority: "medium",
      dueDate: "2027-01-15",
      createdAt: "2026-12-30T00:00:00Z",
      updatedAt: "2026-12-30T00:00:00Z",
    });

    const user = userEvent.setup();
    render(<TasksView />);

    const card = await screen.findByRole("button", { name: /Dashain prep/ });
    expect(card).toHaveTextContent("Mag 1");

    await user.click(card);
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Due date (BS)")).toBeVisible();
    expect(
      within(dialog).getByRole("combobox", { name: "Due month (BS)" }),
    ).toHaveTextContent("Magh");
  });
});

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { NotesView } from "~/features/notes";
import { SettingsView } from "~/features/settings";
import { TasksView } from "~/features/tasks";

import { WorkspaceEmptyState, WorkspaceFrame } from "./workspace-frame";

describe("workspace-frame and placeholder feature views", () => {
  it("renders WorkspaceFrame and WorkspaceEmptyState with custom className", () => {
    render(
      <WorkspaceFrame className="custom-frame">
        <WorkspaceEmptyState
          icon={<span>icon</span>}
          title="Sample"
          description="Sample description"
        />
      </WorkspaceFrame>,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Sample" })).toBeVisible();
    expect(screen.getByText("Sample description")).toBeVisible();
    expect(
      screen.getByRole("heading", { level: 1, name: "Sample" }).closest(".custom-frame"),
    ).not.toBeNull();
  });

  it("renders each placeholder feature view cleanly", () => {
    const cases = [
      { Component: TasksView, heading: "Tasks" },
      { Component: NotesView, heading: "Notes" },
      { Component: SettingsView, heading: "Settings" },
    ];

    for (const { Component, heading } of cases) {
      const { unmount } = render(<Component />);
      expect(
        screen.getByRole("heading", { level: 1, name: heading }),
      ).toBeVisible();
      unmount();
    }
  });
});

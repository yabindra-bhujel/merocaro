import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { FilterTabs, type FilterTabItem } from "./filter-tabs";

type SampleFilter = "all" | "active" | "archived";

const SAMPLE_TABS: readonly FilterTabItem<SampleFilter>[] = [
  { id: "all", label: "All", count: 3 },
  { id: "active", label: "Active", count: 2 },
  { id: "archived", label: "Archived", count: 0 },
];

describe("FilterTabs", () => {
  it("renders a tablist with aria-label and tabs with aria-selected", () => {
    render(
      <FilterTabs
        ariaLabel="Sample filters"
        tabs={SAMPLE_TABS}
        value="active"
        onChange={vi.fn()}
      />,
    );

    const tablist = screen.getByRole("tablist", { name: "Sample filters" });
    const tabs = within(tablist).getAllByRole("tab");

    expect(tabs).toHaveLength(3);
    expect(within(tablist).getByRole("tab", { name: "All (3)" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
    expect(within(tablist).getByRole("tab", { name: "Active (2)" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(within(tablist).getByRole("tab", { name: "Archived (0)" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
  });

  it("calls onChange when clicking another tab", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <FilterTabs ariaLabel="Sample filters" tabs={SAMPLE_TABS} value="all" onChange={onChange} />,
    );

    await user.click(screen.getByRole("tab", { name: "Archived (0)" }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("archived");
  });

  it("renders parens count format by default and omits count when undefined", () => {
    const tabs: readonly FilterTabItem<"all" | "draft">[] = [
      { id: "all", label: "All", count: 3 },
      { id: "draft", label: "Draft" },
    ];

    render(<FilterTabs ariaLabel="Status filters" tabs={tabs} value="all" onChange={vi.fn()} />);

    expect(screen.getByRole("tab", { name: "All (3)" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Draft" })).toBeInTheDocument();
  });

  it("renders badge count format and omits zero counts", () => {
    render(
      <FilterTabs
        ariaLabel="Document type tabs"
        tabs={SAMPLE_TABS}
        value="all"
        onChange={vi.fn()}
        size="md"
        countFormat="badge"
      />,
    );

    const allTab = screen.getByRole("tab", { name: /^All/ });
    expect(allTab).toHaveAttribute("aria-selected", "true");
    expect(within(allTab).getByText("All")).toBeInTheDocument();
    expect(within(allTab).getByText("3")).toHaveClass("font-mono", "tabular-nums");

    const archivedTab = screen.getByRole("tab", { name: "Archived" });
    expect(within(archivedTab).queryByText("0")).toBeNull();
  });
});

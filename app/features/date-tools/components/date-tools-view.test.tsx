import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { DateToolsView } from "./date-tools-view";

describe("DateToolsView", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("converts single and batch BS/AD dates on the converter view", async () => {
    const user = userEvent.setup();
    render(<DateToolsView tab="converter" />);

    expect(
      screen.getByRole("heading", { name: "Converter" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "BS → AD" }));
    const singleInput = screen.getByLabelText(/BS Date/);
    await user.clear(singleInput);
    await user.type(singleInput, "2083-09-15");

    expect(screen.getByText("2026-12-30")).toBeInTheDocument();

    const batchInput = screen.getByLabelText(/Batch Conversion/);
    await user.type(batchInput, "2083-01-01\n2083-09-99");

    expect(screen.getByText("2026-04-14")).toBeInTheDocument();
    expect(screen.getByText(/1 invalid/)).toBeInTheDocument();
  });

  it("computes age and date difference on the calculator view", async () => {
    const user = userEvent.setup();
    render(<DateToolsView tab="calculator" />);

    expect(
      screen.getByRole("heading", { name: "Age & Duration" }),
    ).toBeInTheDocument();

    const diffButton = screen.getByRole("button", { name: "Date Difference" });
    await user.click(diffButton);
    expect(diffButton).toHaveAttribute("aria-pressed", "true");

    const startInput = screen.getByLabelText("Start Date");
    const endInput = screen.getByLabelText("End Date");

    await user.clear(startInput);
    await user.type(startInput, "2026-01-01");
    await user.clear(endInput);
    await user.type(endInput, "2026-01-16");

    expect(screen.getAllByText("15").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/2 weeks, 1 day/)).toBeInTheDocument();

    const offsetButton = screen.getByRole("button", { name: "Add / Subtract" });
    await user.click(offsetButton);
    expect(offsetButton).toHaveAttribute("aria-pressed", "true");

    const startDate = screen.getByLabelText("Start Date");
    await user.clear(startDate);
    await user.type(startDate, "2026-12-01");

    const amount = screen.getByLabelText("Offset");
    await user.clear(amount);
    await user.type(amount, "10");

    expect(screen.getByText("2026-12-11")).toBeInTheDocument();
  });
});

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { SalaryTaxView } from "./salary-tax-view";

describe("SalaryTaxView", () => {
  it("calculates live tax without fiscal-year selectors or filler copy", async () => {
    const user = userEvent.setup();
    render(<SalaryTaxView />);

    expect(
      screen.getByRole("heading", { name: "Salary & Tax" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("combobox", { name: "Fiscal year" }),
    ).not.toBeInTheDocument();

    // Default: 1,00,000/month = 12,00,000/yr => 10,000 + 20,000 = 30,000 tax
    expect(screen.getAllByText("Rs. 30,000").length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText("−Rs. 0")).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("checkbox", { name: /SSF contributor/i }),
    );
    expect(screen.getAllByText("Rs. 20,000").length).toBeGreaterThanOrEqual(1);

    await user.click(
      screen.getByRole("checkbox", { name: /Female rebate/i }),
    );
    expect(screen.getAllByText("Rs. 18,000").length).toBeGreaterThanOrEqual(1);
  });

  it("expands More deductions and applies house insurance, medical credit, and disability", async () => {
    const user = userEvent.setup();
    render(<SalaryTaxView />);

    const moreToggle = screen.getByRole("button", { name: "More deductions" });
    expect(moreToggle).toHaveAttribute("aria-expanded", "false");

    await user.click(moreToggle);
    expect(moreToggle).toHaveAttribute("aria-expanded", "true");

    // 12,00,000 - 10,000 house ins = 11,90,000 => 10,000 + 19,000 = 29,000 tax
    await user.type(screen.getByLabelText("House Ins."), "10000");
    expect(screen.getAllByText("Rs. 29,000").length).toBeGreaterThanOrEqual(1);

    // 10,000 medical expenses => 15% = 1,500 credit => 27,500 net tax
    await user.type(screen.getByLabelText("Medical Exp."), "10000");
    expect(screen.getByText("Medical Credit")).toBeVisible();
    expect(screen.getAllByText("Rs. 27,500").length).toBeGreaterThanOrEqual(1);

    // Disability expands first slab to 15,00,000 => 11,90,000 * 1% = 11,900 - 1,500 = 10,400
    await user.click(
      screen.getByRole("checkbox", { name: /Disability/i }),
    );
    expect(screen.getAllByText("Rs. 10,400").length).toBeGreaterThanOrEqual(1);
  });

  it("opens and closes detail popover when clicking the circular ? button", async () => {
    const user = userEvent.setup();
    render(<SalaryTaxView />);

    const hintButton = screen.getByRole("button", {
      name: "About SSF / EPF / CIT",
    });
    expect(
      screen.queryByText(/Combined cap: lowest of actual contribution/i),
    ).not.toBeInTheDocument();

    await user.click(hintButton);
    expect(
      screen.getByText(/Combined cap: lowest of actual contribution/i),
    ).toBeVisible();

    await user.keyboard("{Escape}");
    expect(
      screen.queryByText(/Combined cap: lowest of actual contribution/i),
    ).not.toBeInTheDocument();

    // Effective Rate also exposes a circular ? hint
    await user.click(
      screen.getByRole("button", { name: "About Effective Rate" }),
    );
    expect(
      screen.getByText(/Annual Tax ÷ Gross Income × 100/i),
    ).toBeVisible();
  });

  it("converts salary on Monthly/Annual toggle, flags invalid input, and resets state", async () => {
    const user = userEvent.setup();
    render(<SalaryTaxView />);

    expect(
      screen.queryByRole("button", { name: "Reset" }),
    ).not.toBeInTheDocument();

    const salaryInput = screen.getByLabelText("Salary (NPR)");
    await user.click(screen.getByRole("button", { name: "Annual" }));
    // 1,00,000 * 12 = 12,00,000 — tax remains Rs. 30,000
    expect(salaryInput).toHaveValue("12,00,000");
    expect(screen.getAllByText("Rs. 30,000").length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole("button", { name: "Monthly" }));
    expect(salaryInput).toHaveValue("1,00,000");

    // Non-numeric input sets aria-invalid without crashing
    await user.clear(salaryInput);
    await user.type(salaryInput, "abc");
    expect(salaryInput).toHaveAttribute("aria-invalid", "true");

    // Reset button restores default salary and disappears
    const resetButton = screen.getByRole("button", { name: "Reset" });
    await user.click(resetButton);
    expect(salaryInput).toHaveValue("1,00,000");
    expect(salaryInput).toHaveAttribute("aria-invalid", "false");
    expect(
      screen.queryByRole("button", { name: "Reset" }),
    ).not.toBeInTheDocument();
  });
});

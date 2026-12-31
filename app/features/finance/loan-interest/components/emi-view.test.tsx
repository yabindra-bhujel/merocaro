import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import { EmiView } from "./emi-view";

function renderEmi() {
  return render(
    <MemoryRouter initialEntries={["/finance/emi"]}>
      <EmiView />
    </MemoryRouter>,
  );
}

describe("EmiView", () => {
  it("renders default EMI, toggles Yearly/Monthly schedule, and resets", async () => {
    const user = userEvent.setup();
    renderEmi();

    expect(
      screen.getByRole("heading", { name: "Loan & Interest" }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "EMI" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByText("Rs. 13,493.50")).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Year" })).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Reset" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Monthly" }));
    expect(screen.getByRole("columnheader", { name: "Month" })).toBeVisible();
    expect(screen.getAllByRole("row")).toHaveLength(121); // header + 120 months

    await user.click(screen.getByRole("button", { name: "Months" }));
    expect(screen.getByLabelText("Tenure")).toHaveValue("120");
    expect(screen.getByRole("button", { name: "Reset" })).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByLabelText("Tenure")).toHaveValue("10");
    expect(
      screen.queryByRole("button", { name: "Reset" }),
    ).not.toBeInTheDocument();
  });

  it("flags invalid interest rate and shows empty message for zero loan amount", async () => {
    const user = userEvent.setup();
    renderEmi();

    const rateInput = screen.getByLabelText("Interest Rate (% / yr)");
    await user.clear(rateInput);
    await user.type(rateInput, "150");
    expect(rateInput).toHaveAttribute("aria-invalid", "true");

    const principalInput = screen.getByLabelText("Loan Amount (NPR)");
    await user.clear(principalInput);
    expect(
      screen.getByText("Enter a positive loan amount and tenure."),
    ).toBeVisible();
  });
});

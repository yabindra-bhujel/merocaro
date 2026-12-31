import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import { InterestView } from "./interest-view";

function renderInterest() {
  return render(
    <MemoryRouter initialEntries={["/finance/emi/interest"]}>
      <InterestView />
    </MemoryRouter>,
  );
}

describe("InterestView", () => {
  it("switches between Simple/Compound, rate units, and Duration/Dates modes", async () => {
    const user = userEvent.setup();
    renderInterest();

    expect(screen.getByRole("link", { name: "Interest" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getAllByText("Rs. 12,000.00").length).toBeGreaterThanOrEqual(
      1,
    );

    // Toggle to Rs./100/mo: 12%/yr converts to Rs. 1/100/mo, interest stays Rs. 12,000.00
    await user.click(screen.getByRole("button", { name: "Rs./100/mo" }));
    expect(screen.getByLabelText("Rate")).toHaveValue("1");

    // Compound reveals compounding selector
    await user.click(screen.getByRole("button", { name: "Compound" }));
    expect(screen.getByLabelText("Compounding")).toBeVisible();

    // Switching to Dates shows From/To inputs
    await user.click(screen.getByRole("button", { name: "Dates" }));
    expect(screen.getByLabelText(/From \(/i)).toBeVisible();
    expect(screen.getByLabelText(/To \(/i)).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByLabelText("Rate")).toHaveValue("12");
    expect(
      screen.queryByRole("button", { name: "Reset" }),
    ).not.toBeInTheDocument();
  });
});

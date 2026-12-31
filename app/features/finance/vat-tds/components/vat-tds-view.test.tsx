import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { VatTdsView } from "./vat-tds-view";

describe("VatTdsView", () => {
  it("calculates Add/Extract/No VAT and selects TDS categories with auto VAT mode", async () => {
    const user = userEvent.setup();
    render(<VatTdsView />);

    expect(screen.getByRole("heading", { name: "VAT & TDS" })).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Reset" }),
    ).not.toBeInTheDocument();

    // Default: 1,00,000 + 13% VAT (13,000) - 1.5% TDS (1,500) = 1,11,500
    expect(screen.getAllByText("Rs. 1,11,500").length).toBeGreaterThanOrEqual(
      1,
    );

    // Switch to Extract VAT with 1,13,000 invoice total
    await user.click(screen.getByRole("button", { name: "Extract VAT" }));
    const amountInput = screen.getByLabelText("Invoice Total (NPR)");
    await user.clear(amountInput);
    await user.type(amountInput, "113000");
    expect(screen.getAllByText("Rs. 1,00,000").length).toBeGreaterThanOrEqual(
      1,
    );
    expect(screen.getAllByText("Rs. 13,000").length).toBeGreaterThanOrEqual(1);

    // Selecting Dividend auto-switches VAT mode to No VAT and exposes Final hint
    await user.click(screen.getByRole("button", { name: /Dividend/i }));
    expect(screen.getByRole("button", { name: "No VAT" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getAllByText("Rs. 5,650").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("button", { name: "Reset" })).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(
      screen.queryByRole("button", { name: "Reset" }),
    ).not.toBeInTheDocument();
  });

  it("copies voucher summary, opens Final hint, and flags contract amounts below threshold", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(<VatTdsView />);

    await user.click(
      screen.getByRole("button", { name: "Copy voucher summary" }),
    );
    expect(writeText).toHaveBeenCalledWith(
      expect.stringContaining("Pay Vendor: Rs. 1,11,500"),
    );
    expect(writeText).toHaveBeenCalledWith(
      expect.stringContaining("Deposit to IRD: Rs. 1,500"),
    );

    await user.click(screen.getByRole("button", { name: /Contract \/ Supply/i }));
    const amountInput = screen.getByLabelText("Base Amount (NPR)");
    await user.clear(amountInput);
    await user.type(amountInput, "40000");
    expect(screen.getByText("Below Rs. 50,000")).toBeVisible();

    await user.click(
      screen.getByRole("button", { name: "About Final Withholding Tax" }),
    );
    expect(screen.getByText(/settle income tax at source/i)).toBeVisible();
  });

  it("shows custom TDS rate input when Custom rate is selected and flags invalid rate", async () => {
    const user = userEvent.setup();
    render(<VatTdsView />);

    await user.click(screen.getByRole("combobox", { name: "TDS Category" }));
    await user.click(screen.getByRole("option", { name: "Custom rate" }));

    const rateInput = screen.getByLabelText("Rate (%)");
    await user.type(rateInput, "150");
    expect(rateInput).toHaveAttribute("aria-invalid", "true");

    await user.clear(rateInput);
    await user.type(rateInput, "10");
    expect(rateInput).toHaveAttribute("aria-invalid", "false");
    // 10% of 1,00,000 base = 10,000 TDS => 1,03,000 net payable
    expect(screen.getAllByText("Rs. 1,03,000").length).toBeGreaterThanOrEqual(
      1,
    );
  });
});

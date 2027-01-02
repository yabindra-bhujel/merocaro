import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { CurrencyNumberFormat } from "~/lib/currency";

import { AmountInput } from "./amount-input";

function ControlledAmountInput({
  numberFormat,
  onValueChange,
  label = "Amount",
}: {
  numberFormat: CurrencyNumberFormat;
  onValueChange?: (value: string) => void;
  label?: string;
}) {
  const [value, setValue] = useState("");
  return (
    <AmountInput
      aria-label={label}
      value={value}
      numberFormat={numberFormat}
      onValueChange={(next) => {
        setValue(next);
        onValueChange?.(next);
      }}
    />
  );
}

describe("AmountInput", () => {
  it("applies decimal inputMode, numeric typography, and size variants", () => {
    render(
      <>
        <AmountInput
          aria-label="Default amount"
          value=""
          onValueChange={vi.fn()}
          numberFormat="nepal"
        />
        <AmountInput
          aria-label="Compact amount"
          size="compact"
          value=""
          onValueChange={vi.fn()}
          numberFormat="nepal"
        />
      </>,
    );

    const defaultInput = screen.getByLabelText("Default amount");
    expect(defaultInput).toHaveAttribute("inputmode", "decimal");
    const defaultClasses = defaultInput.className.split(/\s+/);
    expect(defaultClasses).toContain("font-mono");
    expect(defaultClasses).toContain("tabular-nums");
    expect(defaultClasses).toContain("text-base");
    expect(defaultClasses).toContain("md:text-sm");

    const compactInput = screen.getByLabelText("Compact amount");
    expect(compactInput).toHaveAttribute("inputmode", "decimal");
    const compactClasses = compactInput.className.split(/\s+/);
    expect(compactClasses).toContain("font-mono");
    expect(compactClasses).toContain("tabular-nums");
    expect(compactClasses).toContain("text-base");
    expect(compactClasses).toContain("md:text-xs");
    expect(compactClasses).not.toContain("text-xs");
  });

  it("formats user input with Nepal lakh/crore grouping", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(<ControlledAmountInput numberFormat="nepal" onValueChange={handleChange} />);

    const input = screen.getByLabelText("Amount");
    await user.type(input, "125000");

    expect(input).toHaveValue("1,25,000");
    expect(handleChange).toHaveBeenLastCalledWith("1,25,000");
  });

  it("formats user input with international grouping", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(<ControlledAmountInput numberFormat="intl" onValueChange={handleChange} />);

    const input = screen.getByLabelText("Amount");
    await user.type(input, "125000");

    expect(input).toHaveValue("125,000");
    expect(handleChange).toHaveBeenLastCalledWith("125,000");
  });
});

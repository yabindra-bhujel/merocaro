import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { NumberToWordsView } from "./number-to-words-view";

describe("NumberToWordsView", () => {
  it("converts entered amounts into English and Nepali cheque words and updates live", async () => {
    const user = userEvent.setup();
    render(<NumberToWordsView />);

    const input = screen.getByLabelText("Amount");
    await user.clear(input);
    await user.type(input, "1234567.50");

    expect(
      screen.getAllByText(
        "Rupees Twelve Lakh Thirty Four Thousand Five Hundred Sixty Seven and Fifty Paisa Only",
      ).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByText("बाह्र लाख चौंतीस हजार पाँच सय सतसट्ठी रुपैयाँ पचास पैसा मात्र"),
    ).toBeInTheDocument();
  });

  it("accepts Devanagari numerals and switches between Cheque and Plain words modes", async () => {
    const user = userEvent.setup();
    render(<NumberToWordsView />);

    const input = screen.getByLabelText("Amount");
    await user.clear(input);
    await user.type(input, "२५०००");

    expect(screen.getAllByText("Rupees Twenty Five Thousand Only").length).toBeGreaterThan(0);
    expect(screen.getByText("पच्चीस हजार रुपैयाँ मात्र")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Plain words" }));
    expect(screen.getByText("Twenty Five Thousand")).toBeInTheDocument();
    expect(screen.getByText("पच्चीस हजार")).toBeInTheDocument();
  });

  it("supports uppercase formatting and international grouping", async () => {
    const user = userEvent.setup();
    render(<NumberToWordsView />);

    const input = screen.getByLabelText("Amount");
    await user.clear(input);
    await user.type(input, "1000000");

    await user.click(screen.getByRole("button", { name: "Million / Billion" }));
    await user.click(screen.getByRole("button", { name: "UPPER" }));

    expect(screen.getAllByText("RUPEES ONE MILLION ONLY").length).toBeGreaterThan(0);
  });
});

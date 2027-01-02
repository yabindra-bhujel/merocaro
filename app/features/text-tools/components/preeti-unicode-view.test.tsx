import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { PreetiUnicodeView } from "./preeti-unicode-view";

describe("PreetiUnicodeView", () => {
  it("converts Preeti text live into Nepali Unicode and supports swapping direction", async () => {
    const user = userEvent.setup();
    render(<PreetiUnicodeView />);

    const input = screen.getByLabelText("Preeti");
    const output = screen.getByLabelText("Nepali Unicode");

    await user.type(input, "g]kfn ;/sf/");
    expect(output).toHaveValue("नेपाल सरकार");

    await user.click(screen.getByRole("button", { name: "Swap" }));
    expect(screen.getByLabelText("Nepali Unicode")).toHaveValue("नेपाल सरकार");
    expect(screen.getByLabelText("Preeti")).toHaveValue("g]kfn ;/sf/");
  });

  it("shows a mismatch hint when Unicode is typed in Preeti -> Unicode mode and switches cleanly", async () => {
    const user = userEvent.setup();
    render(<PreetiUnicodeView />);

    const input = screen.getByLabelText("Preeti");
    await user.type(input, "नेपाल");

    const switchButton = screen.getByRole("button", { name: "Switch to Unicode → Preeti" });
    expect(switchButton).toBeInTheDocument();

    await user.click(switchButton);
    expect(screen.getByLabelText("Preeti")).toHaveValue("g]kfn");
  });

  it("fills a sample preset and converts it immediately", async () => {
    const user = userEvent.setup();
    render(<PreetiUnicodeView />);

    await user.click(screen.getByRole("button", { name: "Official notice" }));
    expect(screen.getByLabelText("Nepali Unicode")).toHaveValue(
      "नेपाल सरकार, अर्थ मन्त्रालय, काठमाडौँ ।",
    );
  });
});

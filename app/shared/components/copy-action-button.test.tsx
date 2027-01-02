import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CopyActionButton } from "./copy-action-button";

describe("CopyActionButton", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("copies text via navigator.clipboard.writeText, shows Copied feedback, announces via status, and resets after timeout", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(<CopyActionButton text="2026-12-30" label="Copy result" />);

    const button = screen.getByRole("button", { name: "Copy result" });
    expect(button).not.toHaveAttribute("data-copied");

    await act(async () => {
      fireEvent.click(button);
      await Promise.resolve();
    });

    expect(writeText).toHaveBeenCalledWith("2026-12-30");
    expect(button).toHaveTextContent("Copied");
    expect(button).toHaveAttribute("data-copied", "");
    expect(screen.getByRole("status")).toHaveTextContent(/Copied/);

    act(() => {
      vi.advanceTimersByTime(1800);
    });

    expect(button).toHaveTextContent("Copy result");
    expect(button).not.toHaveAttribute("data-copied");
    expect(screen.getByRole("status")).toHaveTextContent("");
  });

  it("disables the button when text is empty/whitespace or disabled prop is true", () => {
    const { rerender } = render(<CopyActionButton text="   " label="Copy" />);
    expect(screen.getByRole("button", { name: "Copy" })).toBeDisabled();

    rerender(<CopyActionButton text="2026-12-30" label="Copy" disabled />);
    expect(screen.getByRole("button", { name: "Copy" })).toBeDisabled();

    rerender(<CopyActionButton text="2026-12-30" label="Copy" disabled={false} />);
    expect(screen.getByRole("button", { name: "Copy" })).toBeEnabled();
  });

  it("supports icon-only mode with size='icon' and ariaLabel", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(<CopyActionButton text="2083-09-18" ariaLabel="Copy BS date" size="icon" />);

    const button = screen.getByRole("button", { name: "Copy BS date" });
    expect(button).toHaveTextContent("");
    expect(button.querySelector("svg")).toHaveClass("size-4");

    await act(async () => {
      fireEvent.click(button);
      await Promise.resolve();
    });

    expect(writeText).toHaveBeenCalledWith("2083-09-18");
    expect(button).toHaveAttribute("data-copied", "");
    expect(button.querySelector("svg")).toHaveClass("size-4");
  });
});

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Mail } from "lucide-react";
import { describe, expect, it, vi } from "vitest";

import { IconInput } from "./icon-input";
import { SearchInput } from "./search-input";

describe("shared input components", () => {
  it("renders IconInput with leading icon, padding, and CVA variants", () => {
    render(
      <IconInput
        icon={Mail}
        aria-label="Email"
        size="compact"
        numeric
        placeholder="you@example.com"
      />,
    );

    const input = screen.getByLabelText("Email");
    const classes = input.className.split(/\s+/);
    expect(classes).toContain("pl-8");
    expect(classes).toContain("text-base");
    expect(classes).toContain("md:text-xs");
    expect(classes).toContain("font-mono");
    expect(classes).toContain("tabular-nums");
  });

  it("renders SearchInput with clear button only when non-empty and clears on click", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    const { rerender } = render(
      <SearchInput
        value=""
        onValueChange={handleChange}
        aria-label="Search items"
        placeholder="Search…"
      />,
    );

    expect(screen.queryByRole("button", { name: "Clear search" })).toBeNull();

    await user.type(screen.getByLabelText("Search items"), "a");
    expect(handleChange).toHaveBeenCalledWith("a");

    rerender(
      <SearchInput
        value="rent"
        onValueChange={handleChange}
        aria-label="Search items"
        placeholder="Search…"
      />,
    );

    const clearButton = screen.getByRole("button", { name: "Clear search" });
    await user.click(clearButton);
    expect(handleChange).toHaveBeenCalledWith("");
  });
});

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Label } from "./label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";

describe("Label and Select CVA variants", () => {
  it("applies Label size and tone variants", () => {
    render(
      <>
        <Label htmlFor="a">Default label</Label>
        <Label htmlFor="b" size="sm" tone="muted">
          Field label
        </Label>
        <Label htmlFor="c" size="xs" tone="muted">
          Compact label
        </Label>
      </>,
    );

    expect(screen.getByText("Default label").className.split(/\s+/)).toContain("text-sm");

    const fieldClasses = screen.getByText("Field label").className.split(/\s+/);
    expect(fieldClasses).toContain("text-xs");
    expect(fieldClasses).toContain("text-muted-foreground");

    const compactClasses = screen.getByText("Compact label").className.split(/\s+/);
    expect(compactClasses).toContain("text-[11px]");
    expect(compactClasses).toContain("text-muted-foreground");
  });

  it("applies SelectTrigger compact and tight variants", () => {
    render(
      <>
        <Select defaultValue="a">
          <SelectTrigger aria-label="Compact select" size="compact">
            <SelectValue />
          </SelectTrigger>
          <SelectContent size="compact">
            <SelectItem value="a">Option A</SelectItem>
          </SelectContent>
        </Select>
        <Select defaultValue="b">
          <SelectTrigger aria-label="Tight select" size="tight">
            <SelectValue />
          </SelectTrigger>
          <SelectContent size="compact">
            <SelectItem value="b">Option B</SelectItem>
          </SelectContent>
        </Select>
      </>,
    );

    const compactTrigger = screen.getByRole("combobox", { name: "Compact select" });
    expect(compactTrigger).toHaveAttribute("data-size", "compact");
    expect(compactTrigger.className.split(/\s+/)).toContain("h-8");
    expect(compactTrigger.className.split(/\s+/)).toContain("text-xs");

    const tightTrigger = screen.getByRole("combobox", { name: "Tight select" });
    expect(tightTrigger).toHaveAttribute("data-size", "tight");
    expect(tightTrigger.className.split(/\s+/)).toContain("md:h-7");
    expect(tightTrigger.className.split(/\s+/)).toContain("text-xs");
  });

  it("propagates compact sizing from SelectContent to SelectItem", () => {
    render(
      <Select defaultValue="a" open>
        <SelectTrigger aria-label="Open select" size="compact">
          <SelectValue />
        </SelectTrigger>
        <SelectContent size="compact">
          <SelectItem value="a">Option A</SelectItem>
        </SelectContent>
      </Select>,
    );

    const listbox = screen.getByRole("listbox");
    expect(listbox.closest('[data-slot="select-content"]')).toHaveAttribute("data-size", "compact");
    const option = screen.getByRole("option", { name: "Option A" });
    expect(option.className.split(/\s+/)).toContain(
      "group-data-[size=compact]/select-content:text-xs",
    );
  });
});

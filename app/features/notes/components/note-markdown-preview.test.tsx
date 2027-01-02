import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { NoteMarkdownPreview } from "./note-markdown-preview";

describe("NoteMarkdownPreview", () => {
  it("renders GFM tables, strikethrough, nested lists, inline nested formatting, and safe links", () => {
    const markdown = [
      "## Summary",
      "Keep **bold with `code`** and ~~legacy~~ items.",
      "",
      "| Item | Cost |",
      "| --- | --- |",
      "| Rent | 25,000 |",
      "",
      "- Parent",
      "  - Nested child",
      "",
      "[Docs](https://example.com) and [Bad](javascript:alert(1))",
    ].join("\n");

    render(<NoteMarkdownPreview content={markdown} />);

    expect(screen.getByRole("heading", { level: 2, name: "Summary" })).toBeVisible();
    expect(screen.getByText("code").tagName).toBe("CODE");
    expect(screen.getByText("legacy").tagName).toBe("DEL");
    expect(screen.getByRole("table")).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Item" })).toBeVisible();
    expect(screen.getByRole("cell", { name: "25,000" })).toBeVisible();
    expect(screen.getByText("Nested child")).toBeVisible();
    expect(screen.getByRole("link", { name: "Docs" })).toHaveAttribute(
      "href",
      "https://example.com",
    );
    expect(screen.queryByRole("link", { name: "Bad" })).not.toBeInTheDocument();
  });

  it("maps interactive checkbox clicks to the right checklist index ignoring code fences", async () => {
    const onToggle = vi.fn();
    const markdown = [
      "```md",
      "- [ ] Ignored inside fence",
      "```",
      "- [x] First real task",
      "- [ ] Second real task",
    ].join("\n");

    const user = userEvent.setup();
    render(<NoteMarkdownPreview content={markdown} onToggleChecklist={onToggle} />);

    const checkboxes = screen.getAllByRole("checkbox");
    expect(checkboxes).toHaveLength(2);
    expect(checkboxes[0]).toBeChecked();
    expect(checkboxes[1]).not.toBeChecked();

    await user.click(checkboxes[1]);
    expect(onToggle).toHaveBeenCalledWith(1);

    await user.click(checkboxes[0]);
    expect(onToggle).toHaveBeenCalledWith(0);
  });

  it("renders raw HTML safely as inert text and shows empty message for blank input", () => {
    const { rerender } = render(<NoteMarkdownPreview content={"<script>alert(1)</script>"} />);
    expect(screen.getByText("<script>alert(1)</script>")).toBeVisible();

    rerender(<NoteMarkdownPreview content="   " />);
    expect(screen.getByText("Nothing written yet.")).toBeVisible();
  });

  it("only renders https images with no-referrer policy and blocks http/mailto images", () => {
    const markdown = [
      "![Safe](https://example.com/ok.png)",
      "![Http](http://example.com/insecure.png)",
      "![Mailto](mailto:test@example.com)",
    ].join("\n\n");

    render(<NoteMarkdownPreview content={markdown} />);

    const safeImg = screen.getByRole("img", { name: "Safe" });
    expect(safeImg).toHaveAttribute("src", "https://example.com/ok.png");
    expect(safeImg).toHaveAttribute("referrerpolicy", "no-referrer");
    expect(screen.queryByRole("img", { name: "Http" })).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Mailto" })).not.toBeInTheDocument();
  });
});

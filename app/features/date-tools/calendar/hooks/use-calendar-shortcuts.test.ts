import { fireEvent, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useCalendarShortcuts } from "./use-calendar-shortcuts";

function setup() {
  const onViewChange = vi.fn();
  const onToday = vi.fn();
  const onPrevious = vi.fn();
  const onNext = vi.fn();

  const rendered = renderHook(() =>
    useCalendarShortcuts({
      onViewChange,
      onToday,
      onPrevious,
      onNext,
    }),
  );

  return { onViewChange, onToday, onPrevious, onNext, ...rendered };
}

describe("useCalendarShortcuts", () => {
  it("dispatches M, Y, T, ArrowLeft, and ArrowRight shortcuts", () => {
    const { onViewChange, onToday, onPrevious, onNext } = setup();

    fireEvent.keyDown(window, { key: "m" });
    expect(onViewChange).toHaveBeenLastCalledWith("month");

    fireEvent.keyDown(window, { key: "Y" });
    expect(onViewChange).toHaveBeenLastCalledWith("year");

    fireEvent.keyDown(window, { key: "t" });
    expect(onToday).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(onPrevious).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it("ignores modified keys and editable targets", () => {
    const { onViewChange, onToday, onPrevious, onNext } = setup();

    fireEvent.keyDown(window, { key: "m", metaKey: true });
    fireEvent.keyDown(window, { key: "y", ctrlKey: true });
    fireEvent.keyDown(window, { key: "t", altKey: true });

    const input = document.createElement("input");
    const textarea = document.createElement("textarea");
    const select = document.createElement("select");
    const editable = document.createElement("div");
    Object.defineProperty(editable, "isContentEditable", { value: true });

    for (const el of [input, textarea, select, editable]) {
      document.body.appendChild(el);
      fireEvent.keyDown(el, { key: "m" });
      fireEvent.keyDown(el, { key: "ArrowLeft" });
      el.remove();
    }

    expect(onViewChange).not.toHaveBeenCalled();
    expect(onToday).not.toHaveBeenCalled();
    expect(onPrevious).not.toHaveBeenCalled();
    expect(onNext).not.toHaveBeenCalled();
  });

  it("removes the keydown listener on unmount", () => {
    const { onToday, unmount } = setup();
    unmount();

    fireEvent.keyDown(window, { key: "t" });
    expect(onToday).not.toHaveBeenCalled();
  });
});

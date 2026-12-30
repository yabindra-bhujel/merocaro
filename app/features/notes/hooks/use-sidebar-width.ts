import { useCallback, useEffect, useRef, useState } from "react";

interface UseSidebarWidthOptions {
  storageKey: string;
  defaultWidth: number;
  minWidth: number;
  maxWidth: number;
  step?: number;
}

export function useSidebarWidth({
  storageKey,
  defaultWidth,
  minWidth,
  maxWidth,
  step = 16,
}: UseSidebarWidthOptions) {
  const clamp = useCallback(
    (value: number) =>
      Math.min(maxWidth, Math.max(minWidth, Math.round(value))),
    [minWidth, maxWidth],
  );

  const [width, setWidth] = useState<number>(() => {
    if (typeof window === "undefined") {
      return defaultWidth;
    }

    try {
      const raw = window.localStorage.getItem(storageKey);
      const parsed = raw ? Number(raw) : NaN;
      return Number.isFinite(parsed) ? clamp(parsed) : defaultWidth;
    } catch {
      return defaultWidth;
    }
  });

  const [isResizing, setIsResizing] = useState(false);
  const dragStartRef = useRef<{ x: number; width: number } | null>(null);
  const latestWidthRef = useRef(width);

  useEffect(() => {
    latestWidthRef.current = width;
  }, [width]);

  const persistWidth = useCallback(
    (next: number) => {
      try {
        window.localStorage.setItem(storageKey, String(next));
      } catch {
        // Ignore storage write errors.
      }
    },
    [storageKey],
  );

  useEffect(() => {
    if (!isResizing) {
      return;
    }

    const prevCursor = document.body.style.cursor;
    const prevUserSelect = document.body.style.userSelect;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    function handleMove(event: MouseEvent) {
      const start = dragStartRef.current;
      if (!start) return;
      const next = clamp(start.width + (event.clientX - start.x));
      latestWidthRef.current = next;
      setWidth(next);
    }

    function handleUp() {
      dragStartRef.current = null;
      setIsResizing(false);
      persistWidth(latestWidthRef.current);
    }

    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    return () => {
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevUserSelect;
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
    };
  }, [isResizing, clamp, persistWidth]);

  const handleResizeStart = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (event.button !== 0) return;
      event.preventDefault();
      dragStartRef.current = { x: event.clientX, width: latestWidthRef.current };
      setIsResizing(true);
    },
    [],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
        return;
      }

      event.preventDefault();
      const delta = event.key === "ArrowRight" ? step : -step;
      const next = clamp(latestWidthRef.current + delta);
      latestWidthRef.current = next;
      setWidth(next);
      persistWidth(next);
    },
    [clamp, persistWidth, step],
  );

  const handleResetWidth = useCallback(() => {
    latestWidthRef.current = defaultWidth;
    setWidth(defaultWidth);
    persistWidth(defaultWidth);
  }, [defaultWidth, persistWidth]);

  return {
    width,
    minWidth,
    maxWidth,
    isResizing,
    handleResizeStart,
    handleKeyDown,
    handleResetWidth,
  };
}

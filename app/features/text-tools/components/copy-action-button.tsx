import { AlertCircle, Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";

type CopyState = "idle" | "copied" | "failed";

const COPY_FEEDBACK_DURATION_MS = 1800;

// Page-scoped tracker so VoiceOver still announces consecutive identical "Copied" messages.
let lastLiveAnnouncement = "";

function formatCopyAnnouncement(succeeded: boolean): string {
  const base = succeeded ? "Copied" : "Copy failed";
  const next = base === lastLiveAnnouncement ? `${base}\u00A0` : base;
  lastLiveAnnouncement = next;
  return next;
}

function legacyCopyText(text: string): boolean {
  if (typeof document === "undefined") {
    return false;
  }
  const previousFocus =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.top = "0";
  field.style.opacity = "0";
  document.body.append(field);
  field.select();
  try {
    return document.execCommand("copy");
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

async function writeClipboardText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand when clipboard permission is denied or unavailable.
  }
  return legacyCopyText(text);
}

function renderCopyIcon(status: CopyState) {
  if (status === "copied") {
    return <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />;
  }
  if (status === "failed") {
    return <AlertCircle className="size-3.5 text-destructive" aria-hidden="true" />;
  }
  return <Copy className="size-3.5" aria-hidden="true" />;
}

function resolveCopyLabel(status: CopyState, defaultLabel: string): string {
  if (status === "copied") {
    return "Copied";
  }
  if (status === "failed") {
    return "Copy failed";
  }
  return defaultLabel;
}

interface CopyActionButtonProps {
  text: string;
  label?: string;
  ariaLabel?: string;
  variant?: "default" | "outline" | "ghost" | "secondary";
  size?: "xs" | "sm" | "icon-xs" | "icon-sm";
  className?: string;
}

export function CopyActionButton({
  text,
  label = "Copy",
  ariaLabel,
  variant = "outline",
  size = "xs",
  className,
}: CopyActionButtonProps) {
  const [status, setStatus] = useState<CopyState>("idle");
  const [announcement, setAnnouncement] = useState("");
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const isIconOnly = size === "icon-xs" || size === "icon-sm";
  const hasText = text.trim().length > 0;

  async function handleCopy() {
    if (!hasText) {
      return;
    }
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }

    const succeeded = await writeClipboardText(text);
    setStatus(succeeded ? "copied" : "failed");
    setAnnouncement(formatCopyAnnouncement(succeeded));

    timerRef.current = window.setTimeout(() => {
      setStatus("idle");
      setAnnouncement("");
      timerRef.current = null;
    }, COPY_FEEDBACK_DURATION_MS);
  }

  return (
    <span className="inline-flex items-center">
      <Button
        type="button"
        variant={variant}
        size={size}
        disabled={!hasText}
        aria-label={isIconOnly ? (ariaLabel ?? label) : undefined}
        data-copied={status === "copied" ? "" : undefined}
        data-failed={status === "failed" ? "" : undefined}
        onClick={handleCopy}
        className={cn("min-h-6 min-w-6 gap-1.5", className)}
      >
        {renderCopyIcon(status)}
        {!isIconOnly ? <span>{resolveCopyLabel(status, label)}</span> : null}
      </Button>
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </span>
  );
}

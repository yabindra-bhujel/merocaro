import type { ReactNode } from "react";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import { cn } from "~/lib/utils";

interface InfoHintProps {
  label: string;
  children: ReactNode;
  className?: string;
}

/**
 * Small circular `?` button that reveals concise rule details on click
 * without cluttering the form layout.
 */
export function InfoHint({ label, children, className }: InfoHintProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`About ${label}`}
          className={cn(
            "inline-flex size-4 shrink-0 items-center justify-center rounded-full border border-muted-foreground/40 text-[10px] font-semibold leading-none text-muted-foreground transition-colors hover:border-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
            className,
          )}
        >
          ?
        </button>
      </PopoverTrigger>
      <PopoverContent side="top" align="start">
        <div className="font-semibold text-foreground">{label}</div>
        <div className="mt-1 text-muted-foreground">{children}</div>
      </PopoverContent>
    </Popover>
  );
}

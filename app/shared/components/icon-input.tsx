import type { LucideIcon } from "lucide-react";

import { Input, type InputProps } from "~/components/ui/input";
import { cn } from "~/lib/utils";

export interface IconInputProps extends InputProps {
  icon: LucideIcon;
  wrapperClassName?: string;
}

/**
 * Input with a leading decorative Lucide icon.
 */
export function IconInput({ icon: Icon, wrapperClassName, className, ...props }: IconInputProps) {
  return (
    <div className={cn("relative", wrapperClassName)}>
      <Icon
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
      />
      <Input className={cn("pl-8", className)} {...props} />
    </div>
  );
}

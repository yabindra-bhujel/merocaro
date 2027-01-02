import { Search, X } from "lucide-react";

import { Input, type InputProps } from "~/components/ui/input";
import { cn } from "~/lib/utils";

export interface SearchInputProps extends Omit<InputProps, "value" | "onChange"> {
  value: string;
  onValueChange: (value: string) => void;
  clearLabel?: string;
  showClear?: boolean;
  wrapperClassName?: string;
}

/**
 * Shared search input with leading search icon and optional inline clear button.
 */
export function SearchInput({
  value,
  onValueChange,
  clearLabel = "Clear search",
  showClear = true,
  wrapperClassName,
  type = "search",
  size = "compact",
  className,
  ...props
}: SearchInputProps) {
  const canClear = showClear && value.length > 0;

  return (
    <div className={cn("relative flex items-center", wrapperClassName)}>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground"
      />
      <Input
        type={type}
        size={size}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        className={cn("pl-8", canClear && "pr-7", className)}
        {...props}
      />
      {canClear ? (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={() => onValueChange("")}
          className="absolute right-1.5 rounded-sm p-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

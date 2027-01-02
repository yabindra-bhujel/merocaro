import { Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Input } from "~/components/ui/input";
import { cn } from "~/lib/utils";
import {
  filterActionCommands,
  filterRouteCommands,
  type CommandPaletteActionId,
  type CommandPaletteItem,
  type CommandPaletteNoteItem,
} from "~/shared/command-palette/commands";

interface CommandPaletteProps {
  open: boolean;
  noteItems: readonly CommandPaletteNoteItem[];
  onOpenChange: (open: boolean) => void;
  onAction?: (actionId: CommandPaletteActionId) => void;
}

function buildNoteCommands(
  query: string,
  notes: readonly CommandPaletteNoteItem[],
): CommandPaletteNoteItem[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return [...notes].slice(0, 8);
  }

  return notes
    .filter(
      (item) => item.keywords.includes(normalized) || item.label.toLowerCase().includes(normalized),
    )
    .slice(0, 12);
}

export function CommandPalette({ open, noteItems, onOpenChange, onAction }: CommandPaletteProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const items = useMemo<CommandPaletteItem[]>(() => {
    const actions = onAction ? filterActionCommands(query) : [];
    const routes = filterRouteCommands(query);
    const notes = buildNoteCommands(query, noteItems);
    return [...actions, ...routes, ...notes];
  }, [noteItems, onAction, query]);

  const handleOpenChange = useCallback(
    (next: boolean) => {
      if (!next) {
        setQuery("");
        setActiveIndex(0);
      }
      onOpenChange(next);
    },
    [onOpenChange],
  );

  const runItem = useCallback(
    (item: CommandPaletteItem) => {
      handleOpenChange(false);
      if (item.kind === "action") {
        onAction?.(item.actionId);
        return;
      }
      navigate(item.to);
    },
    [handleOpenChange, navigate, onAction],
  );

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (items.length === 0 ? 0 : (prev + 1) % items.length));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => (items.length === 0 ? 0 : (prev - 1 + items.length) % items.length));
      return;
    }
    if (event.key === "Enter" && items[activeIndex]) {
      event.preventDefault();
      runItem(items[activeIndex]);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 print:hidden sm:max-w-lg" showCloseButton>
        <DialogHeader className="border-b border-border px-4 py-3">
          <DialogTitle className="text-sm">Command palette</DialogTitle>
          <DialogDescription className="sr-only">
            Jump to a route or search notes. Use arrow keys and Enter to select.
          </DialogDescription>
          <div className="relative pt-2">
            <Search
              className="pointer-events-none absolute top-5 left-2.5 size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Search routes, holidays, date tools, notes…"
              aria-label="Command palette search"
              className="h-9 bg-background pl-8 md:text-sm"
              autoFocus
            />
          </div>
        </DialogHeader>

        <ul className="max-h-80 overflow-y-auto py-1" role="listbox" aria-label="Command results">
          {items.length === 0 ? (
            <li className="px-4 py-6 text-center text-xs text-muted-foreground">No matches</li>
          ) : (
            items.map((item, index) => {
              const Icon = item.icon;
              const isActive = index === activeIndex;
              return (
                <li key={item.id} role="presentation">
                  <button
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    className={cn(
                      "flex w-full items-start gap-3 px-4 py-2.5 text-left text-sm transition-colors",
                      isActive ? "bg-muted" : "hover:bg-muted/60",
                    )}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => runItem(item)}
                  >
                    <Icon
                      className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-foreground">
                        {item.label}
                      </span>
                      {item.description ? (
                        <span className="block truncate text-xs text-muted-foreground">
                          {item.description}
                        </span>
                      ) : null}
                      {item.kind === "action" ? (
                        <span className="mt-0.5 block text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                          Quick action
                        </span>
                      ) : item.kind === "note" ? (
                        <span className="mt-0.5 block text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                          Note
                        </span>
                      ) : null}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

export function useCommandPaletteShortcut(onOpen: () => void): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const isMod = event.metaKey || event.ctrlKey;
      if (!isMod || event.key.toLowerCase() !== "k") {
        return;
      }
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }
      event.preventDefault();
      onOpen();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onOpen]);
}

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import {
  ArrowLeft,
  Bold,
  Calendar,
  Check,
  CheckSquare,
  ChevronDown,
  Clock,
  Code,
  Columns2,
  Download,
  Eye,
  Heading2,
  List,
  ListChecks,
  MoreHorizontal,
  PenLine,
  Pin,
  Plus,
  Search,
  Trash2,
} from "lucide-react";

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "~/components/ui/popover";
import type { CalendarSystemPreference } from "~/lib/nepali-date";
import { useIsMobile } from "~/hooks/use-mobile";
import { cn } from "~/lib/utils";
import { SegmentedControl, type SegmentedOption } from "~/shared/components/segmented-control";

import type { NoteSaveState } from "../hooks/use-notes";
import type { Note, NoteEditorMode, NoteUpdateInput } from "../types";
import {
  formatNoteDate,
  getChecklistStats,
  getNoteDisplayTitle,
  getNoteWordCount,
} from "../utils/note-helpers";
import { NoteChecklistProgress } from "./note-checklist-progress";
import { NoteKindIcon } from "./note-kind-icon";
import { NoteMarkdownPreview } from "./note-markdown-preview";

interface NoteEditorProps {
  note: Note;
  allNotes: readonly Note[];
  mode: NoteEditorMode;
  saveState: NoteSaveState;
  calendarSystem: CalendarSystemPreference;
  autoFocusTitle?: boolean;
  onModeChange: (mode: NoteEditorMode) => void;
  onChangeDraft: (id: string, patch: Partial<NoteUpdateInput>) => void;
  onToggleChecklist: (id: string, checklistIndex: number) => void;
  onTogglePin: (id: string) => void;
  onExport: (note: Note) => void;
  onRequestDelete: (note: Note) => void;
  onSelectNote: (id: string) => void;
  onCreateNote: () => void;
}

const EDITOR_MODES: readonly SegmentedOption<NoteEditorMode>[] = [
  { value: "write", label: "Write", icon: PenLine },
  { value: "split", label: "Split", icon: Columns2 },
  { value: "preview", label: "Preview", icon: Eye },
];

const MOBILE_EDITOR_MODES = EDITOR_MODES.filter((option) => option.value !== "split");

type SnippetAction =
  | { id: "h2"; label: string; icon: typeof Heading2; prefix: string }
  | { id: "bold"; label: string; icon: typeof Bold; wrap: [string, string]; fallback: string }
  | { id: "check"; label: string; icon: typeof CheckSquare; prefix: string }
  | { id: "list"; label: string; icon: typeof List; prefix: string }
  | { id: "code"; label: string; icon: typeof Code; wrap: [string, string]; fallback: string };

const SNIPPET_ACTIONS: readonly SnippetAction[] = [
  { id: "h2", label: "Heading", icon: Heading2, prefix: "## " },
  { id: "bold", label: "Bold", icon: Bold, wrap: ["**", "**"], fallback: "bold" },
  { id: "check", label: "Checklist", icon: CheckSquare, prefix: "- [ ] " },
  { id: "list", label: "List", icon: List, prefix: "- " },
  { id: "code", label: "Code", icon: Code, wrap: ["`", "`"], fallback: "code" },
];

function applyMarkdownSnippet(
  textarea: HTMLTextAreaElement,
  action: SnippetAction,
): { value: string; selectionStart: number; selectionEnd: number } {
  const { value, selectionStart, selectionEnd } = textarea;

  if ("prefix" in action) {
    const lineStart = value.lastIndexOf("\n", Math.max(0, selectionStart - 1)) + 1;
    const before = value.slice(0, lineStart);
    const after = value.slice(lineStart);
    const prefix = action.prefix;
    return {
      value: `${before}${prefix}${after}`,
      selectionStart: selectionStart + prefix.length,
      selectionEnd: selectionEnd + prefix.length,
    };
  }

  const [open, close] = action.wrap;
  const selected = value.slice(selectionStart, selectionEnd);
  const inner = selected || action.fallback;
  const nextValue = `${value.slice(0, selectionStart)}${open}${inner}${close}${value.slice(selectionEnd)}`;
  const innerStart = selectionStart + open.length;
  return {
    value: nextValue,
    selectionStart: innerStart,
    selectionEnd: innerStart + inner.length,
  };
}

export function NoteEditor({
  note,
  allNotes,
  mode,
  saveState,
  calendarSystem,
  autoFocusTitle = false,
  onModeChange,
  onChangeDraft,
  onToggleChecklist,
  onTogglePin,
  onExport,
  onRequestDelete,
  onSelectNote,
  onCreateNote,
}: NoteEditorProps) {
  const isMobile = useIsMobile();
  const deferredContent = useDeferredValue(note.content);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [switcherQuery, setSwitcherQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (autoFocusTitle) {
      titleInputRef.current?.focus();
    }
  }, [autoFocusTitle, note.id]);

  const checklistStats = useMemo(() => getChecklistStats(note.content), [note.content]);
  const wordCount = useMemo(() => getNoteWordCount(note.content), [note.content]);

  const switcherNotes = useMemo(() => {
    const q = switcherQuery.trim().toLowerCase();
    if (!q) {
      return allNotes;
    }
    return allNotes.filter(
      (item) => item.title.toLowerCase().includes(q) || item.content.toLowerCase().includes(q),
    );
  }, [allNotes, switcherQuery]);

  const activeMode: NoteEditorMode = isMobile && mode === "split" ? "write" : mode;
  const showEditor = activeMode === "write";
  const showPreview = activeMode === "preview";
  const isSplit = activeMode === "split";
  const modeOptions = isMobile ? MOBILE_EDITOR_MODES : EDITOR_MODES;

  function handleInsertSnippet(action: SnippetAction) {
    const textarea = textareaRef.current;
    if (!textarea) {
      return;
    }

    const result = applyMarkdownSnippet(textarea, action);
    onChangeDraft(note.id, { content: result.value });

    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(result.selectionStart, result.selectionEnd);
      }
    });
  }

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-background max-md:flex-none max-md:flex-grow-0">
      <header className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-background px-3 py-1.5 sm:px-4 sm:py-0 max-md:sticky max-md:top-0 max-md:z-20">
        <div className="flex min-w-0 items-center gap-1.5">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-foreground"
          >
            <Link to="/notes">
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>Notes</span>
            </Link>
          </Button>

          <span aria-hidden="true" className="text-border select-none">
            /
          </span>

          <Popover
            open={switcherOpen}
            onOpenChange={(open) => {
              setSwitcherOpen(open);
              if (!open) {
                setSwitcherQuery("");
              }
            }}
          >
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label="Switch note"
                className="inline-flex max-w-40 items-center gap-1 rounded-md px-2 py-1 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring sm:max-w-60"
              >
                <span className="truncate">{getNoteDisplayTitle(note)}</span>
                <ChevronDown
                  className="size-3.5 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-72 p-0">
              <div className="border-b border-border p-2">
                <div className="relative flex items-center">
                  <Search
                    className="pointer-events-none absolute left-2 size-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    type="search"
                    value={switcherQuery}
                    onChange={(e) => setSwitcherQuery(e.target.value)}
                    placeholder="Jump to note…"
                    aria-label="Jump to note"
                    className="h-8 pl-7 md:text-xs"
                  />
                </div>
              </div>

              <div className="max-h-64 overflow-y-auto p-1">
                {switcherNotes.length === 0 ? (
                  <p className="px-2.5 py-4 text-center text-xs text-muted-foreground">
                    No matching notes
                  </p>
                ) : (
                  <ul>
                    {switcherNotes.map((item) => {
                      const isCurrent = item.id === note.id;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setSwitcherOpen(false);
                              setSwitcherQuery("");
                              onSelectNote(item.id);
                            }}
                            className={cn(
                              "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-muted",
                              isCurrent && "bg-muted font-medium text-foreground",
                            )}
                          >
                            <span className="flex min-w-0 flex-1 items-center gap-2">
                              <NoteKindIcon content={item.content} />
                              <span className="truncate">{getNoteDisplayTitle(item)}</span>
                            </span>
                            <span className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
                              {item.pinned ? (
                                <Pin className="size-3 fill-current" aria-label="Pinned" />
                              ) : null}
                              {isCurrent ? (
                                <Check className="size-3 text-foreground" aria-hidden="true" />
                              ) : null}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="border-t border-border p-1">
                <button
                  type="button"
                  onClick={() => {
                    setSwitcherOpen(false);
                    setSwitcherQuery("");
                    onCreateNote();
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-foreground transition-colors hover:bg-muted"
                >
                  <Plus className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  <span>New note</span>
                </button>
              </div>
            </PopoverContent>
          </Popover>
        </div>

        <div className="flex items-center gap-2 py-1.5 sm:py-0">
          {saveState !== "idle" ? (
            <span
              className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground"
              aria-live="polite"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "size-1.5 rounded-full transition-colors",
                  saveState === "saving" ? "animate-pulse bg-muted-foreground" : "bg-foreground/70",
                )}
              />
              {saveState === "saving" ? "Saving…" : "Saved"}
            </span>
          ) : null}

          <SegmentedControl
            label="Editor mode"
            options={modeOptions}
            value={activeMode}
            onChange={onModeChange}
            size="sm"
          />

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={note.pinned ? "Unpin note" : "Pin note"}
            aria-pressed={note.pinned}
            title={note.pinned ? "Unpin note" : "Pin note"}
            onClick={() => onTogglePin(note.id)}
            className={cn(note.pinned && "bg-muted text-foreground")}
          >
            <Pin className={cn("size-3.5", note.pinned && "fill-current")} aria-hidden="true" />
          </Button>

          <Popover open={menuOpen} onOpenChange={setMenuOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="More actions"
                title="More actions"
              >
                <MoreHorizontal className="size-4" aria-hidden="true" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-52 p-1">
              <div className="flex flex-col gap-0.5 px-2.5 py-2 text-[11px] text-muted-foreground">
                <div className="flex items-center justify-between">
                  <span>Updated</span>
                  <span className="font-mono tabular-nums">
                    {formatNoteDate(note.updatedAt, calendarSystem)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Created</span>
                  <span className="font-mono tabular-nums">
                    {formatNoteDate(note.createdAt, calendarSystem)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Words</span>
                  <span className="font-mono tabular-nums">{wordCount}</span>
                </div>
              </div>

              <div className="my-1 border-t border-border" />

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onExport(note);
                }}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs text-foreground transition-colors hover:bg-muted"
              >
                <Download className="size-3.5 text-muted-foreground" aria-hidden="true" />
                <span>Export Markdown (.md)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onRequestDelete(note);
                }}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs text-destructive transition-colors hover:bg-destructive/10"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                <span>Delete note</span>
              </button>
            </PopoverContent>
          </Popover>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col max-md:flex-none max-md:flex-grow-0">
        {isSplit ? (
          <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-2">
            <div className="flex min-h-0 flex-col border-b border-border bg-muted/20 md:border-r md:border-b-0">
              <div className="shrink-0 px-4 pt-4 pb-2 sm:px-6 sm:pt-6">
                <input
                  ref={titleInputRef}
                  type="text"
                  value={note.title}
                  aria-label="Note title"
                  placeholder="Untitled"
                  onChange={(e) => onChangeDraft(note.id, { title: e.target.value })}
                  className="w-full bg-transparent text-xl font-semibold tracking-tight text-foreground placeholder:text-muted-foreground/45 focus:outline-none sm:text-2xl"
                />
              </div>

              <div className="scroll-region flex min-h-0 flex-1 flex-col px-4 py-2 sm:px-6">
                <textarea
                  ref={textareaRef}
                  value={note.content}
                  aria-label="Note content"
                  placeholder="Write in Markdown…"
                  onChange={(e) => onChangeDraft(note.id, { content: e.target.value })}
                  className="min-h-64 w-full flex-1 resize-none bg-transparent font-mono text-base leading-7 text-foreground placeholder:font-sans placeholder:text-muted-foreground/50 focus:outline-none sm:min-h-80 md:text-[13.5px]"
                />
              </div>
            </div>

            <div
              aria-label="Markdown preview"
              className="scroll-region min-h-0 bg-background px-4 py-5 pb-12 sm:px-8 sm:py-6"
            >
              <div className="mb-4 flex flex-col gap-2 border-b border-border/70 pb-4">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                  {getNoteDisplayTitle(note)}
                </h1>
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums">
                    <Clock className="size-3" aria-hidden="true" />
                    Updated {formatNoteDate(note.updatedAt, calendarSystem)}
                  </span>
                  {checklistStats.total > 0 ? (
                    <span className="inline-flex items-center gap-1.5">
                      <ListChecks className="size-3" aria-hidden="true" />
                      <NoteChecklistProgress stats={checklistStats} variant="bar" />
                    </span>
                  ) : null}
                </div>
              </div>
              <NoteMarkdownPreview
                content={deferredContent}
                onToggleChecklist={(idx) => onToggleChecklist(note.id, idx)}
              />
            </div>
          </div>
        ) : (
          <div className="scroll-region flex-1 max-md:overflow-visible max-md:flex-none">
            <div className="flex w-full flex-col px-4 py-4 sm:px-6 sm:py-6">
              <input
                ref={titleInputRef}
                type="text"
                value={note.title}
                aria-label="Note title"
                placeholder="Untitled"
                onChange={(e) => onChangeDraft(note.id, { title: e.target.value })}
                className="w-full bg-transparent text-xl font-semibold tracking-tight text-foreground placeholder:text-muted-foreground/45 focus:outline-none sm:text-3xl"
              />

              <div className="mt-2.5 mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border/70 pb-3.5 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] tabular-nums">
                  <Clock className="size-3" aria-hidden="true" />
                  Updated {formatNoteDate(note.updatedAt, calendarSystem)}
                </span>
                <span aria-hidden="true" className="text-border">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] tabular-nums">
                  <Calendar className="size-3" aria-hidden="true" />
                  Created {formatNoteDate(note.createdAt, calendarSystem)}
                </span>
                {checklistStats.total > 0 ? (
                  <>
                    <span aria-hidden="true" className="text-border">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <ListChecks className="size-3" aria-hidden="true" />
                      <NoteChecklistProgress stats={checklistStats} variant="bar" />
                    </span>
                  </>
                ) : null}
              </div>

              {showEditor ? (
                <textarea
                  ref={textareaRef}
                  value={note.content}
                  aria-label="Note content"
                  placeholder="Start writing in Markdown… (try ## Heading or - [ ] Task)"
                  onChange={(e) => onChangeDraft(note.id, { content: e.target.value })}
                  className="min-h-48 w-full resize-none bg-transparent font-mono text-base leading-7 text-foreground placeholder:font-sans placeholder:text-muted-foreground/50 focus:outline-none md:min-h-[calc(100dvh-16rem)] md:text-[13.5px]"
                />
              ) : null}

              {showPreview ? (
                <div aria-label="Markdown preview" className="pb-16">
                  {note.content.trim() ? (
                    <NoteMarkdownPreview
                      content={deferredContent}
                      onToggleChecklist={(idx) => onToggleChecklist(note.id, idx)}
                    />
                  ) : (
                    <div className="flex flex-col items-start gap-2 py-4">
                      <p className="text-sm text-muted-foreground">This note is empty.</p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onModeChange("write")}
                      >
                        Start writing
                      </Button>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        )}

        {showEditor ? (
          <div className="flex h-10 shrink-0 items-center justify-between gap-3 border-t border-border bg-muted/20 px-4 max-md:relative">
            <div
              role="toolbar"
              aria-label="Markdown formatting"
              className="flex items-center gap-0.5"
            >
              {SNIPPET_ACTIONS.map((action) => {
                const Icon = action.icon;
                return (
                  <Button
                    key={action.id}
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={action.label}
                    title={action.label}
                    onClick={() => handleInsertSnippet(action)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <Icon className="size-3.5" aria-hidden="true" />
                  </Button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 font-mono text-[11px] text-muted-foreground tabular-nums">
              <span>{wordCount === 1 ? "1 word" : `${wordCount} words`}</span>
              <span className="hidden sm:inline">{note.content.length} chars</span>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

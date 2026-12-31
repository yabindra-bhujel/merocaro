import { createContext, memo, useContext, useMemo } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import { cn } from "~/lib/utils";

import {
  getChecklistLineToIndexMap,
  isSafeLinkHref,
} from "../utils/note-helpers";

interface NoteMarkdownPreviewProps {
  content: string;
  onToggleChecklist?: (checklistIndex: number) => void;
}

const TaskItemIndexContext = createContext<number | undefined>(undefined);

function TaskCheckbox({
  checked,
  onToggleChecklist,
}: {
  checked: boolean;
  onToggleChecklist?: (checklistIndex: number) => void;
}) {
  const checklistIndex = useContext(TaskItemIndexContext);
  const interactive = Boolean(
    onToggleChecklist && checklistIndex !== undefined,
  );

  return (
    <input
      type="checkbox"
      checked={checked}
      disabled={false}
      readOnly={!interactive}
      onChange={
        interactive && onToggleChecklist && checklistIndex !== undefined
          ? () => onToggleChecklist(checklistIndex)
          : undefined
      }
      className={cn(
        "mr-2.5 size-4 rounded border-border align-[-0.15em] accent-foreground",
        interactive && "cursor-pointer",
      )}
    />
  );
}

function safeUrlTransform(url: string): string {
  return isSafeLinkHref(url) ? url.trim() : "";
}

export const NoteMarkdownPreview = memo(function NoteMarkdownPreview({
  content,
  onToggleChecklist,
}: NoteMarkdownPreviewProps) {
  const checklistLineMap = useMemo(
    () => getChecklistLineToIndexMap(content),
    [content],
  );

  const components = useMemo<Components>(
    () => ({
      h1: ({ children }) => (
        <h1 className="mt-6 mb-2 text-2xl font-semibold tracking-tight text-foreground first:mt-0">
          {children}
        </h1>
      ),
      h2: ({ children }) => (
        <h2 className="mt-5 mb-2 text-lg font-semibold tracking-tight text-foreground first:mt-0">
          {children}
        </h2>
      ),
      h3: ({ children }) => (
        <h3 className="mt-4 mb-1.5 text-base font-semibold text-foreground first:mt-0">
          {children}
        </h3>
      ),
      h4: ({ children }) => (
        <h4 className="mt-3.5 mb-1 text-sm font-semibold text-foreground first:mt-0">
          {children}
        </h4>
      ),
      h5: ({ children }) => (
        <h5 className="mt-3 mb-1 text-xs font-semibold tracking-wide text-foreground uppercase first:mt-0">
          {children}
        </h5>
      ),
      h6: ({ children }) => (
        <h6 className="mt-3 mb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase first:mt-0">
          {children}
        </h6>
      ),
      p: ({ children }) => (
        <p className="text-[15px] leading-relaxed text-foreground">
          {children}
        </p>
      ),
      a: ({ href, children }) => {
        if (!href || !isSafeLinkHref(href)) {
          return <span>{children}</span>;
        }
        return (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-border underline-offset-3 transition-colors hover:text-foreground hover:decoration-foreground"
          >
            {children}
          </a>
        );
      },
      strong: ({ children }) => (
        <strong className="font-semibold text-foreground">{children}</strong>
      ),
      em: ({ children }) => <em className="italic">{children}</em>,
      del: ({ children }) => (
        <del className="text-muted-foreground line-through decoration-muted-foreground/60">
          {children}
        </del>
      ),
      blockquote: ({ children }) => (
        <blockquote className="border-l-2 border-foreground/25 pl-4 text-sm leading-relaxed text-muted-foreground italic [&>p]:text-sm [&>p]:text-muted-foreground">
          {children}
        </blockquote>
      ),
      hr: () => <hr className="my-5 border-border" />,
      ul: ({ className, children }) => {
        const isTaskList = className?.includes("contains-task-list");
        return (
          <ul
            className={cn(
              "flex flex-col gap-1.5 text-[15px] leading-relaxed text-foreground [&_ol]:mt-1.5 [&_ul]:mt-1.5",
              isTaskList ? "list-none pl-0" : "list-disc pl-5",
            )}
          >
            {children}
          </ul>
        );
      },
      ol: ({ children }) => (
        <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-[15px] leading-relaxed text-foreground [&_ol]:mt-1.5 [&_ul]:mt-1.5">
          {children}
        </ol>
      ),
      li: ({ className, children, node }) => {
        const isTaskItem = className?.includes("task-list-item");
        const line = node?.position?.start.line;
        const checklistIndex =
          isTaskItem && line !== undefined
            ? checklistLineMap.get(line)
            : undefined;

        const item = (
          <li
            className={cn(
              isTaskItem &&
                "rounded-md px-1.5 py-0.5 -mx-1.5 has-[>input:checked]:text-muted-foreground has-[>input:checked]:line-through has-[>input:checked]:decoration-muted-foreground/60",
              isTaskItem &&
                onToggleChecklist &&
                "transition-colors hover:bg-muted/50",
            )}
          >
            {children}
          </li>
        );

        if (isTaskItem) {
          return (
            <TaskItemIndexContext.Provider value={checklistIndex}>
              {item}
            </TaskItemIndexContext.Provider>
          );
        }

        return item;
      },
      input: ({ type, checked }) => {
        if (type !== "checkbox") {
          return null;
        }

        return (
          <TaskCheckbox
            checked={Boolean(checked)}
            onToggleChecklist={onToggleChecklist}
          />
        );
      },
      pre: ({ children }) => (
        <pre className="overflow-x-auto rounded-lg border border-border bg-muted/45 p-3.5 font-mono text-xs leading-relaxed text-foreground [&>code]:bg-transparent [&>code]:p-0 [&>code]:text-xs">
          {children}
        </pre>
      ),
      code: ({ children }) => (
        <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground">
          {children}
        </code>
      ),
      table: ({ children }) => (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full border-collapse text-left text-sm">
            {children}
          </table>
        </div>
      ),
      thead: ({ children }) => (
        <thead className="border-b border-border bg-muted/45 text-xs font-semibold text-foreground">
          {children}
        </thead>
      ),
      tbody: ({ children }) => (
        <tbody className="divide-y divide-border/70">{children}</tbody>
      ),
      th: ({ children }) => <th className="px-3 py-2">{children}</th>,
      td: ({ children }) => (
        <td className="px-3 py-2 text-foreground">{children}</td>
      ),
      img: ({ src, alt }) => {
        if (!src || !isSafeLinkHref(src)) {
          return null;
        }
        return (
          <img
            src={src}
            alt={alt ?? ""}
            className="max-w-full rounded-lg border border-border"
          />
        );
      },
    }),
    [checklistLineMap, onToggleChecklist],
  );

  if (!content.trim()) {
    return (
      <p className="text-sm text-muted-foreground">Nothing written yet.</p>
    );
  }

  return (
    <div className="flex flex-col gap-3.5">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        urlTransform={safeUrlTransform}
        components={components}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
});

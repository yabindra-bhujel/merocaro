import { memo, type ReactNode } from "react";

import { isSafeLinkHref } from "../utils/note-helpers";

interface NoteMarkdownPreviewProps {
  content: string;
}

const INLINE_PATTERN = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let partIndex = 0;

  for (const match of text.matchAll(INLINE_PATTERN)) {
    const matchIndex = match.index ?? 0;
    if (matchIndex > lastIndex) {
      nodes.push(text.slice(lastIndex, matchIndex));
    }

    const token = match[0];
    const key = `${keyPrefix}-${partIndex++}`;

    if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={key}
          className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em] text-foreground"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={key} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch && isSafeLinkHref(linkMatch[2])) {
        nodes.push(
          <a
            key={key}
            href={linkMatch[2].trim()}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-border underline-offset-2 transition-colors hover:text-foreground hover:decoration-foreground"
          >
            {linkMatch[1]}
          </a>,
        );
      } else if (linkMatch) {
        nodes.push(linkMatch[1]);
      } else {
        nodes.push(token);
      }
    } else {
      nodes.push(token);
    }

    lastIndex = matchIndex + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export const NoteMarkdownPreview = memo(function NoteMarkdownPreview({
  content,
}: NoteMarkdownPreviewProps) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];

  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    const key = `b-${blockKey++}`;

    // Fenced code block
    if (trimmed.startsWith("```")) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) {
        i++;
      }
      blocks.push(
        <pre
          key={key}
          className="overflow-x-auto rounded-lg border border-border bg-muted/45 p-3 font-mono text-xs leading-relaxed text-foreground"
        >
          <code>{codeLines.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(<hr key={key} className="my-4 border-border" />);
      i++;
      continue;
    }

    // Headings
    const headingMatch = /^(#{1,3})\s+(.*)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const body = renderInline(headingMatch[2], key);
      if (level === 1) {
        blocks.push(
          <h1
            key={key}
            className="mt-5 mb-2 text-2xl font-semibold tracking-tight text-foreground first:mt-0"
          >
            {body}
          </h1>,
        );
      } else if (level === 2) {
        blocks.push(
          <h2
            key={key}
            className="mt-4 mb-1.5 text-lg font-semibold tracking-tight text-foreground first:mt-0"
          >
            {body}
          </h2>,
        );
      } else {
        blocks.push(
          <h3
            key={key}
            className="mt-3 mb-1 text-base font-semibold text-foreground first:mt-0"
          >
            {body}
          </h3>,
        );
      }
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith("> ")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("> ")) {
        quoteLines.push(lines[i].trim().slice(2));
        i++;
      }
      blocks.push(
        <blockquote
          key={key}
          className="border-l-2 border-border pl-3 text-sm text-muted-foreground italic"
        >
          {renderInline(quoteLines.join(" "), key)}
        </blockquote>,
      );
      continue;
    }

    // Checklist
    if (/^[-*]\s+\[[ xX]\]\s+/.test(trimmed)) {
      const items: { checked: boolean; text: string }[] = [];
      while (i < lines.length) {
        const match = /^[-*]\s+\[([ xX])\]\s+(.*)$/.exec(lines[i].trim());
        if (!match) break;
        items.push({ checked: match[1].toLowerCase() === "x", text: match[2] });
        i++;
      }
      blocks.push(
        <ul key={key} className="flex flex-col gap-1.5 text-sm">
          {items.map((item, idx) => (
            <li key={`${key}-${idx}`} className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={item.checked}
                readOnly
                className="mt-1 size-3.5 rounded accent-foreground"
              />
              <span
                className={
                  item.checked
                    ? "text-muted-foreground line-through"
                    : "text-foreground"
                }
              >
                {renderInline(item.text, `${key}-${idx}`)}
              </span>
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ""));
        i++;
      }
      blocks.push(
        <ul
          key={key}
          className="flex list-disc flex-col gap-1 pl-5 text-sm text-foreground"
        >
          {items.map((item, idx) => (
            <li key={`${key}-${idx}`}>
              {renderInline(item, `${key}-${idx}`)}
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      blocks.push(
        <ol
          key={key}
          className="flex list-decimal flex-col gap-1 pl-5 text-sm text-foreground"
        >
          {items.map((item, idx) => (
            <li key={`${key}-${idx}`}>
              {renderInline(item, `${key}-${idx}`)}
            </li>
          ))}
        </ol>,
      );
      continue;
    }

    // Paragraph (gather consecutive plain lines; always consume at least the current line)
    const paraLines: string[] = [trimmed];
    i++;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (
        !next ||
        next.startsWith("```") ||
        /^(#{1,3})\s+/.test(next) ||
        next.startsWith("> ") ||
        /^[-*+]\s+/.test(next) ||
        /^\d+\.\s+/.test(next) ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(next)
      ) {
        break;
      }
      paraLines.push(next);
      i++;
    }
    blocks.push(
      <p key={key} className="text-sm leading-relaxed text-foreground">
        {renderInline(paraLines.join(" "), key)}
      </p>,
    );
  }

  if (blocks.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">Nothing to preview yet.</p>
    );
  }

  return <div className="flex flex-col gap-3">{blocks}</div>;
});

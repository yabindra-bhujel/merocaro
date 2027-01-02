import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Input } from "./input";
import { Textarea } from "./textarea";

function collectSourceFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(fullPath));
    } else if (entry.name.endsWith(".tsx") && !entry.name.includes(".test.")) {
      files.push(fullPath);
    }
  }
  return files;
}

function advanceChar(c: string, brace: number, quote: string | null): [number, string | null] {
  if (quote) {
    return [brace, c === quote ? null : quote];
  }
  if (c === '"' || c === "'" || c === "`") {
    return [brace, c];
  }
  if (c === "{") {
    return [brace + 1, null];
  }
  if (c === "}") {
    return [Math.max(0, brace - 1), null];
  }
  return [brace, null];
}

function extractOpeningTag(source: string, start: number): string {
  let index = start;
  let braceDepth = 0;
  let activeQuote: string | null = null;

  while (index < source.length) {
    const char = source[index]!;
    if (activeQuote && char === "\\") {
      index += 2;
      continue;
    }
    if (!activeQuote && braceDepth === 0 && char === ">") {
      return source.slice(start, index + 1);
    }
    [braceDepth, activeQuote] = advanceChar(char, braceDepth, activeQuote);
    index += 1;
  }

  return source.slice(start);
}

function findSub16pxMobileControlViolations(appDir: string): string[] {
  const violations: string[] = [];
  const tagPattern =
    /<(Input|Textarea|input|textarea|select|AmountInput|IconInput|SearchInput|SalaryAmountField)\b/g;
  const textClassPattern = /(?:[a-z0-9-]+:)?text-(?:xs|sm|base|lg|xl|[2-9]xl|\[[^\]]+\])/g;
  const sub16pxPattern = /^text-(?:xs|sm|\[1[0-5](?:\.\d+)?px\])$/;

  for (const file of collectSourceFiles(appDir)) {
    const source = readFileSync(file, "utf8");
    for (const match of source.matchAll(tagPattern)) {
      const tag = extractOpeningTag(source, match.index).replace(/\s+/g, " ");
      const tokens = tag.match(textClassPattern) ?? [];
      const badTokens = tokens.filter(
        (token) => !token.includes(":") && sub16pxPattern.test(token),
      );
      if (badTokens.length > 0) {
        const line = source.slice(0, match.index).split("\n").length;
        violations.push(`${file}:${line} (${badTokens.join(", ")})`);
      }
    }
  }

  return violations;
}

describe("mobile form control auto-zoom prevention", () => {
  it("preserves text-base (16px) on mobile across Input and Textarea CVA variants", () => {
    render(
      <>
        <Input aria-label="Compact input" size="compact" numeric />
        <Input aria-label="Tight input" size="tight" />
        <Input aria-label="Large input" size="lg" />
        <Input aria-label="XL input" size="xl" numeric />
        <Textarea aria-label="Compact textarea" size="compact" numeric />
      </>,
    );

    const compactClasses = screen.getByLabelText("Compact input").className.split(/\s+/);
    expect(compactClasses).toContain("text-base");
    expect(compactClasses).toContain("md:text-xs");
    expect(compactClasses).toContain("font-mono");
    expect(compactClasses).toContain("tabular-nums");
    expect(compactClasses).not.toContain("text-xs");

    const tightClasses = screen.getByLabelText("Tight input").className.split(/\s+/);
    expect(tightClasses).toContain("text-base");
    expect(tightClasses).toContain("h-8");
    expect(tightClasses).toContain("md:h-7");
    expect(tightClasses).toContain("md:text-xs");

    const lgClasses = screen.getByLabelText("Large input").className.split(/\s+/);
    expect(lgClasses).toContain("text-base");
    expect(lgClasses).toContain("h-9");
    expect(lgClasses).toContain("md:text-sm");

    const xlClasses = screen.getByLabelText("XL input").className.split(/\s+/);
    expect(xlClasses).toContain("text-lg");
    expect(xlClasses).toContain("h-10");
    expect(xlClasses).toContain("font-mono");

    const textareaClasses = screen.getByLabelText("Compact textarea").className.split(/\s+/);
    expect(textareaClasses).toContain("text-base");
    expect(textareaClasses).toContain("md:text-xs");
    expect(textareaClasses).toContain("font-mono");
    expect(textareaClasses).not.toContain("text-xs");
  });

  it("keeps CSS fallback variables at 1rem on mobile and coarse-pointer viewports", () => {
    const appCss = readFileSync(join(process.cwd(), "app/app.css"), "utf8");
    expect(appCss).toContain("@media (max-width: 767px), (hover: none) and (pointer: coarse)");
    expect(appCss).toContain("--text-xs: 1rem;");
    expect(appCss).toContain("--text-sm: 1rem;");
  });

  it("prevents unprefixed <16px text utility classes on form controls across app/", () => {
    const appDir = join(process.cwd(), "app");
    expect(findSub16pxMobileControlViolations(appDir)).toEqual([]);
  });
});

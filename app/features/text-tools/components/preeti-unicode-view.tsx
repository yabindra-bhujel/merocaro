import { ArrowLeftRight, ClipboardPaste, Download, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "~/components/ui/button";
import { Label } from "~/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Textarea } from "~/components/ui/textarea";
import { downloadTextFile } from "~/lib/download";
import { cn } from "~/lib/utils";
import { SegmentedControl, type SegmentedOption } from "~/shared/components/segmented-control";
import { WorkspaceFrame } from "~/shared/components/workspace-frame";

import { PREETI_SAMPLES } from "../data/preeti-reference";
import type { LegacyNepaliFont, NumeralStyle, PreetiDirection } from "../types";
import {
  countTextStats,
  detectLikelyScript,
  preetiToUnicode,
  unicodeToPreeti,
} from "../utils/preeti-unicode";
import { CopyActionButton } from "./copy-action-button";

const DIRECTION_OPTIONS: readonly SegmentedOption<PreetiDirection>[] = [
  { value: "preeti-to-unicode", label: "Preeti → Unicode" },
  { value: "unicode-to-preeti", label: "Unicode → Preeti" },
];

const NUMERAL_OPTIONS: readonly SegmentedOption<NumeralStyle>[] = [
  { value: "nepali", label: "०-९" },
  { value: "english", label: "0-9" },
];

type AsciiDigitMode = "convert" | "keep";

const DIGIT_CONVERT_OPTIONS: readonly SegmentedOption<AsciiDigitMode>[] = [
  { value: "convert", label: "0-9 → ०-९" },
  { value: "keep", label: "Keep 0-9" },
];

// Avoid showing a script-mismatch banner on 1–2 stray characters while typing.
const MIN_PREETI_DETECT_LENGTH = 3;

const FONT_LABELS: Record<LegacyNepaliFont, string> = {
  preeti: "Preeti",
  kantipur: "Kantipur",
  pcs: "PCS Nepali",
};

export function PreetiUnicodeView() {
  const [direction, setDirection] = useState<PreetiDirection>("preeti-to-unicode");
  const [font, setFont] = useState<LegacyNepaliFont>("preeti");
  const [numerals, setNumerals] = useState<NumeralStyle>("nepali");
  const [asciiDigitMode, setAsciiDigitMode] = useState<AsciiDigitMode>("convert");
  const [input, setInput] = useState("");

  const isPreetiToUnicode = direction === "preeti-to-unicode";

  const output = useMemo(() => {
    if (!input) {
      return "";
    }
    if (isPreetiToUnicode) {
      return preetiToUnicode(input, { font, numerals });
    }
    return unicodeToPreeti(input, { convertAsciiDigits: asciiDigitMode === "convert" });
  }, [input, isPreetiToUnicode, font, numerals, asciiDigitMode]);

  const inputStats = useMemo(() => countTextStats(input), [input]);
  const outputStats = useMemo(() => countTextStats(output), [output]);

  const detectedScript = useMemo(() => detectLikelyScript(input), [input]);
  const hasScriptMismatch =
    (isPreetiToUnicode && detectedScript === "unicode") ||
    (!isPreetiToUnicode &&
      detectedScript === "preeti" &&
      input.trim().length >= MIN_PREETI_DETECT_LENGTH);

  function handleSwap() {
    const nextDirection: PreetiDirection = isPreetiToUnicode
      ? "unicode-to-preeti"
      : "preeti-to-unicode";
    if (output) {
      setInput(output);
    }
    setDirection(nextDirection);
  }

  async function handlePaste() {
    try {
      if (typeof navigator === "undefined" || !navigator.clipboard?.readText) {
        return;
      }
      const pasted = await navigator.clipboard.readText();
      if (pasted) {
        setInput(pasted);
      }
    } catch {
      // Clipboard read permission may be denied.
    }
  }

  function handleApplySample(sample: (typeof PREETI_SAMPLES)[number]) {
    setInput(isPreetiToUnicode ? sample.preeti : sample.unicode);
    if (isPreetiToUnicode && font !== "preeti") {
      setFont("preeti");
    }
  }

  const sourceLabel = isPreetiToUnicode ? FONT_LABELS[font] : "Nepali Unicode";
  const targetLabel = isPreetiToUnicode ? "Nepali Unicode" : "Preeti";

  return (
    <WorkspaceFrame className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      {/* Header */}
      <header className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2 sm:h-12 sm:flex-nowrap sm:py-0">
        <h1 className="truncate text-sm font-semibold text-foreground">Preeti ↔ Unicode</h1>
        <SegmentedControl
          label="Conversion direction"
          options={DIRECTION_OPTIONS}
          value={direction}
          onChange={setDirection}
        />
      </header>

      {/* Inline options toolbar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border bg-muted/15 px-4 py-2">
        <div className="flex flex-wrap items-center gap-3">
          {isPreetiToUnicode ? (
            <>
              <div className="flex items-center gap-2">
                <Label
                  htmlFor="legacy-font-select"
                  className="text-[11px] font-medium text-muted-foreground"
                >
                  Font
                </Label>
                <Select value={font} onValueChange={(v) => setFont(v as LegacyNepaliFont)}>
                  <SelectTrigger id="legacy-font-select" className="h-7 w-32 bg-background text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent position="popper" align="start">
                    <SelectItem value="preeti" className="text-xs">
                      Preeti
                    </SelectItem>
                    <SelectItem value="kantipur" className="text-xs">
                      Kantipur
                    </SelectItem>
                    <SelectItem value="pcs" className="text-xs">
                      PCS Nepali
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-medium text-muted-foreground">Digits</span>
                <SegmentedControl
                  label="Output numeral format"
                  options={NUMERAL_OPTIONS}
                  value={numerals}
                  onChange={setNumerals}
                />
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-medium text-muted-foreground">Digits</span>
              <SegmentedControl
                label="ASCII digit handling"
                options={DIGIT_CONVERT_OPTIONS}
                value={asciiDigitMode}
                onChange={setAsciiDigitMode}
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="hidden text-[11px] text-muted-foreground lg:inline">Try:</span>
          {PREETI_SAMPLES.map((sample) => (
            <Button
              key={sample.id}
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => handleApplySample(sample)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              {sample.label}
            </Button>
          ))}

          <span className="mx-1 hidden h-4 w-px bg-border sm:inline-block" aria-hidden="true" />

          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={handleSwap}
            title="Swap input and output"
          >
            <ArrowLeftRight className="size-3.5" aria-hidden="true" />
            Swap
          </Button>
        </div>
      </div>

      {/* Subtle auto-detect hint when pasted text appears to match the opposite direction */}
      {hasScriptMismatch ? (
        <div
          role="status"
          className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-amber-500/8 px-4 py-1.5 text-xs text-foreground"
        >
          <span>
            {isPreetiToUnicode
              ? "Input looks like Nepali Unicode already."
              : "Input looks like Preeti keystrokes."}
          </span>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() =>
              setDirection(isPreetiToUnicode ? "unicode-to-preeti" : "preeti-to-unicode")
            }
          >
            Switch to {isPreetiToUnicode ? "Unicode → Preeti" : "Preeti → Unicode"}
          </Button>
        </div>
      ) : null}

      {/* Main split workspace */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="grid min-h-0 flex-1 grid-cols-1 divide-y divide-border md:grid-cols-2 md:divide-x md:divide-y-0">
          {/* Source pane */}
          <section aria-label={`${sourceLabel} input`} className="flex min-h-0 flex-col">
            <div className="flex h-10 shrink-0 items-center justify-between border-b border-border px-4">
              <Label
                htmlFor="preeti-unicode-input"
                className="text-xs font-medium text-muted-foreground"
              >
                {sourceLabel}
              </Label>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={handlePaste}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <ClipboardPaste className="size-3.5" aria-hidden="true" />
                  Paste
                </Button>
                {input ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => setInput("")}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                    Clear
                  </Button>
                ) : null}
              </div>
            </div>

            <Textarea
              id="preeti-unicode-input"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              spellCheck={false}
              placeholder={
                isPreetiToUnicode
                  ? "Type or paste Preeti text here… e.g. g]kfn ;/sf/"
                  : "नेपाली युनिकोड यहाँ लेख्नुहोस् वा पेस्ट गर्नुहोस्… जस्तै: नेपाल सरकार"
              }
              className={cn(
                "min-h-56 flex-1 resize-none rounded-none border-0 bg-transparent px-4 py-3.5 shadow-none focus-visible:ring-0",
                isPreetiToUnicode
                  ? "font-mono leading-relaxed md:text-sm"
                  : "text-base leading-relaxed",
              )}
            />

            <div className="flex h-8 shrink-0 items-center justify-between border-t border-border/70 px-4 text-[11px] text-muted-foreground tabular-nums">
              <span>
                {inputStats.chars} chars · {inputStats.words} words
              </span>
              <span>{isPreetiToUnicode ? "Instant conversion" : "Standard UTF-8 Devanagari"}</span>
            </div>
          </section>

          {/* Target pane */}
          <section
            aria-label={`${targetLabel} output`}
            className="flex min-h-0 flex-col bg-muted/10"
          >
            <div className="flex h-10 shrink-0 items-center justify-between border-b border-border px-4">
              <Label
                htmlFor="preeti-unicode-output"
                className="text-xs font-medium text-muted-foreground"
              >
                {targetLabel}
              </Label>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  disabled={!output}
                  onClick={() =>
                    downloadTextFile(
                      output,
                      isPreetiToUnicode ? "nepali-unicode.txt" : "nepali-preeti.txt",
                      "text/plain;charset=utf-8",
                    )
                  }
                  className="text-muted-foreground hover:text-foreground"
                >
                  <Download className="size-3.5" aria-hidden="true" />
                  .txt
                </Button>
                <CopyActionButton text={output} label="Copy" variant="default" size="xs" />
              </div>
            </div>

            <Textarea
              id="preeti-unicode-output"
              value={output}
              readOnly
              placeholder={
                isPreetiToUnicode
                  ? "Converted Nepali Unicode appears here…"
                  : "Preeti keystrokes appear here — paste into Word with Preeti font…"
              }
              className={cn(
                "min-h-56 flex-1 resize-none rounded-none border-0 bg-transparent px-4 py-3.5 shadow-none focus-visible:ring-0",
                isPreetiToUnicode
                  ? "text-base leading-relaxed"
                  : "font-mono leading-relaxed md:text-sm",
              )}
            />

            <div className="flex h-8 shrink-0 items-center justify-between border-t border-border/70 px-4 text-[11px] text-muted-foreground tabular-nums">
              <span>
                {outputStats.chars} chars · {outputStats.words} words
              </span>
              <span>
                {isPreetiToUnicode
                  ? "Ready for web, docs & messaging"
                  : "Set font to Preeti in Word / InDesign"}
              </span>
            </div>
          </section>
        </div>
      </div>
    </WorkspaceFrame>
  );
}

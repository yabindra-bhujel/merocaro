import { ArrowLeftRight, Check, Copy } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Textarea } from "~/components/ui/textarea";
import { cn } from "~/lib/utils";

import {
  type ConversionDirection,
  convertDate,
  convertDateBatch,
  formatBatchResults,
  formatBsIso,
  formatRelativeDays,
} from "../utils/date-tools";

interface DateConverterPanelProps {
  todayIso: string;
  direction: ConversionDirection;
  onDirectionChange: (next: ConversionDirection) => void;
}

export function DateConverterPanel({
  todayIso,
  direction,
  onDirectionChange,
}: DateConverterPanelProps) {
  const [singleInput, setSingleInput] = useState(() =>
    direction === "bs-to-ad" ? formatBsIso(todayIso) : todayIso,
  );
  const [batchInput, setBatchInput] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const prevDirectionRef = useRef(direction);

  const singleResult = useMemo(
    () => convertDate(singleInput, direction, todayIso),
    [singleInput, direction, todayIso],
  );

  // When direction changes (from toolbar or swap button), carry the converted date over.
  useEffect(() => {
    if (prevDirectionRef.current === direction) {
      return;
    }
    const prevResult = convertDate(
      singleInput,
      prevDirectionRef.current,
      todayIso,
    );
    prevDirectionRef.current = direction;
    if (!("error" in prevResult)) {
      setSingleInput(prevResult.targetIso);
    } else {
      setSingleInput(direction === "bs-to-ad" ? formatBsIso(todayIso) : todayIso);
    }
  }, [direction, singleInput, todayIso]);

  const batchRows = useMemo(
    () => convertDateBatch(batchInput, direction, todayIso),
    [batchInput, direction, todayIso],
  );

  const invalidBatchCount = batchRows.filter((row) => row.error).length;

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1500);
    } catch {
      // Clipboard API can be unavailable in restricted contexts.
    }
  };

  const sourceLabel = direction === "bs-to-ad" ? "BS" : "AD";
  const targetLabel = direction === "bs-to-ad" ? "AD" : "BS";

  return (
    <div className="flex h-full min-h-0 flex-col divide-y divide-border">
      {/* Single conversion */}
      <section className="px-4 py-5 md:px-6">
        <div className="mx-auto max-w-5xl">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-stretch">
            {/* Source input */}
            <div className="flex flex-col justify-between gap-2 rounded-lg border border-border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <Label
                  htmlFor="single-date-input"
                  className="text-xs font-medium text-muted-foreground"
                >
                  {sourceLabel} Date
                </Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground"
                  onClick={() =>
                    setSingleInput(
                      direction === "bs-to-ad" ? formatBsIso(todayIso) : todayIso,
                    )
                  }
                >
                  Today
                </Button>
              </div>

              <Input
                id="single-date-input"
                type="text"
                inputMode="numeric"
                placeholder={
                  direction === "bs-to-ad" ? "2083-09-15" : "2026-12-30"
                }
                value={singleInput}
                onChange={(event) => setSingleInput(event.target.value)}
                className="h-10 font-mono text-lg font-medium tracking-tight tabular-nums"
              />

              <p className="text-[11px] text-muted-foreground">
                {"error" in singleResult ? (
                  <span className="text-destructive" role="alert">
                    {singleResult.error}
                  </span>
                ) : (
                  <>
                    {singleResult.sourceReadable} · accepts{" "}
                    <code className="font-mono">-</code>{" "}
                    <code className="font-mono">/</code>{" "}
                    <code className="font-mono">.</code>
                  </>
                )}
              </p>
            </div>

            {/* Swap button */}
            <div className="flex items-center justify-center">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Swap conversion direction"
                title="Swap direction"
                onClick={() =>
                  onDirectionChange(
                    direction === "bs-to-ad" ? "ad-to-bs" : "bs-to-ad",
                  )
                }
              >
                <ArrowLeftRight aria-hidden="true" />
              </Button>
            </div>

            {/* Target result */}
            <div className="flex flex-col justify-between gap-2 rounded-lg border border-border bg-muted/25 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  {targetLabel} Result
                </span>
                {!("error" in singleResult) ? (
                  <span className="rounded-full bg-background px-2 py-0.5 text-[11px] text-muted-foreground ring-1 ring-border tabular-nums">
                    {formatRelativeDays(singleResult.offsetFromToday)}
                  </span>
                ) : null}
              </div>

              {"error" in singleResult ? (
                <div className="flex h-10 items-center font-mono text-sm text-muted-foreground">
                  —
                </div>
              ) : (
                <div className="flex min-h-10 items-center justify-between gap-2">
                  <div className="font-mono text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                    {singleResult.targetIso}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 shrink-0 gap-1.5 px-2.5 text-xs"
                    onClick={() =>
                      handleCopy("single-iso", singleResult.targetIso)
                    }
                  >
                    {copiedKey === "single-iso" ? (
                      <Check className="size-3.5" aria-hidden="true" />
                    ) : (
                      <Copy className="size-3.5" aria-hidden="true" />
                    )}
                    {copiedKey === "single-iso" ? "Copied" : "Copy"}
                  </Button>
                </div>
              )}

              <p className="text-[11px] text-muted-foreground">
                {"error" in singleResult
                  ? "Enter a valid date to see the conversion."
                  : `${singleResult.targetReadable} · ${singleResult.weekday}`}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Batch conversion */}
      <section className="flex min-h-0 flex-1 flex-col px-4 py-5 md:px-6">
        <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <Label
                htmlFor="batch-date-input"
                className="text-sm font-medium text-foreground"
              >
                Batch Conversion ({sourceLabel} → {targetLabel})
              </Label>
              <p className="text-xs text-muted-foreground">
                Paste one date per line from Excel or spreadsheets.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {batchRows.length > 0 ? (
                <span className="text-xs text-muted-foreground tabular-nums">
                  {batchRows.length} {batchRows.length === 1 ? "row" : "rows"}
                  {invalidBatchCount > 0 ? (
                    <span className="text-destructive">
                      {" "}
                      · {invalidBatchCount} invalid
                    </span>
                  ) : null}
                </span>
              ) : null}
              {batchInput ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2.5 text-xs"
                  onClick={() => setBatchInput("")}
                >
                  Clear
                </Button>
              ) : null}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 gap-1.5 px-2.5 text-xs"
                disabled={batchRows.length === 0}
                onClick={() =>
                  handleCopy("batch-results", formatBatchResults(batchRows))
                }
              >
                {copiedKey === "batch-results" ? (
                  <Check className="size-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="size-3.5" aria-hidden="true" />
                )}
                {copiedKey === "batch-results" ? "Copied" : "Copy results"}
              </Button>
            </div>
          </div>

          <div className="grid min-h-0 flex-1 gap-4 md:grid-cols-[minmax(0,280px)_minmax(0,1fr)]">
            <Textarea
              id="batch-date-input"
              rows={8}
              placeholder={
                direction === "bs-to-ad"
                  ? "2083-01-01\n2083-07-03\n2083-09-15"
                  : "2026-04-14\n2026-10-20\n2026-12-30"
              }
              value={batchInput}
              onChange={(event) => setBatchInput(event.target.value)}
              className="min-h-48 resize-y font-mono text-xs leading-6 tabular-nums placeholder:text-muted-foreground/50"
            />

            <div className="flex min-h-48 flex-col overflow-hidden rounded-lg border border-border bg-card">
              {batchRows.length === 0 ? (
                <div className="flex flex-1 items-center justify-center p-6 text-center text-xs text-muted-foreground">
                  Converted results will appear here as you paste dates.
                </div>
              ) : (
                <div className="overflow-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 border-b border-border bg-muted/60 text-muted-foreground backdrop-blur-xs">
                      <tr>
                        <th className="w-10 px-3 py-2 font-medium">#</th>
                        <th className="px-3 py-2 font-medium">{sourceLabel}</th>
                        <th className="px-3 py-2 font-medium">{targetLabel}</th>
                        <th className="px-3 py-2 font-medium">Readable</th>
                        <th className="px-3 py-2 font-medium">Weekday</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {batchRows.map((row) => (
                        <tr
                          key={`${row.lineNumber}-${row.input}`}
                          className={cn(row.error && "bg-destructive/5")}
                        >
                          <td className="px-3 py-2 text-muted-foreground tabular-nums">
                            {row.lineNumber}
                          </td>
                          <td className="px-3 py-2 font-mono text-muted-foreground tabular-nums">
                            {row.input}
                          </td>
                          {row.error ? (
                            <td colSpan={3} className="px-3 py-2 text-destructive">
                              {row.error}
                            </td>
                          ) : (
                            <>
                              <td className="px-3 py-2 font-mono font-medium text-foreground tabular-nums">
                                {row.resultIso}
                              </td>
                              <td className="px-3 py-2 text-muted-foreground">
                                {row.readable}
                              </td>
                              <td className="px-3 py-2 text-muted-foreground">
                                {row.weekday}
                              </td>
                            </>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

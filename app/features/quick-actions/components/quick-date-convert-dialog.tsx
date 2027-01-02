import { Check, Copy } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router";

import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  BS_MONTH_NAMES,
  formatIsoParts,
  getLocalTodayIso,
  toAdIso,
  toBsDate,
} from "~/lib/nepali-date";

interface QuickDateConvertDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function convertAdToBsLabel(adIso: string): { numeric: string; label: string } | null {
  const match = ISO_RE.exec(adIso.trim());
  if (!match) {
    return null;
  }
  try {
    const bs = toBsDate(adIso.trim());
    const monthName = BS_MONTH_NAMES[bs.month - 1] ?? String(bs.month);
    return {
      numeric: formatIsoParts(bs.year, bs.month, bs.day),
      label: `${monthName} ${bs.day}, ${bs.year}`,
    };
  } catch {
    return null;
  }
}

function convertBsToAdIso(bsInput: string): string | null {
  const match = ISO_RE.exec(bsInput.trim());
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 32) {
    return null;
  }
  try {
    return toAdIso(year, month, day);
  } catch {
    return null;
  }
}

export function QuickDateConvertDialog({ open, onOpenChange }: QuickDateConvertDialogProps) {
  const todayIso = useMemo(() => getLocalTodayIso(), []);
  const initialBs = useMemo(() => {
    const bs = toBsDate(todayIso);
    return formatIsoParts(bs.year, bs.month, bs.day);
  }, [todayIso]);

  const [adValue, setAdValue] = useState(todayIso);
  const [bsValue, setBsValue] = useState(initialBs);
  const [copiedField, setCopiedField] = useState<"ad" | "bs" | null>(null);

  const bsPreview = useMemo(() => convertAdToBsLabel(adValue), [adValue]);
  const adPreview = useMemo(() => convertBsToAdIso(bsValue), [bsValue]);

  function handleOpenChange(next: boolean) {
    if (!next) {
      setAdValue(todayIso);
      setBsValue(initialBs);
      setCopiedField(null);
    }
    onOpenChange(next);
  }

  function handleAdChange(next: string) {
    setAdValue(next);
    const converted = convertAdToBsLabel(next);
    if (converted) {
      setBsValue(converted.numeric);
    }
  }

  function handleBsChange(next: string) {
    setBsValue(next);
    const converted = convertBsToAdIso(next);
    if (converted) {
      setAdValue(converted);
    }
  }

  async function copyText(field: "ad" | "bs", text: string) {
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 1500);
    } catch {
      // Ignore clipboard permission errors.
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>BS ↔ AD converter</DialogTitle>
          <DialogDescription>Convert a date between Bikram Sambat and Gregorian.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="quick-convert-ad" className="text-xs">
              AD date (YYYY-MM-DD)
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id="quick-convert-ad"
                value={adValue}
                onChange={(event) => handleAdChange(event.target.value)}
                placeholder="2027-01-02"
                className="font-mono tabular-nums"
                autoFocus
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Copy AD date"
                disabled={!adPreview}
                onClick={() => void copyText("ad", adValue)}
              >
                {copiedField === "ad" ? (
                  <Check className="size-4" aria-hidden="true" />
                ) : (
                  <Copy className="size-4" aria-hidden="true" />
                )}
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="quick-convert-bs" className="text-xs">
              BS date (YYYY-MM-DD)
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id="quick-convert-bs"
                value={bsValue}
                onChange={(event) => handleBsChange(event.target.value)}
                placeholder="2083-09-18"
                className="font-mono tabular-nums"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Copy BS date"
                disabled={!bsPreview}
                onClick={() => void copyText("bs", bsValue)}
              >
                {copiedField === "bs" ? (
                  <Check className="size-4" aria-hidden="true" />
                ) : (
                  <Copy className="size-4" aria-hidden="true" />
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {bsPreview ? bsPreview.label : "Enter a valid BS or AD date (YYYY-MM-DD)."}
            </p>
          </div>
        </div>

        <DialogFooter className="sm:justify-between">
          <Link
            to="/date-tools/converter"
            onClick={() => handleOpenChange(false)}
            className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
          >
            Open full converter
          </Link>
          <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

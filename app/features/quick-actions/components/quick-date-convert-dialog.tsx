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
import { CopyActionButton } from "~/shared/components/copy-action-button";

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

  const bsPreview = useMemo(() => convertAdToBsLabel(adValue), [adValue]);
  const adPreview = useMemo(() => convertBsToAdIso(bsValue), [bsValue]);

  function handleOpenChange(next: boolean) {
    if (!next) {
      setAdValue(todayIso);
      setBsValue(initialBs);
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

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>BS ↔ AD converter</DialogTitle>
          <DialogDescription>Convert a date between Bikram Sambat and Gregorian.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="quick-convert-ad" size="sm">
              AD date (YYYY-MM-DD)
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id="quick-convert-ad"
                numeric
                value={adValue}
                onChange={(event) => handleAdChange(event.target.value)}
                placeholder="2027-01-02"
                autoFocus
              />
              <CopyActionButton
                text={adValue}
                ariaLabel="Copy AD date"
                variant="outline"
                size="icon"
                disabled={!adPreview}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="quick-convert-bs" size="sm">
              BS date (YYYY-MM-DD)
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id="quick-convert-bs"
                numeric
                value={bsValue}
                onChange={(event) => handleBsChange(event.target.value)}
                placeholder="2083-09-18"
              />
              <CopyActionButton
                text={bsValue}
                ariaLabel="Copy BS date"
                variant="outline"
                size="icon"
                disabled={!bsPreview}
              />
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

import { Calendar, Hash, Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { useState } from "react";

import { Switch } from "~/components/ui/switch";
import {
  readSavedNumberFormat,
  saveNumberFormat,
  type CurrencyNumberFormat,
} from "~/features/finance/utils/currency";
import { WORKSPACE_NAV_ITEMS } from "~/features/workspace-shell/config/navigation";
import {
  readSavedCalendarSystem,
  saveCalendarSystem,
  type CalendarSystemPreference,
} from "~/lib/nepali-date";
import {
  notifyPreferencesChanged,
  readHiddenNavIds,
  readSavedTheme,
  saveHiddenNavIds,
  saveTheme,
  type ThemePreference,
} from "~/lib/preferences";
import { cn } from "~/lib/utils";
import { WorkspaceFrame } from "~/shared/components/workspace-frame";

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
}

const CALENDAR_OPTIONS: readonly SegmentedOption<CalendarSystemPreference>[] = [
  { value: "bs", label: "BS" },
  { value: "ad", label: "AD" },
];

const NUMBER_FORMAT_OPTIONS: readonly SegmentedOption<CurrencyNumberFormat>[] = [
  { value: "nepal", label: "1,00,000" },
  { value: "intl", label: "100,000" },
];

const THEME_OPTIONS: readonly SegmentedOption<ThemePreference>[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

interface SegmentedControlProps<T extends string> {
  label: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex h-8 items-center rounded-lg border border-border bg-muted/50 p-0.5"
    >
      {options.map((option) => {
        const Icon = option.icon;
        const isActive = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex h-full items-center gap-1.5 rounded-md px-3 text-xs font-medium whitespace-nowrap transition-colors",
              isActive
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {Icon ? <Icon className="size-3.5" aria-hidden="true" /> : null}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function SettingsView() {
  const [calendarSystem, setCalendarSystem] =
    useState<CalendarSystemPreference>(() => readSavedCalendarSystem());
  const [numberFormat, setNumberFormat] = useState<CurrencyNumberFormat>(() =>
    readSavedNumberFormat(),
  );
  const [theme, setTheme] = useState<ThemePreference>(() => readSavedTheme());
  const [hiddenIds, setHiddenIds] = useState<string[]>(() =>
    readHiddenNavIds(),
  );

  const hiddenSet = new Set(hiddenIds);
  const groupItems = WORKSPACE_NAV_ITEMS.filter(
    (item) => item.children && item.children.length > 0,
  );
  const standaloneItems = WORKSPACE_NAV_ITEMS.filter(
    (item) => !item.children || item.children.length === 0,
  );

  function handleCalendarChange(next: CalendarSystemPreference) {
    setCalendarSystem(next);
    saveCalendarSystem(next);
    notifyPreferencesChanged();
  }

  function handleNumberFormatChange(next: CurrencyNumberFormat) {
    setNumberFormat(next);
    saveNumberFormat(next);
    notifyPreferencesChanged();
  }

  function handleThemeChange(next: ThemePreference) {
    setTheme(next);
    saveTheme(next);
  }

  function toggleNavItem(id: string) {
    const next = hiddenSet.has(id)
      ? hiddenIds.filter((item) => item !== id)
      : [...hiddenIds, id];
    setHiddenIds(next);
    saveHiddenNavIds(next);
  }

  function handleShowAll() {
    setHiddenIds([]);
    saveHiddenNavIds([]);
  }

  return (
    <WorkspaceFrame className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <header className="flex h-12 shrink-0 items-center border-b border-border px-4">
        <h1 className="text-sm font-semibold text-foreground">Settings</h1>
      </header>

      <div className="scroll-region min-h-0 flex-1">
        <div className="w-full space-y-8 p-4 sm:p-6">
          {/* Preferences */}
          <section aria-label="Preferences">
            <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
              <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <Calendar
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <div>
                    <div className="text-sm font-medium text-foreground">
                      Calendar System
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Calendar, Budget, Interest, and Notes
                    </div>
                  </div>
                </div>
                <SegmentedControl
                  label="Calendar system"
                  options={CALENDAR_OPTIONS}
                  value={calendarSystem}
                  onChange={handleCalendarChange}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <Hash
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <div>
                    <div className="text-sm font-medium text-foreground">
                      Number Format
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Lakh / crore or international grouping
                    </div>
                  </div>
                </div>
                <SegmentedControl
                  label="Number format"
                  options={NUMBER_FORMAT_OPTIONS}
                  value={numberFormat}
                  onChange={handleNumberFormatChange}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <Sun
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <div>
                    <div className="text-sm font-medium text-foreground">
                      Appearance
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Light, dark, or match system
                    </div>
                  </div>
                </div>
                <SegmentedControl
                  label="Appearance"
                  options={THEME_OPTIONS}
                  value={theme}
                  onChange={handleThemeChange}
                />
              </div>
            </div>
          </section>

          {/* Sidebar visibility */}
          <section aria-label="Sidebar visibility" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  Sidebar
                </h2>
                {hiddenIds.length > 0 ? (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground tabular-nums">
                    {hiddenIds.length} hidden
                  </span>
                ) : null}
              </div>
              {hiddenIds.length > 0 ? (
                <button
                  type="button"
                  onClick={handleShowAll}
                  className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  Show all
                </button>
              ) : null}
            </div>

            <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
              {groupItems.map((item) => {
                const Icon = item.icon;
                const isParentHidden = hiddenSet.has(item.id);
                return (
                  <div
                    key={item.id}
                    className={cn(
                      "flex flex-col overflow-hidden rounded-lg border border-border bg-card transition-opacity",
                      isParentHidden && "opacity-70",
                    )}
                  >
                    <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/35 px-4 py-2.5">
                      <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                        <Icon
                          className="size-4 text-muted-foreground"
                          aria-hidden="true"
                        />
                        {item.label}
                      </span>
                      <Switch
                        checked={!isParentHidden}
                        aria-label={`Show ${item.label}`}
                        onCheckedChange={() => toggleNavItem(item.id)}
                      />
                    </div>

                    <div className="divide-y divide-border">
                      {item.children?.map((child) => {
                        const ChildIcon = child.icon;
                        const isChildVisible = !hiddenSet.has(child.id);
                        return (
                          <div
                            key={child.id}
                            className={cn(
                              "flex items-center justify-between gap-3 px-4 py-2.5",
                              isParentHidden && "opacity-50",
                            )}
                          >
                            <span className="flex items-center gap-2 text-xs font-medium text-foreground">
                              <ChildIcon
                                className="size-3.5 text-muted-foreground"
                                aria-hidden="true"
                              />
                              {child.label}
                            </span>
                            <Switch
                              checked={isChildVisible}
                              disabled={isParentHidden}
                              aria-label={`Show ${child.label}`}
                              onCheckedChange={() => toggleNavItem(child.id)}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {standaloneItems.map((item) => {
                const Icon = item.icon;
                const isVisible = !hiddenSet.has(item.id);
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 sm:col-span-2"
                  >
                    <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                      <Icon
                        className="size-4 text-muted-foreground"
                        aria-hidden="true"
                      />
                      {item.label}
                    </span>
                    <Switch
                      checked={isVisible}
                      aria-label={`Show ${item.label}`}
                      onCheckedChange={() => toggleNavItem(item.id)}
                    />
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </WorkspaceFrame>
  );
}

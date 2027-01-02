import { useCallback, useEffect, useState } from "react";
import { Outlet } from "react-router";

import { useCommandPaletteNotes } from "~/features/notes/hooks/use-command-palette-notes";
import {
  QuickDateConvertDialog,
  QuickExpenseDialog,
  QuickNoteDialog,
} from "~/features/quick-actions";
import { useGoogleDriveAutoSync } from "~/features/settings/hooks/use-google-drive-auto-sync";
import { AppShell } from "~/features/workspace-shell";
import { notifyWorkspaceDataChanged, subscribeToQuickActions } from "~/lib/workspace-events";
import type { CommandPaletteActionId } from "~/shared/command-palette/commands";
import { CommandPalette, useCommandPaletteShortcut } from "~/shared/components/command-palette";

export default function WorkspaceLayoutRoute() {
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [quickExpenseOpen, setQuickExpenseOpen] = useState(false);
  const [quickNoteOpen, setQuickNoteOpen] = useState(false);
  const [quickDateOpen, setQuickDateOpen] = useState(false);
  const noteItems = useCommandPaletteNotes(commandPaletteOpen);
  const openCommandPalette = useCallback(() => setCommandPaletteOpen(true), []);
  useCommandPaletteShortcut(openCommandPalette);
  useGoogleDriveAutoSync();

  const handleAction = useCallback((actionId: CommandPaletteActionId) => {
    if (actionId === "quick-expense") {
      setQuickExpenseOpen(true);
      return;
    }
    if (actionId === "quick-note") {
      setQuickNoteOpen(true);
      return;
    }
    if (actionId === "quick-date-convert") {
      setQuickDateOpen(true);
    }
  }, []);

  useEffect(() => {
    return subscribeToQuickActions(handleAction);
  }, [handleAction]);

  return (
    <AppShell onOpenCommandPalette={openCommandPalette}>
      <Outlet />
      <CommandPalette
        open={commandPaletteOpen}
        noteItems={noteItems}
        onOpenChange={setCommandPaletteOpen}
        onAction={handleAction}
      />
      <QuickExpenseDialog
        open={quickExpenseOpen}
        onOpenChange={setQuickExpenseOpen}
        onSaved={notifyWorkspaceDataChanged}
      />
      <QuickNoteDialog open={quickNoteOpen} onOpenChange={setQuickNoteOpen} />
      <QuickDateConvertDialog open={quickDateOpen} onOpenChange={setQuickDateOpen} />
    </AppShell>
  );
}

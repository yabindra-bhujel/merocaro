import { useCallback, useState } from "react";
import { Outlet } from "react-router";

import { useCommandPaletteNotes } from "~/features/notes/hooks/use-command-palette-notes";
import { useGoogleDriveAutoSync } from "~/features/settings/hooks/use-google-drive-auto-sync";
import { AppShell } from "~/features/workspace-shell";
import { CommandPalette, useCommandPaletteShortcut } from "~/shared/components/command-palette";

export default function WorkspaceLayoutRoute() {
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const noteItems = useCommandPaletteNotes(commandPaletteOpen);
  const openCommandPalette = useCallback(() => setCommandPaletteOpen(true), []);
  useCommandPaletteShortcut(openCommandPalette);
  useGoogleDriveAutoSync();

  return (
    <AppShell onOpenCommandPalette={openCommandPalette}>
      <Outlet />
      <CommandPalette
        open={commandPaletteOpen}
        noteItems={noteItems}
        onOpenChange={setCommandPaletteOpen}
      />
    </AppShell>
  );
}

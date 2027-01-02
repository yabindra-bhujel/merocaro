import { useState, type SubmitEvent } from "react";
import { useNavigate } from "react-router";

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
import { Textarea } from "~/components/ui/textarea";
import type { NoteRepository } from "~/features/notes/data/note-repository";
import { createSqliteNoteRepository } from "~/features/notes/data/sqlite-note-repository";

interface QuickNoteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  noteRepository?: NoteRepository;
}

let cachedNoteRepo: NoteRepository | null = null;

function getDefaultNoteRepository(): NoteRepository {
  if (!cachedNoteRepo) {
    cachedNoteRepo = createSqliteNoteRepository();
  }
  return cachedNoteRepo;
}

export function QuickNoteDialog({ open, onOpenChange, noteRepository }: QuickNoteDialogProps) {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setTitle("");
    setContent("");
    setError(null);
  }

  function handleOpenChange(next: boolean) {
    if (!next) {
      reset();
    }
    onOpenChange(next);
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const repo = noteRepository ?? getDefaultNoteRepository();
      const created = await repo.create({
        title: title.trim() || "Untitled",
        content,
      });
      handleOpenChange(false);
      navigate(`/notes/${created.id}`);
    } catch {
      setError("Could not create note.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New note</DialogTitle>
          <DialogDescription>Capture a quick note and open it in the editor.</DialogDescription>
        </DialogHeader>

        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="quick-note-title" className="text-xs">
              Title
            </Label>
            <Input
              id="quick-note-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Meeting notes, checklist, idea…"
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="quick-note-content" className="text-xs">
              Body (optional)
            </Label>
            <Textarea
              id="quick-note-content"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Write in Markdown…"
              rows={4}
            />
          </div>

          {error ? <p className="text-xs text-destructive">{error}</p> : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Creating…" : "Create note"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

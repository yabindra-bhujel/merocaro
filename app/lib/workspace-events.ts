/** Custom event fired when a quick action or tool mutates workspace SQLite data. */
export const WORKSPACE_DATA_CHANGE_EVENT = "slate:workspace-data-change";

/** Custom event fired to open a shared Quick Action dialog mounted in the app layout. */
export const OPEN_QUICK_ACTION_EVENT = "slate:open-quick-action";

export type QuickActionKind = "quick-expense" | "quick-note" | "quick-date-convert";

export function notifyWorkspaceDataChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(WORKSPACE_DATA_CHANGE_EVENT));
  }
}

export function subscribeToWorkspaceDataChanges(listener: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  window.addEventListener(WORKSPACE_DATA_CHANGE_EVENT, listener);
  return () => window.removeEventListener(WORKSPACE_DATA_CHANGE_EVENT, listener);
}

export function requestQuickAction(action: QuickActionKind): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<QuickActionKind>(OPEN_QUICK_ACTION_EVENT, { detail: action }),
    );
  }
}

export function subscribeToQuickActions(listener: (action: QuickActionKind) => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  function handleEvent(event: Event) {
    const customEvent = event as CustomEvent<QuickActionKind>;
    if (customEvent.detail) {
      listener(customEvent.detail);
    }
  }

  window.addEventListener(OPEN_QUICK_ACTION_EVENT, handleEvent);
  return () => window.removeEventListener(OPEN_QUICK_ACTION_EVENT, handleEvent);
}

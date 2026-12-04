export type WorkspaceShortcutDefinition = {
  id: "focus-panel" | "toggle-fold" | "toggle-maximize" | "minimize-panel" | "reset-layout";
  label: string;
  keys: string;
};

export const DEFAULT_WORKSPACE_SHORTCUTS: readonly WorkspaceShortcutDefinition[] = [
  { id: "focus-panel", label: "Focus or restore a panel", keys: "1–9" },
  { id: "toggle-fold", label: "Fold or unfold the focused panel", keys: "F" },
  { id: "toggle-maximize", label: "Maximize or restore the focused panel", keys: "M" },
  { id: "minimize-panel", label: "Minimize the focused panel", keys: "X" },
  { id: "reset-layout", label: "Reset the workspace layout", keys: "R" },
];

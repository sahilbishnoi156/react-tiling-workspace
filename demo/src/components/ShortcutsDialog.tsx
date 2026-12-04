import { useEffect } from "react";
import { DEFAULT_WORKSPACE_SHORTCUTS } from "react-tiling-workspace";

type ShortcutsDialogProps = {
  open: boolean;
  onClose: () => void;
};

const EXTRA_INTERACTIONS = [
  { keys: "Drag edge", label: "Resize split or snap-fold past threshold" },
  { keys: "Double-click edge", label: "Equalize adjacent panes to 50 / 50" },
  { keys: "Drag header", label: "Split left, right, above, below, or dock to top bar" },
  { keys: "Double-click header", label: "Maximize or restore panel" },
];

export function ShortcutsDialog({ open, onClose }: ShortcutsDialogProps) {
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-shortcuts-title"
      onClick={onClose}
      className="rtw-animate-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="rtw-animate-modal w-full max-w-md overflow-hidden rounded-2xl border border-(--rtw-border) bg-(--rtw-surface) shadow-[var(--rtw-shadow-dialog)]"
      >
        <div className="flex items-center justify-between border-b border-(--rtw-border-muted) bg-(--rtw-surface-header) px-5 py-3.5">
          <div>
            <h2 id="demo-shortcuts-title" className="text-sm font-semibold text-(--rtw-text-strong)">
              Keyboard & Gestures
            </h2>
            <p className="text-xs text-(--rtw-text-subtle)">
              Navigate and arrange tiles without leaving the keyboard.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts dialog"
            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-(--rtw-text-subtle) transition-colors hover:bg-(--rtw-surface-hover) hover:text-(--rtw-text-strong)"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-4">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        <div className="divide-y divide-(--rtw-border-muted) p-5">
          <div className="space-y-2.5 pb-4">
            <div className="text-[11px] font-medium text-(--rtw-text-subtle)">Keyboard shortcuts</div>
            {DEFAULT_WORKSPACE_SHORTCUTS.map((shortcut) => (
              <div key={shortcut.id} className="flex items-center justify-between gap-4 text-xs">
                <span className="text-(--rtw-text)">{shortcut.label}</span>
                <kbd className="shrink-0 rounded-md border border-(--rtw-border-strong) bg-(--rtw-surface-subtle) px-2 py-0.5 font-mono text-[11px] font-semibold text-(--rtw-text-strong)">
                  {shortcut.keys}
                </kbd>
              </div>
            ))}
          </div>

          <div className="space-y-2.5 pt-4">
            <div className="text-[11px] font-medium text-(--rtw-text-subtle)">Pointer gestures</div>
            {EXTRA_INTERACTIONS.map((item) => (
              <div key={item.keys} className="flex items-center justify-between gap-4 text-xs">
                <span className="text-(--rtw-text)">{item.label}</span>
                <span className="shrink-0 font-mono text-[11px] font-medium text-(--rtw-accent)">
                  {item.keys}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

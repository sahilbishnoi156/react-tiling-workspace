import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { ComponentPreview } from "./components/ComponentPreview";
import { ShortcutsDialog } from "./components/ShortcutsDialog";
import { ThemePicker } from "./components/ThemePicker";
import { WorkspaceShowcase } from "./components/WorkspaceShowcase";
import { STUDIO_THEMES, type ThemePreset } from "./themes";

const DEFAULT_THEME_ID = "paper-ink";

function WorkspaceMark() {
  return (
    <span className="grid size-7 place-items-center rounded-md border border-(--rtw-border-strong) bg-(--rtw-surface) text-(--rtw-accent)">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.85}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4"
        aria-hidden="true"
      >
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <line x1="10" y1="3" x2="10" y2="21" />
        <line x1="10" y1="12" x2="21" y2="12" />
      </svg>
    </span>
  );
}

function KeyboardIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-3.5"
      aria-hidden="true"
    >
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="M6 8h.01" />
      <path d="M10 8h.01" />
      <path d="M14 8h.01" />
      <path d="M18 8h.01" />
      <path d="M8 12h.01" />
      <path d="M12 12h.01" />
      <path d="M16 12h.01" />
      <path d="M7 16h10" />
    </svg>
  );
}

export default function App() {
  const searchParams =
    typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
  const isIsolatedPreview = searchParams?.get("preview") === "1";
  const initialThemeFromQuery = searchParams?.get("theme");

  const [themeId, setThemeId] = useState(() => {
    if (initialThemeFromQuery && STUDIO_THEMES.some((theme) => theme.id === initialThemeFromQuery)) {
      return initialThemeFromQuery;
    }
    return DEFAULT_THEME_ID;
  });
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const activeTheme =
    STUDIO_THEMES.find((theme) => theme.id === themeId) ??
    STUDIO_THEMES.find((theme) => theme.id === DEFAULT_THEME_ID) ??
    STUDIO_THEMES[0];

  useEffect(() => {
    if (!isIsolatedPreview) return;

    function handleMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string; themeId?: string } | null;
      if (data?.type === "rtw-theme" && data.themeId) {
        setThemeId(data.themeId);
      }
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [isIsolatedPreview]);

  useEffect(() => {
    if (isIsolatedPreview) return;

    function handleShortcutHelp(event: KeyboardEvent) {
      if (event.key !== "?" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      event.preventDefault();
      setShortcutsOpen((previous) => !previous);
    }

    window.addEventListener("keydown", handleShortcutHelp);
    return () => window.removeEventListener("keydown", handleShortcutHelp);
  }, [isIsolatedPreview]);

  const handleSelectTheme = useCallback((nextTheme: ThemePreset) => {
    setThemeId(nextTheme.id);
  }, []);

  if (isIsolatedPreview) {
    return (
      <div
        data-theme={activeTheme.id}
        data-mode={activeTheme.mode}
        style={activeTheme.vars as CSSProperties}
        className="demo-shell h-dvh w-full overflow-hidden p-2"
      >
        <WorkspaceShowcase className="h-full" storageKey="rtw-preview-frame.layout.v1" />
      </div>
    );
  }

  return (
    <div
      data-theme={activeTheme.id}
      data-mode={activeTheme.mode}
      style={activeTheme.vars as CSSProperties}
      className="demo-shell flex h-dvh flex-col overflow-hidden"
    >
      <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      <header className="flex h-12 shrink-0 items-center justify-between gap-4 border-b border-(--rtw-border) bg-(--rtw-surface-header) px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <WorkspaceMark />
          <span className="truncate text-sm font-semibold tracking-[-0.015em] text-(--rtw-text-strong)">
            react-tiling-workspace
          </span>
          <span className="hidden rounded border border-(--rtw-border) px-1.5 py-0.5 text-[10px] text-(--rtw-text-subtle) sm:inline">
            Playground
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <ThemePicker activeTheme={activeTheme} onSelectTheme={handleSelectTheme} />
          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            aria-label="Keyboard shortcuts"
            title="Keyboard shortcuts (?)"
            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-(--rtw-border) bg-(--rtw-surface) text-(--rtw-text-muted) transition-colors hover:border-(--rtw-border-strong) hover:text-(--rtw-text-strong)"
          >
            <KeyboardIcon />
          </button>
        </div>
      </header>

      <main className="min-h-0 flex-1 p-2 sm:p-4">
        <ComponentPreview activeTheme={activeTheme} />
      </main>
    </div>
  );
}

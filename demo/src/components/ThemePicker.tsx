import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { STUDIO_THEMES, type ThemePreset } from "../themes";

type ThemePickerProps = {
  activeTheme: ThemePreset;
  onSelectTheme: (theme: ThemePreset) => void;
  mobile?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

type ModeFilter = "all" | "dark" | "light";

function ThemeModeIcon({ mode }: { mode: ThemePreset["mode"] }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-3.5"
    >
      {mode === "dark" ? (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2" />
          <path d="M12 20v2" />
          <path d="m4.93 4.93 1.41 1.41" />
          <path d="m17.66 17.66 1.41 1.41" />
          <path d="M2 12h2" />
          <path d="M20 12h2" />
          <path d="m6.34 17.66-1.41 1.41" />
          <path d="m19.07 4.93-1.41 1.41" />
        </>
      ) : (
        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
      )}
    </svg>
  );
}

function PaletteIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-4.5"
    >
      <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
      <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
      <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
      <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
      <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
    </svg>
  );
}

export function ThemePicker({
  activeTheme,
  onSelectTheme,
  mobile = false,
  open: controlledOpen,
  onOpenChange,
}: ThemePickerProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const [modeFilter, setModeFilter] = useState<ModeFilter>("all");
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = useCallback(
    (nextOpen: boolean) => {
      if (controlledOpen === undefined) setUncontrolledOpen(nextOpen);
      onOpenChange?.(nextOpen);
    },
    [controlledOpen, onOpenChange],
  );

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, setOpen]);

  const handleToggleMode = () => {
    const targetMode = activeTheme.mode === "dark" ? "light" : "dark";
    const match = STUDIO_THEMES.find((theme) => theme.mode === targetMode);
    if (match) onSelectTheme(match);
  };

  const darkThemes = STUDIO_THEMES.filter((theme) => theme.mode === "dark");
  const lightThemes = STUDIO_THEMES.filter((theme) => theme.mode === "light");

  const renderPaletteCard = (theme: ThemePreset, index: number) => {
    const isActive = theme.id === activeTheme.id;
    const v = theme.vars;
    return (
      <button
        key={theme.id}
        type="button"
        role="option"
        aria-selected={isActive}
        aria-label={`${theme.label} (${theme.mode})`}
        title={theme.label}
        onClick={() => {
          onSelectTheme(theme);
          setOpen(false);
        }}
        style={{
          background: theme.preview.bg,
          animationDelay: `${Math.min(index, 8) * 35}ms`,
        }}
        className={`demo-palette-card group relative flex aspect-[16/10] cursor-pointer flex-col overflow-hidden rounded-xl border p-2.5 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--rtw-accent) ${
          isActive
            ? "border-(--rtw-accent) ring-2 ring-(--rtw-accent-ring) shadow-lg"
            : "border-(--rtw-border) hover:-translate-y-1 hover:scale-[1.015] hover:border-(--rtw-accent)/70 hover:shadow-xl"
        }`}
      >
        {/* Ambient hover glow & diagonal sheen */}
        <span
          aria-hidden="true"
          className="demo-palette-sheen pointer-events-none absolute inset-0 z-20"
        />

        {/* Single Panel Example matching WorkspaceLayoutNode + TasksPanel */}
        <div
          className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border transition-transform duration-200 group-hover:scale-[1.01]"
          style={{
            background: theme.preview.surface,
            borderColor: isActive ? theme.preview.accent : theme.preview.border,
            boxShadow: v["--rtw-shadow-panel"],
          }}
        >
          {/* Animated top focus accent bar */}
          <span
            aria-hidden="true"
            className={`h-[2px] w-full shrink-0 origin-left transition-all duration-200 ${
              isActive
                ? "scale-x-100 opacity-100"
                : "scale-x-50 opacity-75 group-hover:scale-x-100 group-hover:opacity-100"
            }`}
            style={{ background: theme.preview.accent }}
          />

          {/* Panel Header */}
          <div
            className="flex h-6 shrink-0 items-center justify-between gap-2 border-b px-2"
            style={{
              background: theme.preview.header,
              borderColor: v["--rtw-border-muted"],
            }}
          >
            <span className="flex items-center gap-1.5">
              {/* Grip dots */}
              <span className="grid grid-cols-2 gap-[1.5px] opacity-45 transition-opacity group-hover:opacity-90">
                <span className="size-[2px] rounded-full" style={{ background: v["--rtw-text-faint"] }} />
                <span className="size-[2px] rounded-full" style={{ background: v["--rtw-text-faint"] }} />
                <span className="size-[2px] rounded-full" style={{ background: v["--rtw-text-faint"] }} />
                <span className="size-[2px] rounded-full" style={{ background: v["--rtw-text-faint"] }} />
              </span>
              {/* Accent-tinted icon badge */}
              <span
                className="flex size-3.5 items-center justify-center rounded-[4px]"
                style={{ background: v["--rtw-accent-tint"] }}
              >
                <span
                  className="size-1.5 rounded-full"
                  style={{ background: theme.preview.accent }}
                />
              </span>
              {/* Title bar */}
              <span
                className="h-1.5 w-10 rounded-full"
                style={{ background: v["--rtw-text-strong"], opacity: 0.8 }}
              />
            </span>

            {/* Fold / Minimize / Maximize controls */}
            <span className="flex items-center gap-1 opacity-65 transition-opacity group-hover:opacity-100">
              <span className="h-1 w-1.5 rounded-full" style={{ background: v["--rtw-text-subtle"] }} />
              <span className="h-[1.5px] w-1.5 rounded-full" style={{ background: v["--rtw-text-subtle"] }} />
              <span
                className="size-1.5 rounded-[1.5px] border"
                style={{ borderColor: v["--rtw-text-subtle"] }}
              />
            </span>
          </div>

          {/* Panel Body */}
          <div className="flex flex-1 flex-col justify-between p-2">
            {/* Input + Add button row */}
            <div className="flex items-center gap-1.5">
              <span
                className="h-3.5 flex-1 rounded-[4px] border"
                style={{
                  background: v["--rtw-surface-muted"],
                  borderColor: theme.preview.border,
                }}
              />
              <span
                className="h-3.5 w-7 shrink-0 rounded-[4px] transition-transform duration-200 group-hover:scale-105"
                style={{ background: theme.preview.accent }}
              />
            </div>

            {/* Segmented filter bar */}
            <div
              className="flex h-3 items-center gap-1 rounded-[4px] px-1"
              style={{ background: v["--rtw-surface-subtle"] }}
            >
              <span
                className="h-2 w-6 rounded-[3px]"
                style={{ background: theme.preview.surface }}
              />
              <span
                className="h-1 w-5 rounded-full"
                style={{ background: v["--rtw-text-subtle"], opacity: 0.45 }}
              />
              <span
                className="h-1 w-5 rounded-full"
                style={{ background: v["--rtw-text-subtle"], opacity: 0.35 }}
              />
            </div>

            {/* Task list rows */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <span
                  className="flex size-2.5 shrink-0 items-center justify-center rounded-[3px]"
                  style={{ background: theme.preview.accent }}
                />
                <span
                  className="h-1.5 w-3/4 rounded-full"
                  style={{ background: v["--rtw-text-faint"], opacity: 0.55 }}
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className="size-2.5 shrink-0 rounded-[3px] border"
                  style={{ borderColor: v["--rtw-border-strong"] }}
                />
                <span
                  className="h-1.5 w-4/5 rounded-full"
                  style={{ background: v["--rtw-text"], opacity: 0.65 }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Active Checkmark Badge */}
        {isActive && (
          <span
            aria-hidden="true"
            className="demo-toast absolute right-1.5 bottom-1.5 z-30 flex size-5 items-center justify-center rounded-full shadow-md"
            style={{
              background: theme.preview.accent,
              color: v["--rtw-accent-foreground"],
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} className="size-3">
              <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        )}
      </button>
    );
  };

  const renderSection = (title: string, mode: "dark" | "light", themes: ThemePreset[], offset: number) => (
    <section key={mode} className="space-y-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold text-(--rtw-text-muted)">
          <ThemeModeIcon mode={mode} />
          <span>{title}</span>
        </div>
        <span className="font-mono text-[11px] tabular-nums text-(--rtw-text-faint)">
          {themes.length}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {themes.map((theme, idx) => renderPaletteCard(theme, offset + idx))}
      </div>
    </section>
  );

  const visibleCount =
    modeFilter === "all"
      ? STUDIO_THEMES.length
      : modeFilter === "dark"
        ? darkThemes.length
        : lightThemes.length;

  const dialog =
    open && typeof document !== "undefined"
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="demo-theme-studio-title"
            data-theme={activeTheme.id}
            data-mode={activeTheme.mode}
            style={activeTheme.vars as CSSProperties}
            className="rtw-animate-backdrop fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          >
      <div
        className="demo-theme-dialog flex max-h-[calc(100dvh-2rem)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-(--rtw-border) bg-(--rtw-surface) shadow-[var(--rtw-shadow-dialog)]"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-(--rtw-border-muted) bg-(--rtw-surface-header) px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-(--rtw-accent-tint) text-(--rtw-accent)">
              <PaletteIcon />
            </span>
            <div>
              <h2
                id="demo-theme-studio-title"
                className="text-sm font-semibold tracking-[-0.01em] text-(--rtw-text-strong)"
              >
                Theme Studio
              </h2>
              <p className="text-xs text-(--rtw-text-subtle)">
                Click any panel preview to switch workspace colors instantly.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close theme studio"
            className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-(--rtw-text-subtle) transition-colors hover:bg-(--rtw-surface-hover) hover:text-(--rtw-text-strong)"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              aria-hidden="true"
              className="size-4"
            >
              <path d="m18 6-12 12M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Mode Filter Bar */}
        <div className="flex items-center justify-between gap-3 border-b border-(--rtw-border-muted) px-5 py-3">
          <span className="text-xs font-medium text-(--rtw-text-muted)">
            {visibleCount} palettes
          </span>
          <div
            role="group"
            aria-label="Filter palettes by color mode"
            className="inline-flex items-center gap-0.5 rounded-xl border border-(--rtw-border) bg-(--rtw-surface-subtle) p-1"
          >
            {(["all", "dark", "light"] as const).map((filter) => {
              const selected = modeFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setModeFilter(filter)}
                  className={`flex h-7 cursor-pointer items-center rounded-lg px-2.5 text-xs font-semibold capitalize transition-all duration-150 ${
                    selected
                      ? "bg-(--rtw-accent) text-(--rtw-accent-foreground) shadow-sm"
                      : "text-(--rtw-text-muted) hover:bg-(--rtw-surface-hover)/60 hover:text-(--rtw-text-strong)"
                  }`}
                >
                  {filter}
                </button>
              );
            })}
          </div>
        </div>

        {/* Separate Dark & Light Sections */}
        <div
          role="listbox"
          aria-label="Workspace themes"
          className="space-y-6 overflow-y-auto p-5"
        >
          {(modeFilter === "all" || modeFilter === "dark") &&
            renderSection("Dark palettes", "dark", darkThemes, 0)}
          {(modeFilter === "all" || modeFilter === "light") &&
            renderSection("Light palettes", "light", lightThemes, darkThemes.length)}
        </div>
      </div>
    </div>,
    document.body,
  )
  : null;

  if (mobile) {
    return dialog;
  }

  return (
    <div className="flex items-center gap-1">
      {/* Quick Dark/Light flip button */}
      <button
        type="button"
        onClick={handleToggleMode}
        aria-label={activeTheme.mode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        title={activeTheme.mode === "dark" ? "Switch to light theme" : "Switch to dark theme"}
        className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-transparent text-(--rtw-text-muted) transition-colors hover:border-(--rtw-border) hover:bg-(--rtw-surface-subtle) hover:text-(--rtw-text-strong)"
      >
        <ThemeModeIcon mode={activeTheme.mode} />
      </button>

      {/* Theme Studio Dialog Trigger */}
      <button
        type="button"
        aria-label="Choose workspace theme"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className={`inline-flex h-8 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border px-2.5 text-xs font-medium transition-all duration-150 ${
          open
            ? "border-(--rtw-accent) bg-(--rtw-accent-tint) text-(--rtw-text-strong)"
            : "border-(--rtw-border) bg-(--rtw-surface-header) text-(--rtw-text) hover:border-(--rtw-border-strong) hover:bg-(--rtw-surface-subtle)"
        }`}
      >
        {/* Live 3-token color swatch */}
        <span aria-hidden="true" className="flex items-center -space-x-1">
          <span
            className="size-3 rounded-full border border-black/15"
            style={{ background: activeTheme.preview.bg }}
          />
          <span
            className="size-3 rounded-full border border-black/15"
            style={{ background: activeTheme.preview.surface }}
          />
          <span
            className="size-3 rounded-full border border-black/15"
            style={{ background: activeTheme.preview.accent }}
          />
        </span>
        <span className="hidden sm:inline">{activeTheme.label}</span>
      </button>

      {dialog}
    </div>
  );
}

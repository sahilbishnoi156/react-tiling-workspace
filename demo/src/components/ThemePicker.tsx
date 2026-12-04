import { useEffect, useRef, useState } from "react";
import { STUDIO_THEMES, type ThemePreset } from "../themes";

type ThemePickerProps = {
  activeTheme: ThemePreset;
  onSelectTheme: (theme: ThemePreset) => void;
};

export function ThemePicker({ activeTheme, onSelectTheme }: ThemePickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const darkThemes = STUDIO_THEMES.filter((theme) => theme.mode === "dark");
  const lightThemes = STUDIO_THEMES.filter((theme) => theme.mode === "light");

  useEffect(() => {
    if (!open) return;
    function handleOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleToggleMode = () => {
    const targetMode = activeTheme.mode === "dark" ? "light" : "dark";
    const match = STUDIO_THEMES.find((theme) => theme.mode === targetMode);
    if (match) onSelectTheme(match);
  };

  const renderThemeCard = (theme: ThemePreset) => {
    const isActive = theme.id === activeTheme.id;
    return (
      <button
        key={theme.id}
        type="button"
        role="option"
        aria-selected={isActive}
        onClick={() => {
          onSelectTheme(theme);
          setOpen(false);
        }}
        className={`group flex cursor-pointer flex-col overflow-hidden rounded-xl border text-left transition-all duration-150 ${
          isActive
            ? "border-(--rtw-accent) ring-1 ring-(--rtw-accent-ring)"
            : "border-(--rtw-border) hover:-translate-y-0.5 hover:border-(--rtw-accent)/60 hover:shadow-md"
        }`}
        style={{ background: theme.preview.surface }}
      >
        {/* Live miniature workspace canvas preview */}
        <div
          className="flex h-14 w-full gap-1.5 p-1.5"
          style={{ background: theme.preview.bg }}
        >
          <div
            className="flex w-5/12 flex-col overflow-hidden rounded-[4px] border"
            style={{
              background: theme.preview.surface,
              borderColor: theme.preview.border,
            }}
          >
            <div
              className="h-2 w-full border-b"
              style={{
                background: theme.preview.header,
                borderColor: theme.preview.border,
                borderTop: `2px solid ${theme.preview.accent}`,
              }}
            />
            <div className="flex flex-1 flex-col justify-center gap-1 px-1.5">
              <span
                className="block h-1 w-3/4 rounded-full"
                style={{ background: theme.preview.accent, opacity: 0.85 }}
              />
              <span
                className="block h-1 w-1/2 rounded-full"
                style={{ background: theme.preview.border }}
              />
            </div>
          </div>

          <div className="flex w-7/12 flex-col gap-1">
            <div
              className="flex flex-1 flex-col overflow-hidden rounded-[4px] border"
              style={{
                background: theme.preview.surface,
                borderColor: theme.preview.border,
              }}
            >
              <div
                className="h-1.5 w-full"
                style={{ background: theme.preview.header }}
              />
            </div>
            <div
              className="flex flex-1 flex-col overflow-hidden rounded-[4px] border"
              style={{
                background: theme.preview.surface,
                borderColor: theme.preview.border,
              }}
            >
              <div
                className="h-1.5 w-full"
                style={{ background: theme.preview.header }}
              />
            </div>
          </div>
        </div>

        {/* Theme name + accent swatch */}
        <div
          className="flex items-center justify-between gap-2 border-t px-2.5 py-2"
          style={{
            borderColor: theme.preview.border,
            background: theme.preview.surface,
          }}
        >
          <div className="min-w-0">
            <div
              className="truncate text-xs font-semibold leading-tight"
              style={{ color: theme.vars["--rtw-text-strong"] }}
            >
              {theme.label}
            </div>
            <div
              className="truncate text-[10px] leading-tight"
              style={{ color: theme.vars["--rtw-text-subtle"] }}
            >
              {theme.tagline}
            </div>
          </div>
          <span
            aria-hidden="true"
            className="flex size-4 shrink-0 items-center justify-center rounded-full"
            style={{
              background: theme.preview.accent,
              color: theme.vars["--rtw-accent-foreground"],
            }}
          >
            {isActive && (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} className="size-2.5">
                <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </span>
        </div>
      </button>
    );
  };

  return (
    <div ref={containerRef} className="relative flex items-center gap-1">
      {/* Quick Dark/Light flip button */}
      <button
        type="button"
        onClick={handleToggleMode}
        aria-label={activeTheme.mode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        title={activeTheme.mode === "dark" ? "Switch to light theme" : "Switch to dark theme"}
        className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-transparent text-(--rtw-text-muted) transition-colors hover:border-(--rtw-border) hover:bg-(--rtw-surface-subtle) hover:text-(--rtw-text-strong)"
      >
        {activeTheme.mode === "dark" ? (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2" />
            <path d="M12 20v2" />
            <path d="m4.93 4.93 1.41 1.41" />
            <path d="m17.66 17.66 1.41 1.41" />
            <path d="M2 12h2" />
            <path d="M20 12h2" />
            <path d="m6.34 17.66-1.41 1.41" />
            <path d="m19.07 4.93-1.41 1.41" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
          </svg>
        )}
      </button>

      {/* Visual Theme Gallery Trigger */}
      <button
        type="button"
        aria-label="Choose workspace theme"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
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
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={`size-3 text-(--rtw-text-subtle) transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {/* Theme Gallery Popover */}
      {open && (
        <div
          role="listbox"
          aria-label="Workspace themes"
          className="rtw-animate-modal absolute right-0 top-10 z-50 w-[308px] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-(--rtw-border) bg-(--rtw-surface) p-3.5 shadow-[var(--rtw-shadow-dialog)] sm:w-[336px]"
        >
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-semibold text-(--rtw-text-strong)">Theme Studio</h3>
              <p className="text-[11px] text-(--rtw-text-subtle)">
                Live CSS variable presets — zero runtime overhead
              </p>
            </div>
          </div>

          <div className="space-y-3.5">
            <div>
              <div className="mb-1.5 text-[11px] font-medium text-(--rtw-text-subtle)">
                Dark palettes
              </div>
              <div className="grid grid-cols-2 gap-2">
                {darkThemes.map(renderThemeCard)}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-[11px] font-medium text-(--rtw-text-subtle)">
                Light palettes
              </div>
              <div className="grid grid-cols-2 gap-2">
                {lightThemes.map(renderThemeCard)}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

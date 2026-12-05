import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { ComponentPreview } from "./components/ComponentPreview";
import { InstallationGuide } from "./components/InstallationGuide";
import { ShortcutsDialog } from "./components/ShortcutsDialog";
import { ThemePicker } from "./components/ThemePicker";
import { WorkspaceShowcase } from "./components/WorkspaceShowcase";
import { STUDIO_THEMES, type ThemePreset } from "./themes";

const DEFAULT_THEME_ID = "paper-ink";

const FEATURES = [
  {
    title: "Recursive Drag & Drop Tiling",
    description:
      "Drag any panel header onto another tile's top, bottom, left, or right edge to create nested splits up to 4 levels deep, or dock to the top bar.",
    badge: "Split Tree",
  },
  {
    title: "Snap-Folding & Reading Restore",
    description:
      "Drag dividers past the threshold to snap-fold panels into compact clickable rails. Unfolding borrows space from the sibling with the most spare room.",
    badge: "Magnetic",
  },
  {
    title: "Visual Layout Picker",
    description:
      "Built-in presets for 1–7 panels with live architectural previews, custom footer slots, and an onSaveAsDefault hook.",
    badge: "1–7 Panels",
  },
  {
    title: "Liquid-Morphing Mobile Bar",
    description:
      "Below 1024px, panels switch to a single-pane view with a GPU-composited SVG-filleted bottom navigation bar and floating submenu.",
    badge: "<1024px",
  },
  {
    title: "Keyboard-First Navigation",
    description:
      "Use 1–9 to focus or restore panels, F to fold, M to maximize, X to minimize, and R to reset — or export metadata to your own shortcut manager.",
    badge: "Shortcuts",
  },
  {
    title: "Zero Runtime Dependencies",
    description:
      "Only React peer dependencies. Styled with Tailwind and --rtw-* CSS custom properties so any palette or design system drops right in.",
    badge: "CSS Tokens",
  },
];

function BrandMark() {
  return (
    <span className="grid size-8 place-items-center rounded-lg border border-(--rtw-border-strong) bg-(--rtw-surface) text-(--rtw-accent) shadow-xs">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <line x1="10" y1="3" x2="10" y2="21" />
        <line x1="10" y1="12" x2="21" y2="12" />
      </svg>
    </span>
  );
}

function KeyboardIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round" className="size-3.5" aria-hidden="true">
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
    if (initialThemeFromQuery && STUDIO_THEMES.some((t) => t.id === initialThemeFromQuery)) {
      return initialThemeFromQuery;
    }
    return DEFAULT_THEME_ID;
  });
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const activeTheme =
    STUDIO_THEMES.find((t) => t.id === themeId) ??
    STUDIO_THEMES.find((t) => t.id === DEFAULT_THEME_ID) ??
    STUDIO_THEMES[0];

  // Listen for theme sync messages when rendered inside the responsive preview iframe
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

  // Global '?' shortcut on the landing page
  useEffect(() => {
    if (isIsolatedPreview) return;
    function handleShortcutHelp(event: KeyboardEvent) {
      if (event.key === "?" && !event.metaKey && !event.ctrlKey && !event.altKey) {
        const target = event.target as HTMLElement | null;
        if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
        event.preventDefault();
        setShortcutsOpen((prev) => !prev);
      }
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
      className="demo-shell min-h-dvh"
    >
      <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      {/* Website Header */}
      <header className="sticky top-0 z-40 border-b border-(--rtw-border) bg-(--rtw-bg)/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-(--rtw-max-width,100rem) items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <a href="#top" className="flex items-center gap-2.5 text-(--rtw-text-strong) no-underline">
              <BrandMark />
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-[-0.015em]">
                  react-tiling-workspace
                </span>
                <span className="hidden rounded-full border border-(--rtw-border) bg-(--rtw-surface) px-2 py-0.5 font-mono text-[10px] font-medium text-(--rtw-text-subtle) sm:inline-block">
                  v0.1.0
                </span>
              </div>
            </a>

            <nav aria-label="Primary" className="hidden items-center gap-5 text-xs font-medium text-(--rtw-text-muted) md:flex">
              <a href="#preview" className="transition-colors hover:text-(--rtw-text-strong)">
                Preview
              </a>
              <a href="#features" className="transition-colors hover:text-(--rtw-text-strong)">
                Features
              </a>
              <a href="#install" className="transition-colors hover:text-(--rtw-text-strong)">
                Installation
              </a>
              <a href="#about" className="transition-colors hover:text-(--rtw-text-strong)">
                Developer
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2">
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
        </div>
      </header>

      <main id="top" className="mx-auto max-w-(--rtw-max-width,100rem) px-4 pb-20 sm:px-6">
        {/* Hero */}
        <section className="py-12 sm:py-16">
          <div className="max-w-3xl space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-(--rtw-border) bg-(--rtw-surface) px-3 py-1 text-xs font-medium text-(--rtw-text-muted) shadow-xs">
              <span className="size-1.5 rounded-full bg-(--rtw-accent)" aria-hidden="true" />
              <span>Zero runtime dependencies · Built for React &amp; Tailwind</span>
            </div>
            <h1 className="text-3xl font-bold tracking-[-0.03em] text-(--rtw-text-strong) sm:text-5xl sm:leading-[1.08]">
              Recursive tiling workspaces, engineered for fluid focus.
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-(--rtw-text-muted) sm:text-lg">
              A standalone, Tailwind-friendly split-pane workspace with draggable edges, magnetic
              snap-folding rails, visual layout presets, and a liquid-morphing mobile bottom bar.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#preview"
                className="inline-flex h-10 items-center justify-center rounded-xl bg-(--rtw-accent) px-5 text-xs font-semibold text-(--rtw-accent-foreground) shadow-sm transition-colors hover:bg-(--rtw-accent-hover)"
              >
                Explore Component
              </a>
              <a
                href="#install"
                className="inline-flex h-10 items-center justify-center rounded-xl border border-(--rtw-border-strong) bg-(--rtw-surface) px-5 text-xs font-semibold text-(--rtw-text-strong) transition-colors hover:bg-(--rtw-surface-subtle)"
              >
                Installation Guide
              </a>
            </div>
          </div>
        </section>

        {/* Shadcn-style Component Preview */}
        <section id="preview" className="scroll-mt-20 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold tracking-[-0.02em] text-(--rtw-text-strong)">
                Interactive Component
              </h2>
              <p className="text-sm text-(--rtw-text-subtle)">
                Switch between Computer, Tab, and Mobile viewports or inspect the live source code.
              </p>
            </div>
          </div>
          <ComponentPreview activeTheme={activeTheme} />
        </section>

        {/* Feature List */}
        <section id="features" className="scroll-mt-20 pt-16 sm:pt-20">
          <div className="mb-8 max-w-2xl space-y-2">
            <h2 className="text-2xl font-bold tracking-[-0.02em] text-(--rtw-text-strong)">
              Built for real multi-pane workflows
            </h2>
            <p className="text-sm leading-relaxed text-(--rtw-text-muted)">
              Everything needed for IDE-grade tiling on desktop and thumb-friendly navigation on mobile.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-(--rtw-border) bg-(--rtw-surface) p-5 shadow-(--rtw-shadow-panel)"
              >
                <div className="space-y-2">
                  <span className="inline-block rounded-md bg-(--rtw-accent-tint) px-2 py-0.5 font-mono text-[11px] font-semibold text-(--rtw-accent)">
                    {feature.badge}
                  </span>
                  <h3 className="text-sm font-semibold text-(--rtw-text-strong)">
                    {feature.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-(--rtw-text-muted)">
                    {feature.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Installation Guide */}
        <section id="install" className="scroll-mt-20 pt-16 sm:pt-20">
          <div className="mb-8 max-w-2xl space-y-2">
            <h2 className="text-2xl font-bold tracking-[-0.02em] text-(--rtw-text-strong)">
              Installation
            </h2>
            <p className="text-sm leading-relaxed text-(--rtw-text-muted)">
              Install the package, import the base CSS variables, and drop{" "}
              <code className="rounded bg-(--rtw-surface-subtle) px-1.5 py-0.5 font-mono text-xs text-(--rtw-text-strong)">
                &lt;TilingWorkspace /&gt;
              </code>{" "}
              into your React or Next.js App Router project.
            </p>
          </div>
          <InstallationGuide />
        </section>

        {/* Developer & Agency */}
        <section id="about" className="scroll-mt-20 pt-16 sm:pt-20">
          <div className="rounded-2xl border border-(--rtw-border) bg-(--rtw-surface) p-6 shadow-(--rtw-shadow-panel) sm:p-8">
            <div className="grid gap-6 md:grid-cols-2 md:items-center">
              <div className="space-y-2.5">
                <span className="inline-block rounded-md bg-(--rtw-accent-tint) px-2 py-0.5 font-mono text-[11px] font-semibold text-(--rtw-accent)">
                  Author &amp; Studio
                </span>
                <h2 className="text-xl font-bold tracking-[-0.02em] text-(--rtw-text-strong)">
                  Crafted by Sahil Poonia at NLarge
                </h2>
                <p className="text-xs leading-relaxed text-(--rtw-text-muted) sm:text-sm">
                  Designed and maintained as an open-source MIT workspace engine for modern React
                  interfaces, studio tools, and multi-panel web applications.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-(--rtw-border-muted) bg-(--rtw-surface-muted) p-4">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-(--rtw-text-faint)">
                    Developer
                  </div>
                  <div className="mt-1 text-sm font-semibold text-(--rtw-text-strong)">
                    Sahil Poonia
                  </div>
                  <a
                    href="mailto:sahilpooniacorp@gmail.com"
                    className="mt-1 inline-block truncate font-mono text-[11px] text-(--rtw-accent) hover:underline"
                  >
                    sahilpooniacorp@gmail.com
                  </a>
                </div>
                <div className="rounded-xl border border-(--rtw-border-muted) bg-(--rtw-surface-muted) p-4">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-(--rtw-text-faint)">
                    Agency
                  </div>
                  <div className="mt-1 text-sm font-semibold text-(--rtw-text-strong)">
                    NLarge
                  </div>
                  <div className="mt-1 text-[11px] text-(--rtw-text-subtle)">
                    Product Engineering &amp; UI Systems
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-(--rtw-border) bg-(--rtw-surface-header) py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-(--rtw-text-subtle) sm:flex-row sm:px-6">
          <span>
            react-tiling-workspace · MIT License · Copyright © 2026 NLarge
          </span>
          <span>Built by Sahil Poonia</span>
        </div>
      </footer>
    </div>
  );
}

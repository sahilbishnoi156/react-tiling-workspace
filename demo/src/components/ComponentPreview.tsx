import { useEffect, useRef, useState } from "react";
import type { ThemePreset } from "../themes";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from "./ui/code-block";
import { WorkspaceShowcase } from "./WorkspaceShowcase";

type ViewMode = "preview" | "code";
type ViewportSize = "desktop" | "tablet" | "mobile";

const VIEWPORT_OPTIONS: Array<{
  id: ViewportSize;
  label: string;
  widthLabel: string;
}> = [
  { id: "desktop", label: "Computer", widthLabel: "100%" },
  { id: "tablet", label: "Tab", widthLabel: "768px" },
  { id: "mobile", label: "Mobile", widthLabel: "390px" },
];

function DesktopIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </svg>
  );
}

function TabletIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="4" y="2" width="16" height="20" rx="2" />
      <line x1="12" y1="18" x2="12.01" y2="18" />
    </svg>
  );
}

function MobileIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="6" y="2" width="12" height="20" rx="2" />
      <line x1="12" y1="18" x2="12.01" y2="18" />
    </svg>
  );
}

function ExternalLinkIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}

export function ComponentPreview({ activeTheme }: { activeTheme: ThemePreset }) {
  const [viewMode, setViewMode] = useState<ViewMode>("preview");
  const [viewport, setViewport] = useState<ViewportSize>("desktop");
  const [sourceCode, setSourceCode] = useState<string | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  // Dynamically import the showcase component's source code
  useEffect(() => {
    let cancelled = false;
    import("./WorkspaceShowcase.tsx?raw").then((mod) => {
      if (!cancelled) {
        setSourceCode(mod.default);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Sync theme changes into the responsive preview iframe without reloading
  useEffect(() => {
    iframeRef.current?.contentWindow?.postMessage(
      { type: "rtw-theme", themeId: activeTheme.id },
      window.location.origin,
    );
  }, [activeTheme.id, viewport, viewMode]);

  const previewUrl = `?preview=1&theme=${encodeURIComponent(activeTheme.id)}`;

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-(--rtw-border) bg-(--rtw-surface) shadow-(--rtw-shadow-panel)">
      {/* Shadcn-style Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--rtw-border-muted) bg-(--rtw-surface-header) px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div
            role="tablist"
            aria-label="Component view mode"
            className="inline-flex items-center gap-0.5 rounded-lg border border-(--rtw-border) bg-(--rtw-surface-subtle) p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "preview"}
              onClick={() => setViewMode("preview")}
              className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold transition-all ${
                viewMode === "preview"
                  ? "bg-(--rtw-surface) text-(--rtw-text-strong) shadow-xs"
                  : "text-(--rtw-text-muted) hover:text-(--rtw-text-strong)"
              }`}
            >
              Preview
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "code"}
              onClick={() => setViewMode("code")}
              className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold transition-all ${
                viewMode === "code"
                  ? "bg-(--rtw-surface) text-(--rtw-text-strong) shadow-xs"
                  : "text-(--rtw-text-muted) hover:text-(--rtw-text-strong)"
              }`}
            >
              Code
            </button>
          </div>
          <span className="hidden text-xs text-(--rtw-text-subtle) sm:inline">
            WorkspaceShowcase.tsx
          </span>
        </div>

        <div className="flex items-center gap-2">
          {viewMode === "preview" ? (
            <>
              <div
                role="group"
                aria-label="Viewport size"
                className="inline-flex items-center gap-0.5 rounded-lg border border-(--rtw-border) bg-(--rtw-surface-subtle) p-0.5"
              >
                {VIEWPORT_OPTIONS.map((option) => {
                  const isActive = viewport === option.id;
                  const Icon =
                    option.id === "desktop"
                      ? DesktopIcon
                      : option.id === "tablet"
                        ? TabletIcon
                        : MobileIcon;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setViewport(option.id)}
                      aria-pressed={isActive}
                      aria-label={`${option.label} view (${option.widthLabel})`}
                      title={`${option.label} (${option.widthLabel})`}
                      className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs font-medium transition-all ${
                        isActive
                          ? "bg-(--rtw-surface) text-(--rtw-text-strong) shadow-xs"
                          : "text-(--rtw-text-muted) hover:text-(--rtw-text-strong)"
                      }`}
                    >
                      <Icon className="size-3.5" />
                      <span className="hidden md:inline">{option.label}</span>
                    </button>
                  );
                })}
              </div>
              <a
                href={previewUrl}
                target="_blank"
                rel="noreferrer"
                title="Open component in full screen"
                className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-(--rtw-border) bg-(--rtw-surface) px-2.5 text-xs font-medium text-(--rtw-text-muted) transition-colors hover:border-(--rtw-border-strong) hover:text-(--rtw-text-strong)"
              >
                <ExternalLinkIcon className="size-3.5" />
                <span className="hidden sm:inline">Full screen</span>
              </a>
            </>
          ) : (
            <CodeBlockCopyButton value={sourceCode ?? ""} />
          )}
        </div>
      </div>

      {/* Outer Preview / Code Stage */}
      {viewMode === "preview" ? (
        <div
          className="relative flex min-h-0 flex-1 items-center justify-center overflow-auto p-3 sm:p-5"
          style={{
            backgroundImage:
              "radial-gradient(color-mix(in srgb, var(--rtw-border-strong) 45%, transparent) 1px, transparent 1px)",
            backgroundSize: "18px 18px",
            backgroundColor: "var(--rtw-surface-muted)",
          }}
        >
          {viewport === "desktop" ? (
            <div className="h-full w-full overflow-hidden rounded-2xl border border-(--rtw-border) bg-(--rtw-bg) shadow-lg">
              <WorkspaceShowcase className="h-full" />
            </div>
          ) : (
            <div
              className={`relative flex flex-col overflow-hidden rounded-[22px] border-2 border-(--rtw-border-strong) bg-(--rtw-bg) shadow-xl transition-all duration-300 ${
                viewport === "tablet"
                  ? "h-[740px] max-h-full w-[768px] max-w-full"
                  : "h-[740px] max-h-full w-[390px] max-w-full"
              }`}
            >
              <div className="flex shrink-0 items-center justify-between border-b border-(--rtw-border-muted) bg-(--rtw-surface-header) px-3.5 py-1.5 text-[11px] font-medium text-(--rtw-text-subtle)">
                <span>{viewport === "tablet" ? "Tablet · 768px" : "Mobile · 390px"}</span>
                <span className="font-mono text-[10px]">&lt;1024px responsive</span>
              </div>
              <iframe
                ref={iframeRef}
                title={`Workspace ${viewport} preview`}
                src={previewUrl}
                onLoad={() => {
                  iframeRef.current?.contentWindow?.postMessage(
                    { type: "rtw-theme", themeId: activeTheme.id },
                    window.location.origin,
                  );
                }}
                className="block min-h-0 w-full flex-1 border-0 bg-(--rtw-bg)"
              />
            </div>
          )}
        </div>
      ) : (
        <CodeBlock className="flex min-h-0 flex-1 flex-col rounded-none border-0">
          <CodeBlockHeader>
            <CodeBlockTitle>src/components/WorkspaceShowcase.tsx</CodeBlockTitle>
            <CodeBlockActions>
              <CodeBlockCopyButton value={sourceCode ?? ""} />
            </CodeBlockActions>
          </CodeBlockHeader>
          {sourceCode === null ? (
            <div className="flex flex-1 items-center justify-center bg-(--rtw-surface-muted) text-sm text-(--rtw-text-subtle)">
              Loading component source…
            </div>
          ) : (
            <CodeBlockContent showLineNumbers className="min-h-0 flex-1">
              {sourceCode}
            </CodeBlockContent>
          )}
        </CodeBlock>
      )}
    </div>
  );
}

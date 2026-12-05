import { useState } from "react";

type PackageManager = "npm" | "pnpm" | "yarn" | "bun";

const INSTALL_COMMANDS: Record<PackageManager, string> = {
  npm: "npm install react-tiling-workspace",
  pnpm: "pnpm add react-tiling-workspace",
  yarn: "yarn add react-tiling-workspace",
  bun: "bun add react-tiling-workspace",
};

const THEME_IMPORT_CODE = `@import "react-tiling-workspace/theme.css";`;

const ENTRY_POINTS = [
  {
    subpath: "react-tiling-workspace",
    description: "Full interactive TilingWorkspace, layout helpers, and TypeScript types.",
  },
  {
    subpath: "react-tiling-workspace/mobile",
    description: "Standalone liquid-morphing MobileBottomBar navigation component.",
  },
  {
    subpath: "react-tiling-workspace/layout-picker",
    description: "Standalone LayoutPickerDialog with built-in 1–7 panel presets.",
  },
  {
    subpath: "react-tiling-workspace/topbar",
    description: "Standalone WorkspaceTopBar with minimized docks and action slots.",
  },
  {
    subpath: "react-tiling-workspace/server",
    description: "Server-safe layout validation, tree helpers, and shortcut metadata.",
  },
];

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label="Copy snippet"
      className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-(--rtw-border) bg-(--rtw-surface) px-2.5 text-[11px] font-medium text-(--rtw-text-muted) transition-colors hover:border-(--rtw-border-strong) hover:text-(--rtw-text-strong)"
    >
      {copied ? (
        <>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-3 text-(--rtw-accent)" aria-hidden="true">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span>Copied</span>
        </>
      ) : (
        <>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="size-3" aria-hidden="true">
            <rect x="9" y="9" width="13" height="13" rx="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
          <span>Copy</span>
        </>
      )}
    </button>
  );
}

export function InstallationGuide() {
  const [pm, setPm] = useState<PackageManager>("npm");

  return (
    <div className="space-y-6">
      {/* Step 1: Install */}
      <div className="overflow-hidden rounded-2xl border border-(--rtw-border) bg-(--rtw-surface) shadow-(--rtw-shadow-panel)">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--rtw-border-muted) bg-(--rtw-surface-header) px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <span className="grid size-5 place-items-center rounded-full bg-(--rtw-accent-tint) text-[11px] font-bold text-(--rtw-accent)">
              1
            </span>
            <span className="text-xs font-semibold text-(--rtw-text-strong)">
              Install package
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div
              role="tablist"
              aria-label="Package manager"
              className="inline-flex items-center gap-0.5 rounded-lg border border-(--rtw-border) bg-(--rtw-surface-subtle) p-0.5"
            >
              {(["npm", "pnpm", "yarn", "bun"] as PackageManager[]).map((manager) => (
                <button
                  key={manager}
                  type="button"
                  role="tab"
                  aria-selected={pm === manager}
                  onClick={() => setPm(manager)}
                  className={`cursor-pointer rounded-md px-2.5 py-1 font-mono text-[11px] font-medium transition-all ${
                    pm === manager
                      ? "bg-(--rtw-surface) text-(--rtw-text-strong) shadow-xs"
                      : "text-(--rtw-text-muted) hover:text-(--rtw-text-strong)"
                  }`}
                >
                  {manager}
                </button>
              ))}
            </div>
            <CopyButton text={INSTALL_COMMANDS[pm]} />
          </div>
        </div>
        <div className="bg-(--rtw-surface-muted) px-4 py-3.5 font-mono text-[13px] text-(--rtw-text-strong)">
          <span className="mr-2 select-none text-(--rtw-text-faint)">$</span>
          <span>{INSTALL_COMMANDS[pm]}</span>
        </div>
      </div>

      {/* Step 2: Import theme CSS */}
      <div className="overflow-hidden rounded-2xl border border-(--rtw-border) bg-(--rtw-surface) shadow-(--rtw-shadow-panel)">
        <div className="flex items-center justify-between gap-3 border-b border-(--rtw-border-muted) bg-(--rtw-surface-header) px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <span className="grid size-5 place-items-center rounded-full bg-(--rtw-accent-tint) text-[11px] font-bold text-(--rtw-accent)">
              2
            </span>
            <span className="text-xs font-semibold text-(--rtw-text-strong)">
              Import default theme tokens in your app CSS
            </span>
          </div>
          <CopyButton text={THEME_IMPORT_CODE} />
        </div>
        <div className="bg-(--rtw-surface-muted) px-4 py-3.5 font-mono text-[13px] text-(--rtw-text-strong)">
          {THEME_IMPORT_CODE}
        </div>
      </div>

      {/* Step 3: Entry points */}
      <div className="overflow-hidden rounded-2xl border border-(--rtw-border) bg-(--rtw-surface) shadow-(--rtw-shadow-panel)">
        <div className="flex items-center gap-2.5 border-b border-(--rtw-border-muted) bg-(--rtw-surface-header) px-4 py-2.5">
          <span className="grid size-5 place-items-center rounded-full bg-(--rtw-accent-tint) text-[11px] font-bold text-(--rtw-accent)">
            3
          </span>
          <span className="text-xs font-semibold text-(--rtw-text-strong)">
            Modular entry points
          </span>
        </div>
        <div className="divide-y divide-(--rtw-border-muted)">
          {ENTRY_POINTS.map((entry) => (
            <div
              key={entry.subpath}
              className="flex flex-col justify-between gap-1.5 px-4 py-3 sm:flex-row sm:items-center sm:gap-4"
            >
              <code className="shrink-0 rounded-md bg-(--rtw-surface-subtle) px-2 py-0.5 font-mono text-xs font-medium text-(--rtw-accent)">
                {entry.subpath}
              </code>
              <span className="text-xs text-(--rtw-text-muted)">{entry.description}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState, type ReactNode } from "react";
import type { LayoutPreset, RenderTooltip, WorkspaceLayoutTemplate } from "../types";
import { layoutTemplateSignature } from "../layout";
import { BookmarkIcon, CheckIcon, CloseIcon, LayoutIcon } from "./icons";
import { TooltipSlot } from "./TooltipSlot";

function columnsTemplate(columns: number[]): WorkspaceLayoutTemplate {
  let index = 0;
  const columnNodes = columns.map((rowCount) => {
    const panels = Array.from({ length: rowCount }, () => ({ type: "panel" as const, index: index++ }));
    return panels.length === 1
      ? panels[0]
      : { type: "split" as const, direction: "vertical" as const, children: panels };
  });
  return columnNodes.length === 1
    ? columnNodes[0]
    : { type: "split", direction: "horizontal", children: columnNodes };
}

function rowsTemplate(rows: number[]): WorkspaceLayoutTemplate {
  let index = 0;
  const rowNodes = rows.map((colCount) => {
    const panels = Array.from({ length: colCount }, () => ({ type: "panel" as const, index: index++ }));
    return panels.length === 1
      ? panels[0]
      : { type: "split" as const, direction: "horizontal" as const, children: panels };
  });
  return rowNodes.length === 1
    ? rowNodes[0]
    : { type: "split", direction: "vertical", children: rowNodes };
}

export const DEFAULT_LAYOUT_PRESETS: Record<number, LayoutPreset[]> = {
  1: [{ id: "1-single", label: "Single Focus", layout: columnsTemplate([1]) }],
  2: [
    { id: "2-cols", label: "Split Columns", layout: columnsTemplate([1, 1]) },
    { id: "2-rows", label: "Stacked Rows", layout: columnsTemplate([2]) },
  ],
  3: [
    { id: "3-cols", label: "Three Columns", layout: columnsTemplate([1, 1, 1]) },
    { id: "3-1-2", label: "Focus + Two Stacked", layout: columnsTemplate([1, 2]) },
    { id: "3-2-1", label: "Two Stacked + Focus", layout: columnsTemplate([2, 1]) },
    { id: "3-top-2", label: "Hero + Two Below", layout: rowsTemplate([1, 2]) },
    { id: "3-2-bottom", label: "Two Above + Wide", layout: rowsTemplate([2, 1]) },
    { id: "3-rows", label: "Three Stacked", layout: columnsTemplate([3]) },
  ],
  4: [
    { id: "4-studio", label: "Studio Trio", layout: columnsTemplate([1, 2, 1]) },
    { id: "4-grid", label: "2 × 2 Grid", layout: columnsTemplate([2, 2]) },
    { id: "4-1-1-2", label: "Two Cols + Stacked", layout: columnsTemplate([1, 1, 2]) },
    { id: "4-top-3", label: "Top Banner + Three", layout: rowsTemplate([1, 3]) },
    { id: "4-1-3", label: "Focus + Three Rail", layout: columnsTemplate([1, 3]) },
    { id: "4-cols", label: "Four Columns", layout: columnsTemplate([1, 1, 1, 1]) },
  ],
  5: [
    { id: "5-1-2-2", label: "Focus + 2 × 2", layout: columnsTemplate([1, 2, 2]) },
    { id: "5-2-1-2", label: "Command Center", layout: columnsTemplate([2, 1, 2]) },
    { id: "5-2-2-1", label: "2 × 2 + Focus", layout: columnsTemplate([2, 2, 1]) },
    { id: "5-top-2-2", label: "Header + 2 × 2", layout: rowsTemplate([1, 2, 2]) },
    { id: "5-2-3", label: "Two Left + Three Right", layout: columnsTemplate([2, 3]) },
    { id: "5-cols", label: "Five Columns", layout: columnsTemplate([1, 1, 1, 1, 1]) },
  ],
  6: [
    { id: "6-3x2", label: "3 × 2 Grid", layout: columnsTemplate([2, 2, 2]) },
    { id: "6-2x3", label: "2 × 3 Grid", layout: columnsTemplate([3, 3]) },
    { id: "6-1-2-3", label: "Cascade 1-2-3", layout: columnsTemplate([1, 2, 3]) },
    { id: "6-1-1-2-2", label: "Two Cols + 2 × 2", layout: columnsTemplate([1, 1, 2, 2]) },
    { id: "6-cols", label: "Six Columns", layout: columnsTemplate([1, 1, 1, 1, 1, 1]) },
  ],
  7: [
    { id: "7-2-2-3", label: "2 + 2 + 3 Studio", layout: columnsTemplate([2, 2, 3]) },
    { id: "7-3-2-2", label: "3 + 2 + 2 Studio", layout: columnsTemplate([3, 2, 2]) },
    { id: "7-2-3-2", label: "2 + 3 + 2 Center", layout: columnsTemplate([2, 3, 2]) },
    { id: "7-1-2-2-2", label: "Focus + Three Pairs", layout: columnsTemplate([1, 2, 2, 2]) },
    { id: "7-3-4", label: "3 Left + 4 Right", layout: columnsTemplate([3, 4]) },
  ],
};

function generateFallbackPresets(count: number): LayoutPreset[] {
  if (count <= 1) return DEFAULT_LAYOUT_PRESETS[1];
  const cols = Array.from({ length: count }, () => 1);
  const half = Math.ceil(count / 2);
  const twoCols = [half, count - half].filter((n) => n > 0);
  return [
    { id: `${count}-cols`, label: `${count} Columns`, layout: columnsTemplate(cols) },
    { id: `${count}-2cols`, label: `${twoCols.join(" + ")} Split`, layout: columnsTemplate(twoCols) },
    { id: `${count}-rows`, label: `${count} Stacked`, layout: columnsTemplate([count]) },
  ];
}

export type LayoutPickerDialogProps = {
  currentOpenCount: number;
  currentSignature: string;
  maxPanels?: number;
  presets?: Record<number, LayoutPreset[]>;
  onApplyLayout: (layout: WorkspaceLayoutTemplate) => void;
  onSaveAsDefault?: () => Promise<void> | void;
  renderFooterExtra?: (ctx: { close: () => void }) => ReactNode;
  renderTooltip?: RenderTooltip;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  iconOnly?: boolean;
  trigger?: ReactNode;
};

export function LayoutPickerDialog({
  currentOpenCount,
  currentSignature,
  maxPanels = 7,
  presets: customPresets = DEFAULT_LAYOUT_PRESETS,
  onApplyLayout,
  onSaveAsDefault,
  renderFooterExtra,
  renderTooltip,
  open: controlledOpen,
  onOpenChange,
  iconOnly = false,
  trigger,
}: LayoutPickerDialogProps) {
  const maxSections = Math.max(1, maxPanels);
  const sectionCounts = Array.from({ length: maxSections }, (_, i) => i + 1);

  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = (next: boolean) => {
    if (controlledOpen === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };

  const [savingDefault, setSavingDefault] = useState(false);
  const [selectedCount, setSelectedCount] = useState<number>(() =>
    Math.min(maxSections, Math.max(1, currentOpenCount || Math.min(4, maxSections))),
  );

  useEffect(() => {
    if (!open) return;
    setSelectedCount(Math.min(maxSections, Math.max(1, currentOpenCount || Math.min(4, maxSections))));
  }, [open, currentOpenCount, maxSections]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  const presets = customPresets[selectedCount] ?? generateFallbackPresets(selectedCount);

  const renderPreview = (node: WorkspaceLayoutTemplate, current: boolean, key = "root"): ReactNode => {
    if (node.type === "panel") {
      return (
        <div
          key={key}
          className={`flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-[5px] border transition-colors ${
            current
              ? "border-[var(--rtw-accent,#6366f1)]/55 bg-[var(--rtw-surface,#ffffff)]"
              : "border-[var(--rtw-border-strong,#c9d3e2)]/80 bg-[var(--rtw-surface,#ffffff)] group-hover:border-[var(--rtw-accent,#6366f1)]/45"
          }`}
        >
          {/* Mini Panel Chrome Header */}
          <div
            className={`h-[6px] w-full shrink-0 border-b ${
              current
                ? "border-[var(--rtw-accent,#6366f1)]/20 bg-[var(--rtw-accent-tint,rgba(99,102,241,0.14))]"
                : "border-[var(--rtw-border-muted,#eaedf4)] bg-[var(--rtw-surface-header,#f8fafc)]"
            }`}
          />
          {/* Subtle Architectural Content Lines */}
          <div className="flex flex-1 flex-col justify-center gap-1 p-1.5 opacity-45">
            <div className="h-[2.5px] w-2/3 rounded-full bg-[var(--rtw-border-strong,#c9d3e2)]" />
            <div className="h-[2.5px] w-1/2 rounded-full bg-[var(--rtw-border,#dfe5ef)]" />
          </div>
        </div>
      );
    }
    return (
      <div
        key={key}
        className={`flex min-h-0 min-w-0 flex-1 gap-1 ${node.direction === "horizontal" ? "flex-row" : "flex-col"}`}
      >
        {node.children.map((child, index) => renderPreview(child, current, `${key}-${index}`))}
      </div>
    );
  };

  return (
    <>
      {trigger === undefined ? (
        <TooltipSlot renderTooltip={renderTooltip} label="Choose workspace layout" side="bottom">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Choose workspace layout"
            title={renderTooltip ? undefined : "Choose workspace layout"}
            className={
              iconOnly
                ? "inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-[var(--rtw-text-muted,#475569)] transition-colors hover:bg-[var(--rtw-surface-subtle,#edf1f7)] hover:text-[var(--rtw-text-strong,#0f172a)]"
                : "inline-flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--rtw-border,#dfe5ef)] bg-[var(--rtw-surface-header,#f8fafc)] px-2.5 text-xs font-medium text-[var(--rtw-text,#1e293b)] transition-colors hover:border-[var(--rtw-border-strong,#c9d3e2)] hover:bg-[var(--rtw-surface-subtle,#edf1f7)]"
            }
          >
            <LayoutIcon className="size-3.5 text-[var(--rtw-accent,#6366f1)]" />
            {!iconOnly && <span>Layouts</span>}
          </button>
        </TooltipSlot>
      ) : (
        trigger
      )}

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="rtw-layout-picker-title"
          className="rtw-animate-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            className="rtw-animate-modal w-full max-w-3xl overflow-hidden rounded-[var(--rtw-radius-dialog,1rem)] border border-[var(--rtw-border,#dfe5ef)] bg-[var(--rtw-surface,#ffffff)] shadow-[var(--rtw-shadow-dialog)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--rtw-border-muted,#eaedf4)] bg-[var(--rtw-surface-header,#f8fafc)] px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="grid size-9 place-items-center rounded-xl bg-[var(--rtw-accent-tint,rgba(99,102,241,0.12))] text-[var(--rtw-accent,#6366f1)]">
                  <LayoutIcon className="size-4.5" />
                </span>
                <div>
                  <h2
                    id="rtw-layout-picker-title"
                    className="text-sm font-semibold tracking-[-0.01em] text-[var(--rtw-text-strong,#0f172a)]"
                  >
                    Workspace Layouts
                  </h2>
                  <p className="text-xs text-[var(--rtw-text-subtle,#64748b)]">
                    Pick a panel count and click any blueprint to rearrange instantly.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close layout dialog"
                className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-[var(--rtw-text-subtle,#64748b)] transition-colors hover:bg-[var(--rtw-surface-hover,#e5ebf3)] hover:text-[var(--rtw-text-strong,#0f172a)]"
              >
                <CloseIcon className="size-4" />
              </button>
            </div>

            <div className="space-y-5 p-5">
              {/* Segmented Panel Count Selector */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-medium text-[var(--rtw-text-muted,#475569)]">
                  Visible panels
                </span>
                <div
                  role="group"
                  aria-label="Number of panels"
                  className="inline-flex items-center gap-0.5 rounded-xl border border-[var(--rtw-border,#dfe5ef)] bg-[var(--rtw-surface-subtle,#edf1f7)] p-1"
                >
                  {sectionCounts.map((count) => {
                    const isSelected = selectedCount === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setSelectedCount(count)}
                        aria-pressed={isSelected}
                        className={`flex h-7 min-w-9 cursor-pointer items-center justify-center rounded-lg px-2.5 text-xs font-semibold tabular-nums transition-all duration-150 ${
                          isSelected
                            ? "bg-[var(--rtw-accent,#6366f1)] text-[var(--rtw-accent-foreground,#ffffff)] shadow-sm"
                            : "text-[var(--rtw-text-muted,#475569)] hover:bg-[var(--rtw-surface-hover,#e5ebf3)]/60 hover:text-[var(--rtw-text-strong,#0f172a)]"
                        }`}
                      >
                        {count}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Miniature Workspace Blueprint Grid */}
              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
                {presets.map((preset) => {
                  const isCurrent = layoutTemplateSignature(preset.layout) === currentSignature;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-label={`Apply ${preset.label}`}
                      aria-pressed={isCurrent}
                      onClick={() => {
                        onApplyLayout(preset.layout);
                        setOpen(false);
                      }}
                      className={`group flex cursor-pointer flex-col overflow-hidden rounded-xl border text-left transition-all duration-150 ${
                        isCurrent
                          ? "border-[var(--rtw-accent,#6366f1)] bg-[var(--rtw-accent-tint,rgba(99,102,241,0.08))] ring-1 ring-[var(--rtw-accent-ring)]"
                          : "border-[var(--rtw-border,#dfe5ef)] bg-[var(--rtw-surface-muted,#f4f7fb)] hover:-translate-y-0.5 hover:border-[var(--rtw-accent,#6366f1)]/60 hover:bg-[var(--rtw-surface,#ffffff)] hover:shadow-md"
                      }`}
                    >
                      <div className="flex h-24 w-full bg-[var(--rtw-bg,#f1f4f9)] p-2 sm:h-26">
                        {renderPreview(preset.layout, isCurrent)}
                      </div>
                      <div className="flex items-center justify-between gap-2 border-t border-[var(--rtw-border-muted,#eaedf4)] px-3 py-2">
                        <span
                          className={`truncate text-xs font-medium ${
                            isCurrent
                              ? "font-semibold text-[var(--rtw-accent,#6366f1)]"
                              : "text-[var(--rtw-text,#1e293b)] group-hover:text-[var(--rtw-text-strong,#0f172a)]"
                          }`}
                        >
                          {preset.label}
                        </span>
                        {isCurrent && (
                          <CheckIcon className="size-3.5 shrink-0 text-[var(--rtw-accent,#6366f1)]" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Footer */}
            {(onSaveAsDefault || renderFooterExtra) && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--rtw-border-muted,#eaedf4)] bg-[var(--rtw-surface-header,#f8fafc)] px-5 py-3">
                {onSaveAsDefault ? (
                  <button
                    type="button"
                    disabled={savingDefault}
                    onClick={async () => {
                      setSavingDefault(true);
                      try {
                        await onSaveAsDefault();
                      } finally {
                        setSavingDefault(false);
                      }
                    }}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--rtw-border-strong,#c9d3e2)] bg-[var(--rtw-surface,#ffffff)] px-3 text-xs font-medium text-[var(--rtw-text,#1e293b)] transition-colors hover:border-[var(--rtw-accent,#6366f1)]/60 hover:text-[var(--rtw-accent,#6366f1)] disabled:opacity-50"
                  >
                    <BookmarkIcon className="size-3.5 text-[var(--rtw-accent,#6366f1)]" />
                    <span>{savingDefault ? "Saving…" : "Save current as default"}</span>
                  </button>
                ) : (
                  <span />
                )}
                {renderFooterExtra?.({ close: () => setOpen(false) })}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

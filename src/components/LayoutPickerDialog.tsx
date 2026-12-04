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

export const DEFAULT_LAYOUT_PRESETS: Record<number, LayoutPreset[]> = {
  1: [{ id: "1-single", label: "Single focus", layout: columnsTemplate([1]) }],
  2: [
    { id: "2-cols", label: "2 Columns", layout: columnsTemplate([1, 1]) },
    { id: "2-rows", label: "2 Stacked", layout: columnsTemplate([2]) },
  ],
  3: [
    { id: "3-cols", label: "3 Columns", layout: columnsTemplate([1, 1, 1]) },
    { id: "3-1-2", label: "Focus + 2 Stacked", layout: columnsTemplate([1, 2]) },
    { id: "3-2-1", label: "2 Stacked + Focus", layout: columnsTemplate([2, 1]) },
    { id: "3-rows", label: "3 Stacked", layout: columnsTemplate([3]) },
  ],
  4: [
    { id: "4-cols", label: "4 Columns", layout: columnsTemplate([1, 1, 1, 1]) },
    { id: "4-grid", label: "2 × 2 Grid", layout: columnsTemplate([2, 2]) },
    { id: "4-1-1-2", label: "2 Cols + 2 Stacked", layout: columnsTemplate([1, 1, 2]) },
    { id: "4-2-1-1", label: "2 Stacked + 2 Cols", layout: columnsTemplate([2, 1, 1]) },
    { id: "4-1-3", label: "Focus + 3 Stacked", layout: columnsTemplate([1, 3]) },
    { id: "4-3-1", label: "3 Stacked + Focus", layout: columnsTemplate([3, 1]) },
  ],
  5: [
    { id: "5-cols", label: "5 Columns", layout: columnsTemplate([1, 1, 1, 1, 1]) },
    { id: "5-1-2-2", label: "Focus + 2 × 2", layout: columnsTemplate([1, 2, 2]) },
    { id: "5-2-2-1", label: "2 × 2 + Focus", layout: columnsTemplate([2, 2, 1]) },
    { id: "5-2-1-2", label: "2 + 1 + 2", layout: columnsTemplate([2, 1, 2]) },
    { id: "5-2-3", label: "2 Left + 3 Right", layout: columnsTemplate([2, 3]) },
    { id: "5-3-2", label: "3 Left + 2 Right", layout: columnsTemplate([3, 2]) },
  ],
  6: [
    { id: "6-3x2", label: "3 × 2 Grid", layout: columnsTemplate([2, 2, 2]) },
    { id: "6-2x3", label: "2 × 3 Grid", layout: columnsTemplate([3, 3]) },
    { id: "6-1-2-3", label: "1 + 2 + 3 Cascade", layout: columnsTemplate([1, 2, 3]) },
    { id: "6-1-1-2-2", label: "2 Cols + 2 × 2", layout: columnsTemplate([1, 1, 2, 2]) },
    { id: "6-cols", label: "6 Columns", layout: columnsTemplate([1, 1, 1, 1, 1, 1]) },
  ],
  7: [
    { id: "7-2-2-3", label: "2 + 2 + 3", layout: columnsTemplate([2, 2, 3]) },
    { id: "7-3-2-2", label: "3 + 2 + 2", layout: columnsTemplate([3, 2, 2]) },
    { id: "7-2-3-2", label: "2 + 3 + 2", layout: columnsTemplate([2, 3, 2]) },
    { id: "7-1-2-2-2", label: "Focus + Three 2s", layout: columnsTemplate([1, 2, 2, 2]) },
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
    { id: `${count}-2cols`, label: `${twoCols.join(" + ")}`, layout: columnsTemplate(twoCols) },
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
    const activeBorder = current
      ? "border-[var(--rtw-accent,#602329)]/40"
      : "border-[var(--rtw-border-strong,#dfd6ce)]";
    if (node.type === "panel") {
      return <div key={key} className={`min-h-0 min-w-0 flex-1 rounded-sm border bg-[var(--rtw-surface,#fffdfb)] ${activeBorder}`} />;
    }
    return (
      <div
        key={key}
        className={`flex min-h-0 min-w-0 flex-1 gap-1.5 ${node.direction === "horizontal" ? "flex-row" : "flex-col"}`}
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
                ? "inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-[var(--rtw-text-muted,#665b56)] transition-colors hover:bg-[var(--rtw-surface-subtle,#f4efe9)] hover:text-[var(--rtw-text,#352c29)]"
                : "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs font-medium text-[var(--rtw-text-muted,#665b56)] transition-colors hover:bg-[var(--rtw-surface-subtle,#f4efe9)] hover:text-[var(--rtw-text,#352c29)]"
            }
          >
            <LayoutIcon className="size-3.5" />
            {!iconOnly && <span>Layout</span>}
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[2px]"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-3xl overflow-hidden rounded-[var(--rtw-radius-dialog,0.75rem)] border border-[var(--rtw-border,#e7dfd8)] bg-[var(--rtw-surface,#fffdfb)] shadow-[var(--rtw-shadow-dialog,0_24px_60px_rgba(35,28,25,0.2))]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--rtw-border-muted,#efe9e3)] bg-[var(--rtw-surface-muted,#faf7f4)] px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 place-items-center rounded-md bg-[var(--rtw-accent-tint,rgba(96,35,41,0.12))] text-[var(--rtw-accent,#602329)]">
                  <LayoutIcon className="size-4" />
                </span>
                <div>
                  <h2
                    id="rtw-layout-picker-title"
                    className="text-sm font-semibold text-[var(--rtw-text-strong,#2d2522)]"
                  >
                    Workspace layout
                  </h2>
                  <p className="text-[11px] text-[var(--rtw-text-subtle,#71655f)]">
                    Select panel count, then click an arrangement to apply immediately.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close layout dialog"
                className="flex size-8 cursor-pointer items-center justify-center rounded-md text-[var(--rtw-text-subtle,#71655f)] transition-colors hover:bg-[var(--rtw-surface-hover,#ebe4dd)] hover:text-[var(--rtw-text-strong,#2d2522)]"
              >
                <CloseIcon className="size-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              {/* Segmented Panel Count Selector */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--rtw-text-muted,#665b56)]">
                  Panels to show
                </span>
                <div
                  role="group"
                  aria-label="Number of panels"
                  className="inline-flex rounded-md border border-[var(--rtw-border,#e7dfd8)] bg-[var(--rtw-surface-subtle,#f4efe9)] p-1"
                >
                  {sectionCounts.map((count) => {
                    const isSelected = selectedCount === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setSelectedCount(count)}
                        aria-pressed={isSelected}
                        className={`flex h-7 min-w-8 cursor-pointer items-center justify-center rounded-sm px-2 text-xs font-semibold transition-all ${
                          isSelected
                            ? "bg-[var(--rtw-accent,#602329)] text-[var(--rtw-accent-foreground,#ffffff)] shadow-xs"
                            : "text-[var(--rtw-text-muted,#665b56)] hover:text-[var(--rtw-text-strong,#2d2522)]"
                        }`}
                      >
                        {count}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Preset Grid */}
              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
                {presets.map((preset) => {
                  const isCurrent = layoutTemplateSignature(preset.layout) === currentSignature;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-label={`Apply ${preset.label}`}
                      onClick={() => {
                        onApplyLayout(preset.layout);
                        setOpen(false);
                      }}
                      className={`group relative flex h-28 cursor-pointer overflow-hidden rounded-md border bg-[var(--rtw-bg,#f3eee9)] p-2 transition-all sm:h-32 ${
                        isCurrent
                          ? "border-[var(--rtw-accent,#602329)] ring-2 ring-[var(--rtw-accent-ring,rgba(96,35,41,0.3))]"
                          : "border-[var(--rtw-border,#e7dfd8)] hover:border-[var(--rtw-accent,#602329)]/60"
                      }`}
                    >
                      <div className="flex h-full w-full">{renderPreview(preset.layout, isCurrent)}</div>

                      {isCurrent && (
                        <span className="pointer-events-none absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-[var(--rtw-accent,#602329)] px-2 py-0.5 text-[10px] font-semibold text-[var(--rtw-accent-foreground,#ffffff)] shadow-xs group-hover:opacity-0">
                          <CheckIcon className="size-3" />
                          Active
                        </span>
                      )}

                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/10 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                        <span className="rounded-full bg-[var(--rtw-surface,#fffdfb)] px-4 py-1.5 text-xs font-semibold text-[var(--rtw-text-strong,#2d2522)] shadow-md">
                          Apply
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Footer */}
            {(onSaveAsDefault || renderFooterExtra) && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--rtw-border-muted,#efe9e3)] bg-[var(--rtw-surface-muted,#faf7f4)] px-5 py-3">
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
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--rtw-border-strong,#dfd6ce)] bg-[var(--rtw-surface,#fffdfb)] px-3 py-1.5 text-xs font-medium text-[var(--rtw-text,#352c29)] transition-colors hover:border-[var(--rtw-accent,#602329)]/50 hover:text-[var(--rtw-accent,#602329)] disabled:opacity-50"
                  >
                    <BookmarkIcon className="size-3.5 text-[var(--rtw-accent,#602329)]" />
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

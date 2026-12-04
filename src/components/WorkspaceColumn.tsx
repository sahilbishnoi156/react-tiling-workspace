import type { CSSProperties, DragEvent, PointerEvent } from "react";
import type { DropPosition, FoldState, RenderTooltip, WorkspacePanelDef } from "../types";
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  MaximizeIcon,
  MinimizeIcon,
  MinusIcon,
} from "./icons";
import { TooltipSlot } from "./TooltipSlot";

export type WorkspaceColumnProps<Id extends string = string> = {
  panels: WorkspacePanelDef<Id>[];
  isLastColumn: boolean;
  nextColumnFirstId?: Id;
  nextColumnTitle?: string;
  maximizedId: Id | null;
  isColFolded: boolean;
  folds: Partial<Record<Id, FoldState>>;
  savedWidth?: number;
  heights: Partial<Record<Id, number>>;
  railWidthPx: number;
  draggedId: Id | null;
  dragOverTarget: { panelId: Id; position: DropPosition } | null;
  focusedPanelId: Id;
  renderTooltip?: RenderTooltip;
  onFocusPanel: (id: Id) => void;
  onDragStart: (id: Id) => void;
  onDragEnd: () => void;
  onPanelDragOver: (e: DragEvent, panelId: Id) => void;
  onPanelDragLeave: (panelId: Id) => void;
  onPanelDrop: (e: DragEvent, panelId: Id) => void;
  onHeaderDoubleClick: (id: Id) => void;
  onToggleFold: (id: Id) => void;
  onMinimize: (id: Id) => void;
  onColResizeStart: (e: PointerEvent, leftColId: Id, rightColId: Id) => void;
  onRowResizeStart: (e: PointerEvent, topId: Id, bottomId: Id) => void;
};

export function WorkspaceColumn<Id extends string = string>({
  panels,
  isLastColumn,
  nextColumnFirstId,
  nextColumnTitle,
  maximizedId,
  isColFolded,
  folds,
  savedWidth,
  heights,
  railWidthPx,
  draggedId,
  dragOverTarget,
  focusedPanelId,
  renderTooltip,
  onFocusPanel,
  onDragStart,
  onDragEnd,
  onPanelDragOver,
  onPanelDragLeave,
  onPanelDrop,
  onHeaderDoubleClick,
  onToggleFold,
  onMinimize,
  onColResizeStart,
  onRowResizeStart,
}: WorkspaceColumnProps<Id>) {
  const colId = panels[0].id;
  const isStacked = panels.length > 1;
  const containsMaximized = Boolean(maximizedId && panels.some((p) => p.id === maximizedId));
  const isHiddenByMaximize = Boolean(maximizedId && !containsMaximized);
  const isColumnRail = isColFolded && !containsMaximized;

  const colStyle: CSSProperties = containsMaximized
    ? { flex: "1 1 100%" }
    : isColumnRail
      ? { width: `${railWidthPx}px`, flex: "0 0 auto" }
      : savedWidth
        ? { width: `${savedWidth}px`, flex: "0 0 auto" }
        : { flex: "1 1 0%" };

  return (
    <div className={isHiddenByMaximize ? "hidden" : "contents"}>
      <div
        data-col-id={colId}
        style={colStyle}
        className="flex min-h-0 min-w-[42px] flex-col self-stretch"
      >
        {panels.map((panel, rowIndex) => {
          const isMaximized = maximizedId === panel.id;
          const isHiddenRowByMaximize = Boolean(maximizedId && !isMaximized);
          const isRowFolded = isStacked && !isMaximized && (folds[panel.id] ?? "open") === "folded";
          const isSingleFolded = !isStacked && isColumnRail;
          const isBodyHidden = isColumnRail || isRowFolded;
          const isDropTarget = dragOverTarget?.panelId === panel.id && draggedId !== panel.id;
          const dropPos = isDropTarget ? dragOverTarget.position : null;
          const isActivePanel = focusedPanelId === panel.id;
          const nextRowPanel = panels[rowIndex + 1];
          const Icon = panel.icon;

          const savedRowHeight =
            isStacked && !isMaximized && !isRowFolded && !isColumnRail
              ? heights[panel.id]
              : undefined;
          const rowStyle: CSSProperties = isMaximized
            ? { flex: "1 1 100%" }
            : isStacked
              ? isRowFolded
                ? { flex: "0 0 auto" }
                : savedRowHeight
                  ? { height: `${savedRowHeight}px`, flex: "0 0 auto" }
                  : { flex: "1 1 0%" }
              : { flex: "1 1 100%" };

          const isLastRow = rowIndex === panels.length - 1;
          const RowOpenChevron = isLastRow ? ChevronUpIcon : ChevronDownIcon;
          const RowFoldChevron = isLastRow ? ChevronDownIcon : ChevronUpIcon;
          const ColOpenChevron = isLastColumn ? ChevronLeftIcon : ChevronRightIcon;
          const ColFoldChevron = isLastColumn ? ChevronRightIcon : ChevronLeftIcon;

          const foldLabel = (isStacked ? isRowFolded : isSingleFolded)
            ? `Unfold ${panel.title}`
            : `Fold ${panel.title}`;

          const maxLabel = isColumnRail
            ? `Restore ${panel.title}`
            : isMaximized
              ? "Restore panel"
              : "Maximize panel";

          const headerControls = (
            <div
              className="flex shrink-0 items-center gap-0.5"
              onDoubleClick={(e) => e.stopPropagation()}
            >
              {!isMaximized && (
                <TooltipSlot
                  renderTooltip={renderTooltip}
                  label={foldLabel}
                  shortcut={["F"]}
                  side={isColumnRail ? "right" : "bottom"}
                >
                  <button
                    type="button"
                    onClick={() => onToggleFold(panel.id)}
                    aria-label={foldLabel}
                    title={renderTooltip ? undefined : `${foldLabel} (F)`}
                    className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-[var(--rtw-accent-foreground,#ffffff)]/80 transition-colors hover:bg-white/15 hover:text-[var(--rtw-accent-foreground,#ffffff)] focus-visible:outline-2 focus-visible:outline-white"
                  >
                    {isStacked ? (
                      isRowFolded ? (
                        <RowOpenChevron className="size-3.5" />
                      ) : (
                        <RowFoldChevron className="size-3.5" />
                      )
                    ) : isSingleFolded ? (
                      <ColOpenChevron className="size-3.5" />
                    ) : (
                      <ColFoldChevron className="size-3.5" />
                    )}
                  </button>
                </TooltipSlot>
              )}
              <TooltipSlot
                renderTooltip={renderTooltip}
                label={`Minimize ${panel.title} to top bar`}
                shortcut={["X"]}
                side={isColumnRail ? "right" : "bottom"}
              >
                <button
                  type="button"
                  onClick={() => onMinimize(panel.id)}
                  aria-label={`Minimize ${panel.title}`}
                  title={renderTooltip ? undefined : `Minimize ${panel.title} (X)`}
                  className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-[var(--rtw-accent-foreground,#ffffff)]/80 transition-colors hover:bg-white/15 hover:text-[var(--rtw-accent-foreground,#ffffff)] focus-visible:outline-2 focus-visible:outline-white"
                >
                  <MinusIcon className="size-3.5" />
                </button>
              </TooltipSlot>
              <TooltipSlot
                renderTooltip={renderTooltip}
                label={maxLabel}
                shortcut={["M"]}
                side={isColumnRail ? "right" : "bottom"}
              >
                <button
                  type="button"
                  onClick={() => onHeaderDoubleClick(panel.id)}
                  aria-label={isMaximized ? `Restore ${panel.title}` : `Maximize ${panel.title}`}
                  title={renderTooltip ? undefined : `${maxLabel} (M)`}
                  className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-[var(--rtw-accent-foreground,#ffffff)]/80 transition-colors hover:bg-white/15 hover:text-[var(--rtw-accent-foreground,#ffffff)] focus-visible:outline-2 focus-visible:outline-white"
                >
                  {isMaximized ? (
                    <MinimizeIcon className={`size-3.5 ${isColumnRail ? "rotate-90" : ""}`} />
                  ) : (
                    <MaximizeIcon className={`size-3.5 ${isColumnRail ? "rotate-90" : ""}`} />
                  )}
                </button>
              </TooltipSlot>
            </div>
          );

          return (
            <div key={panel.id} className={isHiddenRowByMaximize ? "hidden" : "contents"}>
              <section
                data-panel-id={panel.id}
                tabIndex={-1}
                onMouseDown={() => onFocusPanel(panel.id)}
                onFocusCapture={() => onFocusPanel(panel.id)}
                onDragOver={(e) => onPanelDragOver(e, panel.id)}
                onDragLeave={() => onPanelDragLeave(panel.id)}
                onDrop={(e) => onPanelDrop(e, panel.id)}
                style={rowStyle}
                className={`relative flex min-h-0 flex-col overflow-hidden rounded-[var(--rtw-radius-panel,0.75rem)] border border-[var(--rtw-border,#e7dfd8)] bg-[var(--rtw-surface,#fffdfb)] shadow-[var(--rtw-shadow-panel,0_1px_3px_rgba(54,34,27,0.07))] outline-none transition-colors ${
                  isDropTarget
                    ? "ring-1 ring-inset ring-[var(--rtw-accent,#602329)]/50"
                    : isActivePanel
                      ? "ring-1 ring-inset ring-[var(--rtw-accent-ring-subtle,rgba(96,35,41,0.25))]"
                      : ""
                }`}
              >
                {dropPos === "left" && (
                  <div className="pointer-events-none absolute inset-y-0 left-0 z-20 w-1/4 border-l-4 border-[var(--rtw-accent,#602329)] bg-[var(--rtw-accent-tint,rgba(96,35,41,0.12))]" />
                )}
                {dropPos === "right" && (
                  <div className="pointer-events-none absolute inset-y-0 right-0 z-20 w-1/4 border-r-4 border-[var(--rtw-accent,#602329)] bg-[var(--rtw-accent-tint,rgba(96,35,41,0.12))]" />
                )}
                {dropPos === "top" && (
                  <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex h-1/2 items-center justify-center border-b-2 border-dashed border-[var(--rtw-accent,#602329)]/60 bg-[var(--rtw-accent-tint-strong,rgba(96,35,41,0.16))]">
                    <span className="rounded-full bg-[var(--rtw-accent,#602329)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--rtw-accent-foreground,#ffffff)] shadow-sm">
                      Stack above
                    </span>
                  </div>
                )}
                {dropPos === "bottom" && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex h-1/2 items-center justify-center border-t-2 border-dashed border-[var(--rtw-accent,#602329)]/60 bg-[var(--rtw-accent-tint-strong,rgba(96,35,41,0.16))]">
                    <span className="rounded-full bg-[var(--rtw-accent,#602329)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--rtw-accent-foreground,#ffffff)] shadow-sm">
                      Stack below
                    </span>
                  </div>
                )}

                {isColumnRail && isRowFolded ? (
                  <TooltipSlot
                    renderTooltip={renderTooltip}
                    label={`Unfold ${panel.title}`}
                    shortcut={["F"]}
                    side="right"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleFold(panel.id)}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        onHeaderDoubleClick(panel.id);
                      }}
                      aria-label={`Unfold ${panel.title}`}
                      className="group flex w-full cursor-pointer items-center justify-center bg-[var(--rtw-accent,#602329)] py-2.5 text-[var(--rtw-accent-foreground,#ffffff)]/90 transition-colors hover:bg-[var(--rtw-accent-hover,#4e1c21)] hover:text-[var(--rtw-accent-foreground,#ffffff)] focus-visible:outline-2 focus-visible:outline-white"
                    >
                      <Icon
                        aria-hidden="true"
                        className="size-4 shrink-0 group-hover:hidden group-focus-visible:hidden"
                      />
                      <RowOpenChevron className="hidden size-4 shrink-0 group-hover:block group-focus-visible:block" />
                    </button>
                  </TooltipSlot>
                ) : (
                  <header
                    draggable={!isMaximized}
                    onDragStart={() => onDragStart(panel.id)}
                    onDragEnd={onDragEnd}
                    onDoubleClick={() => onHeaderDoubleClick(panel.id)}
                    title={
                      isColumnRail
                        ? "Double-click to restore column width"
                        : "Double-click to maximize or restore · Drag edges to move column, center to stack"
                    }
                    className={
                      isColumnRail
                        ? "flex min-h-0 flex-1 w-full cursor-grab select-none flex-row items-center justify-between gap-2 bg-[var(--rtw-accent,#602329)] px-3 active:cursor-grabbing [writing-mode:vertical-rl]"
                        : "flex h-11 shrink-0 cursor-grab select-none items-center justify-between gap-2 border-b border-white/10 bg-[var(--rtw-accent,#602329)] px-3 active:cursor-grabbing"
                    }
                  >
                    <div
                      className={
                        isColumnRail
                          ? "flex min-h-0 items-center gap-2"
                          : "flex min-w-0 items-center gap-2"
                      }
                    >
                      <Icon
                        aria-hidden="true"
                        className={`size-4 shrink-0 text-[var(--rtw-accent-foreground,#ffffff)]/85 ${
                          isColumnRail ? "rotate-90" : ""
                        }`}
                      />
                      <h2 className="truncate text-xs font-semibold tracking-wide text-[var(--rtw-accent-foreground,#ffffff)]">
                        {panel.title}
                      </h2>
                    </div>
                    {headerControls}
                  </header>
                )}

                <div
                  className={
                    isBodyHidden
                      ? "hidden"
                      : "flex min-h-0 flex-1 flex-col overflow-x-auto overflow-y-auto"
                  }
                >
                  <div className="flex min-h-0 min-w-[160px] flex-1 flex-col">
                    {panel.render()}
                  </div>
                </div>
              </section>

              {!maximizedId && nextRowPanel && (
                <div
                  role="separator"
                  aria-orientation="horizontal"
                  aria-label={`Resize ${panel.title} and ${nextRowPanel.title}`}
                  onPointerDown={(e) => onRowResizeStart(e, panel.id, nextRowPanel.id)}
                  className="group relative flex h-1.5 shrink-0 cursor-row-resize items-center justify-center bg-transparent"
                >
                  <div className="h-[2.5px] w-8 rounded-full bg-[var(--rtw-accent,#602329)] transition-[background-color] group-hover:w-[99%] group-hover:bg-[var(--rtw-accent,#602329)]/55" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!maximizedId && nextColumnFirstId && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label={`Resize ${panels.map((p) => p.title).join(" & ")} and ${nextColumnTitle ?? "next column"}`}
          onPointerDown={(e) => onColResizeStart(e, colId, nextColumnFirstId)}
          className="group relative flex w-1.5 shrink-0 cursor-col-resize items-center justify-center bg-transparent"
        >
          <div className="h-8 w-[2.5px] rounded-full bg-[var(--rtw-accent,#602329)] transition-[background-color] group-hover:h-[99%] group-hover:bg-[var(--rtw-accent,#602329)]/55" />
        </div>
      )}
    </div>
  );
}

import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import type {
  DropPosition,
  FoldState,
  RenderTooltip,
  WorkspaceLayoutNode as LayoutNode,
  WorkspacePanelDef,
} from "../types";
import {
  getResponsiveCompactAxis,
  HORIZONTAL_FOLDED_RAIL_PX,
  isNodeFolded,
  VERTICAL_FOLDED_BAR_PX,
} from "../layout";
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  GripVerticalIcon,
  MaximizeIcon,
  MinimizeIcon,
  MinusIcon,
} from "./icons";
import { TooltipSlot } from "./TooltipSlot";

export type FoldSide = "left" | "right" | "up" | "down";

export type NearFoldTarget = {
  pathKey: string;
  childIndex: number;
} | null;

export type WorkspaceLayoutNodeViewProps<Id extends string> = {
  node: LayoutNode<Id>;
  path: number[];
  parentDirection: "horizontal" | "vertical" | null;
  parentFoldSide?: FoldSide | null;
  collapsedAxis?: "horizontal" | "vertical" | null;
  collapsedFoldSide?: FoldSide | null;
  panels: Map<Id, WorkspacePanelDef<Id>>;
  folds: Partial<Record<Id, FoldState>>;
  maximizedId: Id | null;
  focusedPanelId: Id | null;
  draggedId: Id | null;
  dragOverTarget: { panelId: Id; position: DropPosition } | null;
  activeDividerKey?: string | null;
  nearFoldTarget?: NearFoldTarget;
  renderTooltip?: RenderTooltip;
  onFocusPanel: (id: Id) => void;
  onDragStart: (id: Id) => void;
  onDragEnd: () => void;
  onPanelDragOver: (event: DragEvent, id: Id) => void;
  onPanelDragLeave: (event: DragEvent, id: Id) => void;
  onPanelDrop: (event: DragEvent, id: Id) => void;
  onToggleFold: (id: Id) => void;
  onMaximize: (id: Id) => void;
  onMinimize: (id: Id) => void;
  onRestoreCompactPanel: (
    id: Id,
    path: number[],
    direction: "horizontal" | "vertical",
  ) => void;
  onResizeStart: (
    event: PointerEvent,
    path: number[],
    index: number,
    direction: "horizontal" | "vertical",
  ) => void;
  onEqualize?: (path: number[], index: number) => void;
  onKeyboardResize?: (
    path: number[],
    index: number,
    direction: "horizontal" | "vertical",
    deltaRatio: number,
  ) => void;
};

function nodeContains<Id extends string>(node: LayoutNode<Id>, id: Id): boolean {
  return node.type === "panel"
    ? node.id === id
    : node.children.some((child) => nodeContains(child, id));
}

function countNodePanels<Id extends string>(node: LayoutNode<Id>): number {
  return node.type === "panel"
    ? 1
    : node.children.reduce((total, child) => total + countNodePanels(child), 0);
}

function getDropLabel(position: DropPosition): string {
  switch (position) {
    case "left":
      return "Split Left";
    case "right":
      return "Split Right";
    case "top":
      return "Stack Above";
    case "bottom":
      return "Stack Below";
  }
}

function getOppositeFoldSide(side: FoldSide): FoldSide {
  switch (side) {
    case "left":
      return "right";
    case "right":
      return "left";
    case "up":
      return "down";
    case "down":
      return "up";
  }
}

function getSlotFoldSide<Id extends string>(
  direction: "horizontal" | "vertical",
  children: readonly LayoutNode<Id>[],
  index: number,
  folds: Partial<Record<Id, FoldState>>,
): FoldSide {
  const allBeforeFolded =
    index > 0 && children.slice(0, index).every((child) => isNodeFolded(child, folds));
  const allAfterFolded =
    index < children.length - 1 &&
    children.slice(index + 1).every((child) => isNodeFolded(child, folds));

  if (direction === "horizontal") {
    if (index === 0 || allBeforeFolded) return "left";
    if (index === children.length - 1 || allAfterFolded) return "right";
    return index < children.length / 2 ? "left" : "right";
  }

  if (index === 0 || allBeforeFolded) return "up";
  if (index === children.length - 1 || allAfterFolded) return "down";
  return index < children.length / 2 ? "up" : "down";
}

function renderFoldChevron(side: FoldSide, className = "size-3.5") {
  switch (side) {
    case "left":
      return <ChevronLeftIcon className={className} />;
    case "right":
      return <ChevronRightIcon className={className} />;
    case "up":
      return <ChevronUpIcon className={className} />;
    case "down":
      return <ChevronDownIcon className={className} />;
  }
}

function DropZoneOverlay({
  position,
  compact = false,
  showLabel = true,
}: {
  position: DropPosition;
  compact?: boolean;
  showLabel?: boolean;
}) {
  if (compact) {
    const positionClasses =
      position === "left"
        ? "inset-y-1 left-1 w-[calc(44%-0.25rem)] border-l-[3px]"
        : position === "right"
          ? "inset-y-1 right-1 w-[calc(44%-0.25rem)] border-r-[3px]"
          : position === "top"
            ? "inset-x-1 top-1 h-[calc(44%-0.25rem)] border-t-[3px]"
            : "inset-x-1 bottom-1 h-[calc(44%-0.25rem)] border-b-[3px]";

    return (
      <div
        aria-hidden="true"
        data-drop-position={position}
        className={`rtw-animate-drop pointer-events-none absolute z-30 flex items-center justify-center rounded-lg border border-[var(--rtw-accent,#6366f1)] bg-[var(--rtw-accent-tint-strong,rgba(99,102,241,0.22))] ${positionClasses}`}
      >
        {showLabel && (
          <span className="truncate rounded bg-[var(--rtw-accent,#6366f1)] px-1.5 py-0.5 text-[10px] font-semibold tracking-tight text-[var(--rtw-accent-foreground,#ffffff)] shadow-sm">
            {getDropLabel(position)}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      data-drop-position={position}
      className={`rtw-animate-drop pointer-events-none absolute z-30 flex items-center justify-center rounded-xl border-2 border-dashed border-[var(--rtw-accent,#6366f1)] bg-[var(--rtw-accent-tint-strong,rgba(99,102,241,0.2))] backdrop-blur-[2px] ${
        position === "left"
          ? "inset-y-2 left-2 w-[calc(38%-0.5rem)]"
          : position === "right"
            ? "inset-y-2 right-2 w-[calc(38%-0.5rem)]"
            : position === "top"
              ? "inset-x-2 top-2 h-[calc(46%-0.5rem)]"
              : "inset-x-2 bottom-2 h-[calc(46%-0.5rem)]"
      }`}
    >
      <span className="rounded-lg bg-[var(--rtw-accent,#6366f1)] px-2.5 py-1 text-[11px] font-semibold tracking-tight text-[var(--rtw-accent-foreground,#ffffff)] shadow-md">
        {getDropLabel(position)}
      </span>
    </div>
  );
}

export function WorkspaceLayoutNodeView<Id extends string>({
  node,
  path,
  parentDirection,
  parentFoldSide = null,
  collapsedAxis = null,
  collapsedFoldSide = null,
  panels,
  folds,
  maximizedId,
  focusedPanelId,
  draggedId,
  dragOverTarget,
  activeDividerKey = null,
  nearFoldTarget = null,
  renderTooltip,
  onFocusPanel,
  onDragStart,
  onDragEnd,
  onPanelDragOver,
  onPanelDragLeave,
  onPanelDrop,
  onToggleFold,
  onMaximize,
  onMinimize,
  onRestoreCompactPanel,
  onResizeStart,
  onEqualize,
  onKeyboardResize,
}: WorkspaceLayoutNodeViewProps<Id>) {
  const panelElementRef = useRef<HTMLElement | null>(null);
  const [panelSize, setPanelSize] = useState<{ width: number; height: number } | null>(null);
  const pathKey = path.join(".");
  const panelNodeId = node.type === "panel" ? node.id : "";
  const containsMaximized = maximizedId !== null && nodeContains(node, maximizedId);
  const hidden = maximizedId !== null && !containsMaximized;

  useEffect(() => {
    const panelElement = panelElementRef.current;
    if (!panelElement || typeof ResizeObserver === "undefined" || hidden) {
      if (!hidden) setPanelSize(null);
      return;
    }

    const updatePanelSize = () => {
      const rect = panelElement.getBoundingClientRect();
      // Ignore 0x0 measurements when hidden inside a non-maximized branch.
      if (rect.width === 0 && rect.height === 0) return;
      setPanelSize((previous) =>
        previous?.width === rect.width && previous.height === rect.height
          ? previous
          : { width: rect.width, height: rect.height },
      );
    };

    updatePanelSize();
    const observer = new ResizeObserver(updatePanelSize);
    observer.observe(panelElement);
    return () => observer.disconnect();
  }, [node.type, panelNodeId, pathKey, hidden]);

  if (node.type === "split") {
    const sizes = node.children.map((_, index) => node.sizes?.[index] ?? 1);
    const isInsideHorizontalRail = collapsedAxis === "horizontal";
    const isInsideVerticalBar = collapsedAxis === "vertical";
    const renderDirection = isInsideHorizontalRail
      ? "vertical"
      : isInsideVerticalBar
        ? "horizontal"
        : node.direction;

    const handleDividerKeyDown = (
      event: KeyboardEvent<HTMLDivElement>,
      index: number,
      direction: "horizontal" | "vertical",
    ) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onEqualize?.(path, index);
        return;
      }
      if (direction === "horizontal") {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          onKeyboardResize?.(path, index, direction, -0.08);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          onKeyboardResize?.(path, index, direction, 0.08);
        }
      } else {
        if (event.key === "ArrowUp") {
          event.preventDefault();
          onKeyboardResize?.(path, index, direction, -0.08);
        } else if (event.key === "ArrowDown") {
          event.preventDefault();
          onKeyboardResize?.(path, index, direction, 0.08);
        }
      }
    };

    return (
      <div
        data-layout-path={pathKey}
        data-render-direction={renderDirection}
        className={`flex min-h-0 min-w-0 ${renderDirection === "horizontal" ? "flex-row" : "flex-col"} ${
          isInsideHorizontalRail || isInsideVerticalBar ? "gap-1.5" : ""
        } ${hidden ? "hidden" : ""}`}
        style={{ flex: "1 1 0%", minWidth: 0, minHeight: 0 }}
      >
        {node.children.map((child, index) => {
          const childPath = [...path, index];
          const childIsFolded = isNodeFolded(child, folds);
          const isMaximizedSibling = containsMaximized && !nodeContains(child, maximizedId as Id);
          const isNearFold =
            nearFoldTarget?.pathKey === pathKey && nearFoldTarget.childIndex === index;

          const slotFoldSide = getSlotFoldSide(node.direction, node.children, index, folds);
          let childCollapsedAxis: "horizontal" | "vertical" | null = collapsedAxis;
          let childCollapsedFoldSide: FoldSide | null = collapsedFoldSide;
          if (!collapsedAxis && childIsFolded && !containsMaximized) {
            childCollapsedAxis = node.direction;
            childCollapsedFoldSide = slotFoldSide;
          }

          const shouldCollapseSlot =
            childIsFolded && !containsMaximized && !isInsideHorizontalRail && !isInsideVerticalBar;

          const childStyle: CSSProperties = isMaximizedSibling
            ? { flex: "0 0 0px", minWidth: 0, minHeight: 0, overflow: "hidden" }
            : containsMaximized
              ? { flex: "1 1 0%", minWidth: 0, minHeight: 0, overflow: "hidden" }
              : isInsideHorizontalRail || isInsideVerticalBar
                ? {
                    flex: `${countNodePanels(child)} 1 0%`,
                    minWidth: 0,
                    minHeight: 0,
                    overflow: "hidden",
                  }
                : shouldCollapseSlot
                  ? node.direction === "horizontal"
                    ? {
                        flex: `0 0 ${HORIZONTAL_FOLDED_RAIL_PX}px`,
                        width: HORIZONTAL_FOLDED_RAIL_PX,
                        minWidth: HORIZONTAL_FOLDED_RAIL_PX,
                        minHeight: 0,
                        overflow: "hidden",
                      }
                    : {
                        flex: `0 0 ${VERTICAL_FOLDED_BAR_PX}px`,
                        height: VERTICAL_FOLDED_BAR_PX,
                        minHeight: VERTICAL_FOLDED_BAR_PX,
                        minWidth: 0,
                        overflow: "hidden",
                      }
                  : {
                      flex: `${sizes[index]} 1 0%`,
                      minWidth: 0,
                      minHeight: 0,
                      overflow: "hidden",
                    };

          const dividerKey = `${pathKey}:${index}`;
          const isDividerActive = activeDividerKey === dividerKey;
          const showDivider =
            !maximizedId &&
            !isInsideHorizontalRail &&
            !isInsideVerticalBar &&
            index < node.children.length - 1;

          return (
            <Fragment key={child.type === "panel" ? child.id : childPath.join(".")}>
              <div
                data-layout-child
                data-folded={childIsFolded ? "true" : "false"}
                style={childStyle}
                className="rtw-split-child relative flex min-h-0 min-w-0"
              >
                <WorkspaceLayoutNodeView
                  node={child}
                  path={childPath}
                  parentDirection={node.direction}
                  parentFoldSide={slotFoldSide}
                  collapsedAxis={childCollapsedAxis}
                  collapsedFoldSide={childCollapsedFoldSide}
                  panels={panels}
                  folds={folds}
                  maximizedId={maximizedId}
                  focusedPanelId={focusedPanelId}
                  draggedId={draggedId}
                  dragOverTarget={dragOverTarget}
                  activeDividerKey={activeDividerKey}
                  nearFoldTarget={nearFoldTarget}
                  renderTooltip={renderTooltip}
                  onFocusPanel={onFocusPanel}
                  onDragStart={onDragStart}
                  onDragEnd={onDragEnd}
                  onPanelDragOver={onPanelDragOver}
                  onPanelDragLeave={onPanelDragLeave}
                  onPanelDrop={onPanelDrop}
                  onToggleFold={onToggleFold}
                  onMaximize={onMaximize}
                  onMinimize={onMinimize}
                  onRestoreCompactPanel={onRestoreCompactPanel}
                  onResizeStart={onResizeStart}
                  onEqualize={onEqualize}
                  onKeyboardResize={onKeyboardResize}
                />

                {isNearFold && !childIsFolded && (
                  <div
                    aria-hidden="true"
                    className="rtw-animate-drop pointer-events-none absolute inset-0 z-30 flex items-center justify-center rounded-[var(--rtw-radius-panel,0.875rem)] border-2 border-dashed border-[var(--rtw-accent,#6366f1)] bg-[var(--rtw-accent-tint-strong,rgba(99,102,241,0.18))] backdrop-blur-[2px]"
                  >
                    <div className="flex flex-col items-center gap-1 rounded-lg bg-[var(--rtw-surface,#ffffff)]/95 px-2.5 py-1.5 text-[11px] font-semibold text-[var(--rtw-accent,#6366f1)] shadow-md">
                      {renderFoldChevron(slotFoldSide, "size-4")}
                      <span className="whitespace-nowrap">Fold</span>
                    </div>
                  </div>
                )}
              </div>

              {showDivider && (
                <div
                  role="separator"
                  tabIndex={0}
                  aria-label={
                    node.direction === "horizontal"
                      ? "Resize columns (double-click to equalize)"
                      : "Resize rows (double-click to equalize)"
                  }
                  aria-orientation={node.direction === "horizontal" ? "vertical" : "horizontal"}
                  title="Drag to resize · Double-click to equalize"
                  onPointerDown={(event) => onResizeStart(event, path, index, node.direction)}
                  onDoubleClick={() => onEqualize?.(path, index)}
                  onKeyDown={(event) => handleDividerKeyDown(event, index, node.direction)}
                  className={`group relative z-10 flex shrink-0 touch-none select-none items-center justify-center bg-transparent outline-none focus-visible:ring-2 focus-visible:ring-[var(--rtw-accent,#6366f1)] ${
                    node.direction === "horizontal"
                      ? "w-2.5 cursor-col-resize"
                      : "h-2.5 cursor-row-resize"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    data-divider-track
                    className={`pointer-events-none absolute rounded-full bg-[var(--rtw-accent-ring-subtle,rgba(99,102,241,0.28))] ${
                      node.direction === "horizontal"
                        ? "inset-y-0 left-1/2 w-[2px] -translate-x-1/2"
                        : "inset-x-0 top-1/2 h-[2px] -translate-y-1/2"
                    } ${
                      isDividerActive
                        ? "opacity-100"
                        : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
                    }`}
                  />
                  <div
                    className={`relative rounded-full transition-all duration-150 ${
                      node.direction === "horizontal"
                        ? isDividerActive
                          ? "h-12 w-1 bg-[var(--rtw-accent,#6366f1)] shadow-[0_0_10px_var(--rtw-accent-ring,rgba(99,102,241,0.48))]"
                          : "h-7 w-[3px] bg-[var(--rtw-border-strong,#c9d3e2)]/75 group-hover:h-11 group-hover:w-1 group-hover:bg-[var(--rtw-accent,#6366f1)] group-focus-visible:bg-[var(--rtw-accent,#6366f1)]"
                        : isDividerActive
                          ? "h-1 w-12 bg-[var(--rtw-accent,#6366f1)] shadow-[0_0_10px_var(--rtw-accent-ring,rgba(99,102,241,0.48))]"
                          : "h-[3px] w-7 bg-[var(--rtw-border-strong,#c9d3e2)]/75 group-hover:h-1 group-hover:w-11 group-hover:bg-[var(--rtw-accent,#6366f1)] group-focus-visible:bg-[var(--rtw-accent,#6366f1)]"
                    }`}
                  />
                </div>
              )}
            </Fragment>
          );
        })}
      </div>
    );
  }

  const panel = panels.get(node.id);
  if (!panel) return null;
  const folded = (folds[node.id] ?? "open") === "folded";
  const isMaximized = maximizedId === node.id;
  const isFocused = focusedPanelId === node.id;
  const isBeingDragged = draggedId === node.id;
  const isDropTarget = dragOverTarget?.panelId === node.id && draggedId !== node.id;
  const dropPosition = isDropTarget ? dragOverTarget.position : null;
  const responsiveCompactAxis =
    panelSize && !folded && !isMaximized && !hidden && panelSize.width > 0 && panelSize.height > 0
      ? getResponsiveCompactAxis(panelSize.width, panelSize.height)
      : null;
  const compactButtonSize = panelSize
    ? Math.max(16, Math.min(32, Math.floor(Math.min(panelSize.width, panelSize.height) - 4)))
    : 24;
  const showVerticalRailDetails =
    !panelSize || (panelSize.height >= 160 && panelSize.width >= 38);
  const showFoldedBarTitle =
    !panelSize || (panelSize.width >= 150 && panelSize.height >= 36);
  const showFoldedBarActions =
    !panelSize || (panelSize.width >= 240 && panelSize.height >= 36);
  const showCompactBarTitle =
    Boolean(panelSize) && panelSize!.width >= 150 && panelSize!.height >= 44;
  const showCompactBarActions =
    Boolean(panelSize) && panelSize!.width >= 280 && panelSize!.height >= 48;
  const showCompactDropLabel =
    !panelSize || (panelSize.width >= 110 && panelSize.height >= 40);

  // Determine visual fold orientation cleanly from collapsedAxis (or direct parentDirection)
  const effectiveAxis = collapsedAxis ?? parentDirection ?? "vertical";
  const isVerticalRail = folded && !isMaximized && effectiveAxis === "horizontal";
  const isHorizontalBar = folded && !isMaximized && effectiveAxis !== "horizontal";

  const foldLabel = folded ? `Unfold ${panel.title}` : `Fold ${panel.title}`;
  const maximizeLabel = isMaximized ? `Restore ${panel.title}` : `Maximize ${panel.title}`;
  const foldDirectionSide: FoldSide =
    collapsedFoldSide ?? parentFoldSide ?? (parentDirection === "horizontal" ? "left" : "up");
  const unfoldDirectionSide: FoldSide = getOppositeFoldSide(foldDirectionSide);
  const canFold = !isMaximized && parentDirection !== null;

  const handleHeaderDragStart = (event: DragEvent<HTMLElement>) => {
    event.dataTransfer.effectAllowed = "move";
    try {
      event.dataTransfer.setData("text/plain", node.id);
    } catch {
      // Ignore restricted drag dataTransfer contexts.
    }
    onDragStart(node.id);
  };

  // --- SLEEK VERTICAL FOLDED RAIL ---
  if (isVerticalRail) {
    return (
      <section
        ref={panelElementRef}
        data-layout-path={pathKey}
        data-panel-id={node.id}
        data-folded="true"
        tabIndex={-1}
        onMouseDown={() => onFocusPanel(node.id)}
        onFocusCapture={() => onFocusPanel(node.id)}
        onClick={() => onToggleFold(node.id)}
        onDragOver={(event) => onPanelDragOver(event, node.id)}
        onDragLeave={(event) => onPanelDragLeave(event, node.id)}
        onDrop={(event) => onPanelDrop(event, node.id)}
        style={{ flex: "1 1 0%", minWidth: 0, minHeight: 0 }}
        className={`group/rail relative flex min-h-0 cursor-pointer flex-col items-center overflow-hidden rounded-[var(--rtw-radius-panel,0.875rem)] border bg-[var(--rtw-surface-header,#f8fafc)] shadow-[var(--rtw-shadow-panel)] outline-none transition-[border-color,background-color,box-shadow,opacity] duration-150 ${
          showVerticalRailDetails ? "justify-between py-2" : "justify-center p-1"
        } ${
          isBeingDragged ? "opacity-45" : "opacity-100"
        } ${
          isDropTarget
            ? "border-[var(--rtw-accent,#6366f1)] ring-2 ring-inset ring-[var(--rtw-accent-ring)]"
            : isFocused
              ? "border-[var(--rtw-accent,#6366f1)]/60 bg-[var(--rtw-surface,#ffffff)]"
              : "border-[var(--rtw-border,#dfe5ef)] hover:border-[var(--rtw-accent,#6366f1)]/45 hover:bg-[var(--rtw-surface,#ffffff)]"
        }`}
      >
        {isFocused && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-2 left-0 w-[2.5px] rounded-r-full bg-[var(--rtw-accent,#6366f1)]"
          />
        )}

        {dropPosition && (
          <DropZoneOverlay position={dropPosition} compact showLabel={false} />
        )}

        <div
          draggable
          onDragStart={handleHeaderDragStart}
          onDragEnd={onDragEnd}
          className="flex shrink-0 flex-col items-center gap-1.5"
        >
          <TooltipSlot renderTooltip={renderTooltip} label={foldLabel} shortcut={["F"]} side="right">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onToggleFold(node.id);
              }}
              aria-label={foldLabel}
              title={`${foldLabel} (F)`}
              style={{
                width: showVerticalRailDetails ? 32 : compactButtonSize,
                height: showVerticalRailDetails ? 32 : compactButtonSize,
              }}
              className="flex shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[var(--rtw-accent-tint,rgba(99,102,241,0.12))] text-[var(--rtw-accent,#6366f1)] transition-transform duration-150 hover:scale-105 hover:bg-[var(--rtw-accent-tint-strong)] focus-visible:outline-2 focus-visible:outline-[var(--rtw-accent,#6366f1)]"
            >
              <span aria-hidden="true" className="flex size-4 items-center justify-center">
                {panel.icon}
              </span>
            </button>
          </TooltipSlot>
        </div>

        {showVerticalRailDetails && (
          <button
            type="button"
            draggable
            onDragStart={handleHeaderDragStart}
            onDragEnd={onDragEnd}
            onClick={(event) => {
              event.stopPropagation();
              onToggleFold(node.id);
            }}
            aria-label={`Expand ${panel.title}`}
            title={`Click to expand ${panel.title} · Drag to move`}
            className="flex min-h-0 flex-1 w-full cursor-pointer items-start justify-center overflow-hidden px-1 pt-2.5 pb-2 text-[var(--rtw-text-muted,#475569)] transition-colors hover:text-[var(--rtw-text-strong,#0f172a)] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[var(--rtw-accent,#6366f1)]"
          >
            <span className="max-h-full truncate text-[12px] font-semibold tracking-[0.02em] [writing-mode:vertical-rl] rotate-180">
              {panel.title}
            </span>
          </button>
        )}

        {showVerticalRailDetails && (
          <div className="flex shrink-0 flex-col items-center gap-1">
            <TooltipSlot renderTooltip={renderTooltip} label={foldLabel} shortcut={["F"]} side="right">
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onToggleFold(node.id);
                }}
                aria-label={`Unfold ${panel.title} rail`}
                title={`${foldLabel} (F)`}
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-[var(--rtw-text-subtle,#64748b)] transition-colors hover:bg-[var(--rtw-surface-hover,#e5ebf3)] hover:text-[var(--rtw-accent,#6366f1)]"
              >
                {renderFoldChevron(unfoldDirectionSide)}
              </button>
            </TooltipSlot>
            <TooltipSlot renderTooltip={renderTooltip} label={maximizeLabel} shortcut={["M"]} side="right">
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onMaximize(node.id);
                }}
                aria-label={maximizeLabel}
                title={`${maximizeLabel} (M)`}
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-[var(--rtw-text-subtle,#64748b)] transition-colors hover:bg-[var(--rtw-surface-hover,#e5ebf3)] hover:text-[var(--rtw-text-strong,#0f172a)]"
              >
                <MaximizeIcon className="size-3.5" />
              </button>
            </TooltipSlot>
            <TooltipSlot renderTooltip={renderTooltip} label={`Dock ${panel.title}`} shortcut={["X"]} side="right">
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onMinimize(node.id);
                }}
                aria-label={`Minimize ${panel.title}`}
                title={`Minimize ${panel.title} to top bar (X)`}
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-[var(--rtw-text-subtle,#64748b)] transition-colors hover:bg-[var(--rtw-surface-hover,#e5ebf3)] hover:text-[var(--rtw-text-strong,#0f172a)]"
              >
                <MinusIcon className="size-3.5" />
              </button>
            </TooltipSlot>
          </div>
        )}
      </section>
    );
  }

  // --- SLEEK HORIZONTAL FOLDED BAR ---
  if (isHorizontalBar) {
    return (
      <section
        ref={panelElementRef}
        data-layout-path={pathKey}
        data-panel-id={node.id}
        data-folded="true"
        tabIndex={-1}
        onMouseDown={() => onFocusPanel(node.id)}
        onFocusCapture={() => onFocusPanel(node.id)}
        onClick={() => onToggleFold(node.id)}
        onDragOver={(event) => onPanelDragOver(event, node.id)}
        onDragLeave={(event) => onPanelDragLeave(event, node.id)}
        onDrop={(event) => onPanelDrop(event, node.id)}
        style={{ flex: "1 1 0%", minWidth: 0, minHeight: 0 }}
        className={`relative flex h-full cursor-pointer items-center overflow-hidden rounded-[var(--rtw-radius-panel,0.875rem)] border bg-[var(--rtw-surface-header,#f8fafc)] shadow-[var(--rtw-shadow-panel)] outline-none transition-[border-color,background-color,opacity] duration-150 ${
          showFoldedBarTitle ? "justify-between gap-2 px-2.5" : "justify-center p-1"
        } ${
          isBeingDragged ? "opacity-45" : "opacity-100"
        } ${
          isDropTarget
            ? "border-[var(--rtw-accent,#6366f1)] ring-2 ring-inset ring-[var(--rtw-accent-ring)]"
            : isFocused
              ? "border-[var(--rtw-accent,#6366f1)]/60 bg-[var(--rtw-surface,#ffffff)]"
              : "border-[var(--rtw-border,#dfe5ef)] hover:border-[var(--rtw-accent,#6366f1)]/45 hover:bg-[var(--rtw-surface,#ffffff)]"
        }`}
      >
        {dropPosition && (
          <DropZoneOverlay position={dropPosition} compact showLabel={showCompactDropLabel} />
        )}

        <TooltipSlot renderTooltip={renderTooltip} label={foldLabel} shortcut={["F"]}>
          <button
            type="button"
            draggable
            onDragStart={handleHeaderDragStart}
            onDragEnd={onDragEnd}
            onClick={(event) => {
              event.stopPropagation();
              onToggleFold(node.id);
            }}
            aria-label={`Expand ${panel.title}`}
            title={`Click to expand ${panel.title} · Drag to move`}
            className={`flex min-w-0 cursor-pointer items-center text-left outline-none ${
              showFoldedBarTitle ? "flex-1 gap-2.5 py-1" : "justify-center"
            }`}
          >
            <span
              aria-hidden="true"
              style={
                showFoldedBarTitle
                  ? undefined
                  : { width: Math.min(28, compactButtonSize), height: Math.min(28, compactButtonSize) }
              }
              className="flex size-6 shrink-0 items-center justify-center rounded-md bg-[var(--rtw-accent-tint,rgba(99,102,241,0.12))] text-[var(--rtw-accent,#6366f1)]"
            >
              {panel.icon}
            </span>
            {showFoldedBarTitle && (
              <>
                <h2 className="truncate text-[13px] font-semibold tracking-[-0.01em] text-[var(--rtw-text-strong,#0f172a)]">
                  {panel.title}
                </h2>
              </>
            )}
          </button>
        </TooltipSlot>

        {showFoldedBarActions && (
          <div className="flex shrink-0 items-center gap-0.5">
            <TooltipSlot renderTooltip={renderTooltip} label={foldLabel} shortcut={["F"]}>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onToggleFold(node.id);
                }}
                aria-label={foldLabel}
                title={`${foldLabel} (F)`}
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-[var(--rtw-accent,#6366f1)] transition-colors hover:bg-[var(--rtw-accent-tint)]"
              >
                {renderFoldChevron(unfoldDirectionSide)}
              </button>
            </TooltipSlot>
            <TooltipSlot renderTooltip={renderTooltip} label={`Dock ${panel.title}`} shortcut={["X"]}>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onMinimize(node.id);
                }}
                aria-label={`Minimize ${panel.title}`}
                title={`Minimize ${panel.title} to top bar (X)`}
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-[var(--rtw-text-subtle,#64748b)] transition-colors hover:bg-[var(--rtw-surface-hover,#e5ebf3)] hover:text-[var(--rtw-text-strong,#0f172a)]"
              >
                <MinusIcon className="size-3.5" />
              </button>
            </TooltipSlot>
            <TooltipSlot renderTooltip={renderTooltip} label={maximizeLabel} shortcut={["M"]}>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onMaximize(node.id);
                }}
                aria-label={maximizeLabel}
                title={`${maximizeLabel} (M)`}
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-[var(--rtw-text-subtle,#64748b)] transition-colors hover:bg-[var(--rtw-surface-hover,#e5ebf3)] hover:text-[var(--rtw-text-strong,#0f172a)]"
              >
                <MaximizeIcon className="size-3.5" />
              </button>
            </TooltipSlot>
          </div>
        )}
      </section>
    );
  }

  // --- UNIFIED OPEN / RESPONSIVE COMPACT PANEL (preserves {panel.content} state) ---
  const isCompactVertical = responsiveCompactAxis === "vertical";
  const isCompactHorizontal = responsiveCompactAxis === "horizontal";
  const isCompact = isCompactVertical || isCompactHorizontal;
  const restoreLabel = `Restore ${panel.title} to reading size`;

  return (
    <section
      ref={panelElementRef}
      data-layout-path={pathKey}
      data-panel-id={node.id}
      data-folded="false"
      data-compact={isCompact ? "true" : undefined}
      data-compact-axis={responsiveCompactAxis ?? undefined}
      data-focused={isCompact ? undefined : isFocused ? "true" : "false"}
      tabIndex={-1}
      onClick={
        responsiveCompactAxis
          ? () => onRestoreCompactPanel(node.id, path, responsiveCompactAxis)
          : undefined
      }
      onMouseDown={() => onFocusPanel(node.id)}
      onFocusCapture={() => onFocusPanel(node.id)}
      onDragOver={(event) => onPanelDragOver(event, node.id)}
      onDragLeave={(event) => onPanelDragLeave(event, node.id)}
      onDrop={(event) => onPanelDrop(event, node.id)}
      style={{ flex: "1 1 0%", minWidth: 0, minHeight: 0 }}
      className={`${
        isCompact
          ? `rtw-compact-panel relative flex min-h-0 min-w-0 cursor-pointer items-center overflow-hidden rounded-[var(--rtw-radius-panel,0.875rem)] border bg-[var(--rtw-surface-header,#f8fafc)] shadow-[var(--rtw-shadow-panel)] outline-none transition-[border-color,background-color,opacity] duration-150 ${
              isCompactVertical
                ? showCompactBarTitle
                  ? "justify-between gap-2 px-2.5"
                  : "justify-center px-2.5"
                : "justify-center"
            }`
          : "rtw-animate-panel group/panel relative flex min-h-0 flex-col overflow-hidden rounded-[var(--rtw-radius-panel,0.875rem)] border bg-[var(--rtw-surface,#ffffff)] shadow-[var(--rtw-shadow-panel)] outline-none transition-[border-color,box-shadow,opacity] duration-150"
      } ${isBeingDragged ? "opacity-45" : "opacity-100"} ${
        isDropTarget
          ? "border-[var(--rtw-accent,#6366f1)] ring-2 ring-inset ring-[var(--rtw-accent-ring)]"
          : isFocused
            ? isCompact
              ? "border-[var(--rtw-accent,#6366f1)]/60 bg-[var(--rtw-surface,#ffffff)]"
              : "border-[var(--rtw-accent,#6366f1)]/55 ring-1 ring-inset ring-[var(--rtw-accent-ring-subtle)]"
            : isCompact
              ? "border-[var(--rtw-border,#dfe5ef)] hover:border-[var(--rtw-accent,#6366f1)]/45"
              : "border-[var(--rtw-border,#dfe5ef)]"
      }`}
    >
      {/* Child 0: Razor-thin top focus accent line (open mode) */}
      {!isCompact && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px] bg-[var(--rtw-accent,#6366f1)] transition-opacity duration-200 ${
            isFocused ? "opacity-100" : "opacity-0"
          }`}
        />
      )}

      {/* Child 1: Animated Drop Zone Overlay */}
      {dropPosition && (
        <DropZoneOverlay
          position={dropPosition}
          compact={isCompact}
          showLabel={isCompact ? showCompactDropLabel : true}
        />
      )}

      {/* Child 2: Compact Trigger Bar OR Full Architectural Panel Header */}
      {isCompactVertical ? (
        <>
          <TooltipSlot renderTooltip={renderTooltip} label={restoreLabel} side="top">
            <button
              type="button"
              draggable
              onDragStart={handleHeaderDragStart}
              onDragEnd={onDragEnd}
              onClick={(event) => {
                event.stopPropagation();
                onRestoreCompactPanel(node.id, path, "vertical");
              }}
              aria-label={restoreLabel}
              title={restoreLabel}
              className={`flex min-w-0 cursor-pointer items-center text-left outline-none ${
                showCompactBarTitle ? "flex-1 gap-2.5" : "justify-center"
              }`}
            >
              <span
                aria-hidden="true"
                style={{ width: Math.min(24, compactButtonSize), height: Math.min(24, compactButtonSize) }}
                className="flex shrink-0 items-center justify-center rounded-md bg-[var(--rtw-accent-tint,rgba(99,102,241,0.12))] text-[var(--rtw-accent,#6366f1)]"
              >
                {panel.icon}
              </span>
              {showCompactBarTitle && (
                <span className="truncate text-[13px] font-semibold text-[var(--rtw-text-strong,#0f172a)]">
                  {panel.title}
                </span>
              )}
            </button>
          </TooltipSlot>

          {showCompactBarActions && (
            <div className="flex shrink-0 items-center gap-0.5">
              <TooltipSlot renderTooltip={renderTooltip} label={restoreLabel}>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onRestoreCompactPanel(node.id, path, "vertical");
                  }}
                  aria-label={restoreLabel}
                  title={restoreLabel}
                  className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-[var(--rtw-accent,#6366f1)] transition-colors hover:bg-[var(--rtw-accent-tint)]"
                >
                  {renderFoldChevron(unfoldDirectionSide)}
                </button>
              </TooltipSlot>
              <TooltipSlot renderTooltip={renderTooltip} label={`Minimize ${panel.title}`} shortcut={["X"]}>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onMinimize(node.id);
                  }}
                  aria-label={`Minimize ${panel.title}`}
                  title={`Minimize ${panel.title} to top bar (X)`}
                  className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-[var(--rtw-text-subtle,#64748b)] transition-colors hover:bg-[var(--rtw-surface-hover,#e5ebf3)] hover:text-[var(--rtw-text-strong,#0f172a)]"
                >
                  <MinusIcon className="size-3.5" />
                </button>
              </TooltipSlot>
              <TooltipSlot renderTooltip={renderTooltip} label={maximizeLabel} shortcut={["M"]}>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onMaximize(node.id);
                  }}
                  aria-label={maximizeLabel}
                  title={`${maximizeLabel} (M)`}
                  className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-[var(--rtw-text-subtle,#64748b)] transition-colors hover:bg-[var(--rtw-surface-hover,#e5ebf3)] hover:text-[var(--rtw-text-strong,#0f172a)]"
                >
                  <MaximizeIcon className="size-3.5" />
                </button>
              </TooltipSlot>
            </div>
          )}
        </>
      ) : isCompactHorizontal ? (
        <TooltipSlot
          renderTooltip={renderTooltip}
          label={`Click to restore ${panel.title} to reading size`}
          side="right"
        >
          <button
            type="button"
            draggable
            onDragStart={handleHeaderDragStart}
            onDragEnd={onDragEnd}
            onClick={(event) => {
              event.stopPropagation();
              onRestoreCompactPanel(node.id, path, "horizontal");
            }}
            aria-label={`Focus compact panel ${panel.title}`}
            title={`Click to restore ${panel.title} to reading size`}
            style={{ width: compactButtonSize, height: compactButtonSize }}
            className="flex shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[var(--rtw-accent-tint,rgba(99,102,241,0.12))] text-[var(--rtw-accent,#6366f1)] outline-none transition-colors hover:bg-[var(--rtw-accent-tint-strong)] focus-visible:ring-2 focus-visible:ring-[var(--rtw-accent,#6366f1)]"
          >
            <span aria-hidden="true" className="flex size-4 items-center justify-center">
              {panel.icon}
            </span>
          </button>
        </TooltipSlot>
      ) : (
        <header
          draggable={!isMaximized}
          onDragStart={handleHeaderDragStart}
          onDragEnd={onDragEnd}
          onDoubleClick={() => onMaximize(node.id)}
          className="flex h-10 shrink-0 cursor-grab select-none items-center justify-between gap-2 border-b border-[var(--rtw-border-muted,#eaedf4)] bg-[var(--rtw-surface-header,#f8fafc)] px-2.5 active:cursor-grabbing"
        >
          <div
            title="Double-click to maximize or restore · Drag to rearrange"
            className="flex min-w-0 flex-1 items-center gap-2"
          >
            {!isMaximized && (
              <span
                aria-hidden="true"
                className="flex shrink-0 items-center text-[var(--rtw-text-faint,#94a3b8)] opacity-50 transition-opacity duration-150 group-hover/panel:opacity-100"
              >
                <GripVerticalIcon className="size-3.5" />
              </span>
            )}
            <span
              aria-hidden="true"
              className={`flex size-6 shrink-0 items-center justify-center rounded-md transition-colors duration-150 ${
                isFocused
                  ? "bg-[var(--rtw-accent-tint,rgba(99,102,241,0.12))] text-[var(--rtw-accent,#6366f1)]"
                  : "bg-[var(--rtw-surface-subtle,#edf1f7)] text-[var(--rtw-text-muted,#475569)]"
              }`}
            >
              {panel.icon}
            </span>
            <h2 className="truncate text-[13px] font-semibold tracking-[-0.01em] text-[var(--rtw-text-strong,#0f172a)]">
              {panel.title}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            {canFold && (
              <TooltipSlot renderTooltip={renderTooltip} label={foldLabel} shortcut={["F"]}>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onToggleFold(node.id);
                  }}
                  aria-label={foldLabel}
                  title={`${foldLabel} (F)`}
                  className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-[var(--rtw-text-subtle,#64748b)] transition-colors duration-150 hover:bg-[var(--rtw-surface-hover,#e5ebf3)] hover:text-[var(--rtw-text-strong,#0f172a)] focus-visible:outline-2 focus-visible:outline-[var(--rtw-accent,#6366f1)]"
                >
                  {renderFoldChevron(foldDirectionSide)}
                </button>
              </TooltipSlot>
            )}
            <TooltipSlot renderTooltip={renderTooltip} label={`Minimize ${panel.title} to top bar`} shortcut={["X"]}>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onMinimize(node.id);
                }}
                aria-label={`Minimize ${panel.title}`}
                title={`Minimize ${panel.title} to top bar (X)`}
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-[var(--rtw-text-subtle,#64748b)] transition-colors duration-150 hover:bg-[var(--rtw-surface-hover,#e5ebf3)] hover:text-[var(--rtw-text-strong,#0f172a)] focus-visible:outline-2 focus-visible:outline-[var(--rtw-accent,#6366f1)]"
              >
                <MinusIcon className="size-3.5" />
              </button>
            </TooltipSlot>
            <TooltipSlot renderTooltip={renderTooltip} label={maximizeLabel} shortcut={["M"]}>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onMaximize(node.id);
                }}
                aria-label={maximizeLabel}
                title={`${maximizeLabel} (M)`}
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-[var(--rtw-text-subtle,#64748b)] transition-colors duration-150 hover:bg-[var(--rtw-surface-hover,#e5ebf3)] hover:text-[var(--rtw-text-strong,#0f172a)] focus-visible:outline-2 focus-visible:outline-[var(--rtw-accent,#6366f1)]"
              >
                {isMaximized ? <MinimizeIcon className="size-3.5" /> : <MaximizeIcon className="size-3.5" />}
              </button>
            </TooltipSlot>
          </div>
        </header>
      )}

      {/* Child 3: Persistent Panel Body (hidden rather than unmounted when compact) */}
      <div
        key="panel-body"
        aria-hidden={isCompact || undefined}
        className={isCompact ? "hidden" : "flex min-h-0 min-w-0 flex-1 flex-col overflow-auto"}
      >
        <div className="flex min-h-0 min-w-[120px] flex-1 flex-col">{panel.content}</div>
      </div>
    </section>
  );
}

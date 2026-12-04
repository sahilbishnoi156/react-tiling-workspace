import { Fragment, type CSSProperties, type DragEvent, type PointerEvent } from "react";
import type {
  DropPosition,
  FoldState,
  RenderTooltip,
  WorkspaceLayoutNode as LayoutNode,
  WorkspacePanelDef,
} from "../types";
import { MaximizeIcon, MinimizeIcon, MinusIcon } from "./icons";
import { TooltipSlot } from "./TooltipSlot";

export type WorkspaceLayoutNodeViewProps<Id extends string> = {
  node: LayoutNode<Id>;
  path: number[];
  parentDirection: "horizontal" | "vertical" | null;
  panels: Map<Id, WorkspacePanelDef<Id>>;
  folds: Partial<Record<Id, FoldState>>;
  maximizedId: Id | null;
  focusedPanelId: Id | null;
  draggedId: Id | null;
  dragOverTarget: { panelId: Id; position: DropPosition } | null;
  renderTooltip?: RenderTooltip;
  onFocusPanel: (id: Id) => void;
  onDragStart: (id: Id) => void;
  onDragEnd: () => void;
  onPanelDragOver: (event: DragEvent, id: Id) => void;
  onPanelDragLeave: (id: Id) => void;
  onPanelDrop: (event: DragEvent, id: Id) => void;
  onToggleFold: (id: Id) => void;
  onMaximize: (id: Id) => void;
  onMinimize: (id: Id) => void;
  onResizeStart: (
    event: PointerEvent,
    path: number[],
    index: number,
    direction: "horizontal" | "vertical",
  ) => void;
};

function nodeContains<Id extends string>(node: LayoutNode<Id>, id: Id): boolean {
  return node.type === "panel"
    ? node.id === id
    : node.children.some((child) => nodeContains(child, id));
}

export function WorkspaceLayoutNodeView<Id extends string>({
  node,
  path,
  parentDirection,
  panels,
  folds,
  maximizedId,
  focusedPanelId,
  draggedId,
  dragOverTarget,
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
  onResizeStart,
}: WorkspaceLayoutNodeViewProps<Id>) {
  const containsMaximized = maximizedId !== null && nodeContains(node, maximizedId);
  const hidden = maximizedId !== null && !containsMaximized;

  if (node.type === "split") {
    const sizes = node.children.map((_, index) => node.sizes?.[index] ?? 1);
    return (
      <div
        data-layout-path={path.join(".")}
        className={`flex min-h-0 min-w-0 ${node.direction === "horizontal" ? "flex-row" : "flex-col"} ${hidden ? "hidden" : ""}`}
        style={{ flex: "1 1 0%", minWidth: 0, minHeight: 0 }}
      >
        {node.children.map((child, index) => {
          const childPath = [...path, index];
          const childIsFolded =
            child.type === "panel" && (folds[child.id] ?? "open") === "folded";
          return (
            <Fragment key={child.type === "panel" ? child.id : childPath.join(".")}>
              <div
                data-layout-child
                style={{
                  flex: containsMaximized && !nodeContains(child, maximizedId as Id)
                    ? "0 0 0px"
                    : containsMaximized
                      ? "1 1 0%"
                      : childIsFolded
                        ? node.direction === "horizontal"
                          ? "0 0 42px"
                          : "0 0 44px"
                        : `${sizes[index]} 1 0%`,
                  minWidth:
                    node.direction === "horizontal"
                    ? childIsFolded
                      ? 42
                      : 0
                    : undefined,
                  minHeight:
                    node.direction === "vertical"
                    ? childIsFolded
                      ? 44
                      : 0
                    : undefined,
                  ...(childIsFolded
                    ? node.direction === "horizontal"
                    ? { width: 42 }
                    : { height: 44 }
                    : {}),
                  overflow: "hidden",
                }}
                className="flex min-h-0 min-w-0"
              >
                <WorkspaceLayoutNodeView
                  {...{
                    node: child,
                    path: childPath,
                    parentDirection: node.direction,
                    panels,
                    folds,
                    maximizedId,
                    focusedPanelId,
                    draggedId,
                    dragOverTarget,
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
                    onResizeStart,
                  }}
                />
              </div>
              {!maximizedId && index < node.children.length - 1 && (
                <div
                  role="separator"
                  aria-orientation={node.direction === "horizontal" ? "vertical" : "horizontal"}
                  onPointerDown={(event) => onResizeStart(event, path, index, node.direction)}
                  className={`group relative z-10 flex shrink-0 items-center justify-center bg-transparent ${
                    node.direction === "horizontal"
                      ? "w-1.5 cursor-col-resize"
                      : "h-1.5 cursor-row-resize"
                  }`}
                >
                  <div
                    className={`rounded-full bg-[var(--rtw-accent,#602329)] transition-[background-color] group-hover:bg-[var(--rtw-accent,#602329)]/55 ${
                      node.direction === "horizontal" ? "h-8 w-[2.5px]" : "h-[2.5px] w-8"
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
  const isDropTarget = dragOverTarget?.panelId === node.id && draggedId !== node.id;
  const dropPosition = isDropTarget ? dragOverTarget.position : null;
  const verticalRail = folded && parentDirection === "horizontal";
  const style: CSSProperties = { flex: "1 1 0%", minWidth: 0, minHeight: 0 };
  const foldLabel = folded ? `Unfold ${panel.title}` : `Fold ${panel.title}`;
  const maximizeLabel = isMaximized ? `Restore ${panel.title}` : `Maximize ${panel.title}`;

  return (
    <section
      data-layout-path={path.join(".")}
      data-panel-id={node.id}
      tabIndex={-1}
      onMouseDown={() => onFocusPanel(node.id)}
      onFocusCapture={() => onFocusPanel(node.id)}
      onDragOver={(event) => onPanelDragOver(event, node.id)}
      onDragLeave={() => onPanelDragLeave(node.id)}
      onDrop={(event) => onPanelDrop(event, node.id)}
      style={style}
      className={`relative flex overflow-hidden rounded-[var(--rtw-radius-panel,0.75rem)] border border-[var(--rtw-border,#e7dfd8)] bg-[var(--rtw-surface,#fffdfb)] shadow-[var(--rtw-shadow-panel,0_1px_3px_rgba(54,34,27,0.07))] outline-none ${
        verticalRail ? "flex-col" : "min-h-0 flex-col"
      } ${
        isDropTarget
          ? "ring-1 ring-inset ring-[var(--rtw-accent,#602329)]/50"
          : focusedPanelId === node.id
            ? "ring-1 ring-inset ring-[var(--rtw-accent-ring-subtle,rgba(96,35,41,0.25))]"
            : ""
      }`}
    >
      {dropPosition && (
        <div
          className={`pointer-events-none absolute z-20 border-[var(--rtw-accent,#602329)] bg-[var(--rtw-accent-tint-strong,rgba(96,35,41,0.16))] ${
            dropPosition === "left"
              ? "inset-y-0 left-0 w-1/4 border-l-4"
              : dropPosition === "right"
                ? "inset-y-0 right-0 w-1/4 border-r-4"
                : dropPosition === "top"
                  ? "inset-x-0 top-0 h-1/2 border-b-2 border-dashed"
                  : "inset-x-0 bottom-0 h-1/2 border-t-2 border-dashed"
          }`}
        />
      )}
      <header
        draggable={!isMaximized}
        onDragStart={() => onDragStart(node.id)}
        onDragEnd={onDragEnd}
        onDoubleClick={() => onMaximize(node.id)}
        title="Double-click to maximize or restore · Drag to rearrange"
        className={`flex shrink-0 cursor-grab select-none items-center justify-between gap-2 bg-[var(--rtw-accent,#602329)] px-2.5 text-[var(--rtw-accent-foreground,#ffffff)] active:cursor-grabbing ${
          verticalRail
            ? "min-h-0 flex-1 flex-col py-2 [writing-mode:vertical-rl]"
            : "h-11 border-b border-white/10"
        }`}
      >
        <div className={`flex min-w-0 items-center gap-2 ${verticalRail ? "flex-col" : ""}`}>
          <span
            aria-hidden="true"
            className={`shrink-0 text-[var(--rtw-accent-foreground,#ffffff)]/85 ${
              verticalRail ? "rotate-90" : ""
            }`}
          >
            {panel.icon}
          </span>
          <h2 className={`truncate text-xs font-semibold tracking-wide ${verticalRail ? "[writing-mode:vertical-rl]" : ""}`}>
            {panel.title}
          </h2>
        </div>
        <div className={`flex shrink-0 items-center gap-0.5 ${verticalRail ? "flex-col" : ""}`}>
          {!isMaximized && (
            <TooltipSlot renderTooltip={renderTooltip} label={foldLabel} shortcut={["F"]}>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onToggleFold(node.id);
                }}
                aria-label={foldLabel}
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-white/80 hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
              >
                <span aria-hidden="true" className="text-sm leading-none">{folded ? "+" : "−"}</span>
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
              className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-white/80 hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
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
              className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-white/80 hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
            >
              {isMaximized ? <MinimizeIcon className="size-3.5" /> : <MaximizeIcon className="size-3.5" />}
            </button>
          </TooltipSlot>
        </div>
      </header>
      {!folded && (
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-auto">
          <div className="flex min-h-0 min-w-[160px] flex-1 flex-col">{panel.content}</div>
        </div>
      )}
    </section>
  );
}

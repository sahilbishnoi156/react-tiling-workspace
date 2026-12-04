import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { useIsDesktop } from "../hooks/useIsDesktop";
import type {
  DropPosition,
  FoldState,
  LayoutPreset,
  RenderTooltip,
  WorkspaceIcon,
  WorkspaceLayoutState,
  WorkspacePanelDef,
} from "../types";
import { hasOpenModal, isEditableTarget } from "../utils/dom";
import { MenuIcon, PlusIcon } from "./icons";
import {
  MobileBottomBar,
  type MobileBottomBarItem,
  type MobileBottomBarSubItem,
} from "./MobileBottomBar";
import { WorkspaceColumn } from "./WorkspaceColumn";
import { WorkspaceTopBar } from "./WorkspaceTopBar";

type DragOverTarget<Id extends string> =
  | { panelId: Id; position: DropPosition }
  | "topbar"
  | null;

type DragResizeState<Id extends string> =
  | {
      mode: "col";
      leftColId: Id;
      rightColId: Id;
      startX: number;
      startLeftPx: number;
      startRightPx: number;
    }
  | {
      mode: "row";
      topId: Id;
      bottomId: Id;
      startY: number;
      startTopPx: number;
      startBottomPx: number;
    };

const DEFAULT_STORAGE_KEY = "react-tiling-workspace.layout.v1";
const ROW_HEADER_PX = 44;
const ROW_FOLD_SNAP_THRESHOLD = 60;
const RAIL_SNAP_THRESHOLD = 56;
const RAIL_WIDTH_PX = 42;

function sanitizeColumns<Id extends string>(
  rawColumns: unknown,
  panelMap: Map<Id, WorkspacePanelDef<Id>>,
): Id[][] | null {
  if (!Array.isArray(rawColumns)) return null;
  const seen = new Set<Id>();
  const result: Id[][] = [];

  for (const col of rawColumns) {
    if (!Array.isArray(col)) continue;
    const validCol: Id[] = [];
    for (const id of col) {
      if (
        typeof id === "string" &&
        panelMap.has(id as Id) &&
        !seen.has(id as Id)
      ) {
        const panelId = id as Id;
        seen.add(panelId);
        validCol.push(panelId);
      }
    }
    if (validCol.length > 0) result.push(validCol);
  }
  return result;
}

function getDefaultState<Id extends string>(
  panelList: WorkspacePanelDef<Id>[],
  panelMap: Map<Id, WorkspacePanelDef<Id>>,
  defaultColumns?: Id[][],
): WorkspaceLayoutState<Id> {
  const custom = sanitizeColumns(defaultColumns, panelMap);
  let columns =
    custom && custom.length > 0
      ? custom
      : panelList.filter((p) => p.defaultOpen !== false).map((p) => [p.id]);
  if (columns.length === 0 && panelList.length > 0) {
    columns = [[panelList[0].id]];
  }
  return { columns, widths: {}, heights: {}, colFolds: {}, folds: {}, maximizedId: null };
}

function getColumnDropPosition(e: DragEvent): DropPosition {
  const rect = e.currentTarget.getBoundingClientRect();
  const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
  if (relX < 0.25) return "left";
  if (relX > 0.75) return "right";
  const relY = (e.clientY - rect.top) / Math.max(1, rect.height);
  return relY < 0.5 ? "top" : "bottom";
}

function WorkspaceBodySkeleton() {
  return (
    <div className="flex min-h-0 flex-1 gap-2 bg-[var(--rtw-bg,#f3eee9)] p-2" aria-busy="true">
      <div className="flex-1 animate-pulse rounded-[var(--rtw-radius-panel,0.75rem)] border border-[var(--rtw-border,#e7dfd8)] bg-[var(--rtw-surface,#fffdfb)]" />
      <div className="hidden flex-1 animate-pulse rounded-[var(--rtw-radius-panel,0.75rem)] border border-[var(--rtw-border,#e7dfd8)] bg-[var(--rtw-surface,#fffdfb)] lg:block" />
    </div>
  );
}

export type TilingWorkspaceProps<Id extends string = string> = {
  panels: WorkspacePanelDef<Id>[];
  defaultColumns?: Id[][];
  storageKey?: string | null;
  layout?: WorkspaceLayoutState<Id>;
  onLayoutChange?: (next: WorkspaceLayoutState<Id>) => void;
  embedded?: boolean;
  breakpointPx?: number;
  presets?: Record<number, LayoutPreset[]>;
  onSaveAsDefault?: (columns: Id[][]) => Promise<void> | void;
  renderTooltip?: RenderTooltip;
  renderTopBarActions?: (ctx: { openCount: number; layoutSignature: string }) => ReactNode;
  renderMobileTopBarActions?: (ctx: {
    openLayoutPicker: () => void;
    resetLayout: () => void;
  }) => ReactNode;
  renderLayoutFooterExtra?: (ctx: { close: () => void }) => ReactNode;
  mobileQuickActions?: MobileBottomBarSubItem[];
  mobileQuickActionLabel?: string;
  mobileQuickActionIcon?: WorkspaceIcon;
  renderMobileBottomBar?: (ctx: {
    panels: WorkspacePanelDef<Id>[];
    activePanel: WorkspacePanelDef<Id> | null;
    selectTab: (id: Id) => void;
  }) => ReactNode;
  className?: string;
};

export function TilingWorkspace<Id extends string = string>({
  panels,
  defaultColumns,
  storageKey = DEFAULT_STORAGE_KEY,
  layout: controlledLayout,
  onLayoutChange,
  embedded = false,
  breakpointPx = 1024,
  presets,
  onSaveAsDefault,
  renderTooltip,
  renderTopBarActions,
  renderMobileTopBarActions,
  renderLayoutFooterExtra,
  mobileQuickActions,
  mobileQuickActionLabel = "Quick Action",
  mobileQuickActionIcon = PlusIcon,
  renderMobileBottomBar,
  className,
}: TilingWorkspaceProps<Id>) {
  const panelMap = useMemo(() => new Map(panels.map((p) => [p.id, p])), [panels]);
  const defaultState = useMemo(
    () => getDefaultState(panels, panelMap, defaultColumns),
    [panels, panelMap, defaultColumns],
  );

  const [uncontrolledLayout, setUncontrolledLayout] = useState<WorkspaceLayoutState<Id>>(defaultState);
  const layout = controlledLayout ?? uncontrolledLayout;

  const [mobileTab, setMobileTab] = useState<Id | null>(
    defaultState.columns[0]?.[0] ?? panels[0]?.id ?? null,
  );
  const [focusedPanelId, setFocusedPanelId] = useState<Id | null>(
    defaultState.columns[0]?.[0] ?? panels[0]?.id ?? null,
  );
  const [draggedId, setDraggedId] = useState<Id | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<DragOverTarget<Id>>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragResizeRef = useRef<DragResizeState<Id> | null>(null);
  const isDesktop = useIsDesktop(breakpointPx);

  const persistLayout = useCallback(
    (next: WorkspaceLayoutState<Id>) => {
      if (!storageKey) return;
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
    },
    [storageKey],
  );

  const updateLayout = useCallback(
    (updater: WorkspaceLayoutState<Id> | ((prev: WorkspaceLayoutState<Id>) => WorkspaceLayoutState<Id>)) => {
      if (controlledLayout !== undefined) {
        const next = typeof updater === "function" ? updater(controlledLayout) : updater;
        persistLayout(next);
        onLayoutChange?.(next);
        return;
      }
      setUncontrolledLayout((prev) => {
        const next = typeof updater === "function" ? updater(prev) : updater;
        persistLayout(next);
        onLayoutChange?.(next);
        return next;
      });
    },
    [controlledLayout, onLayoutChange, persistLayout],
  );

  useEffect(() => {
    if (controlledLayout !== undefined || !storageKey) return;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<WorkspaceLayoutState<Id>>;
      const validColumns = sanitizeColumns(parsed.columns, panelMap);
      if (validColumns && validColumns.length > 0) {
        const openFlat = validColumns.flat();
        setUncontrolledLayout({
          columns: validColumns,
          widths: parsed.widths ?? {},
          heights: parsed.heights ?? {},
          colFolds: parsed.colFolds ?? {},
          folds: parsed.folds ?? {},
          maximizedId:
            parsed.maximizedId && openFlat.includes(parsed.maximizedId)
              ? parsed.maximizedId
              : null,
        });
        setMobileTab(openFlat[0] ?? null);
      }
    } catch {
      // Ignore invalid persisted layout
    }
  }, [controlledLayout, panelMap, storageKey]);

  useEffect(() => {
    function handlePointerMove(event: PointerEvent) {
      const drag = dragResizeRef.current;
      if (!drag) return;

      if (drag.mode === "col") {
        const delta = event.clientX - drag.startX;
        const totalPair = drag.startLeftPx + drag.startRightPx;
        const nextLeft = Math.max(
          RAIL_WIDTH_PX,
          Math.min(totalPair - RAIL_WIDTH_PX, drag.startLeftPx + delta),
        );
        const nextRight = totalPair - nextLeft;

        updateLayout((prev) => ({
          ...prev,
          colFolds: {
            ...prev.colFolds,
            [drag.leftColId]: nextLeft <= RAIL_SNAP_THRESHOLD ? ("folded" as FoldState) : "open",
            [drag.rightColId]: nextRight <= RAIL_SNAP_THRESHOLD ? ("folded" as FoldState) : "open",
          },
          widths: {
            ...prev.widths,
            ...(nextLeft > RAIL_SNAP_THRESHOLD ? { [drag.leftColId]: nextLeft } : {}),
            ...(nextRight > RAIL_SNAP_THRESHOLD ? { [drag.rightColId]: nextRight } : {}),
          },
        }));
      } else {
        const delta = event.clientY - drag.startY;
        const totalPair = drag.startTopPx + drag.startBottomPx;
        const nextTop = Math.max(
          ROW_HEADER_PX,
          Math.min(totalPair - ROW_HEADER_PX, drag.startTopPx + delta),
        );
        const nextBottom = totalPair - nextTop;

        updateLayout((prev) => ({
          ...prev,
          folds: {
            ...prev.folds,
            [drag.topId]: nextTop <= ROW_FOLD_SNAP_THRESHOLD ? ("folded" as FoldState) : "open",
            [drag.bottomId]: nextBottom <= ROW_FOLD_SNAP_THRESHOLD ? ("folded" as FoldState) : "open",
          },
          heights: {
            ...prev.heights,
            ...(nextTop > ROW_FOLD_SNAP_THRESHOLD ? { [drag.topId]: nextTop } : {}),
            ...(nextBottom > ROW_FOLD_SNAP_THRESHOLD ? { [drag.bottomId]: nextBottom } : {}),
          },
        }));
      }
    }

    function handlePointerUp() {
      if (!dragResizeRef.current) return;
      dragResizeRef.current = null;
      document.body.style.userSelect = "";
    }

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [updateLayout]);

  const handleHeaderDoubleClick = useCallback(
    (id: Id) => {
      updateLayout((prev) => {
        const col = prev.columns.find((c) => c.includes(id));
        const colId = col?.[0] ?? id;
        const nextWidths = { ...prev.widths };
        delete nextWidths[colId];

        if ((prev.colFolds[colId] ?? "open") === "folded") {
          return {
            ...prev,
            colFolds: { ...prev.colFolds, [colId]: "open" },
            widths: nextWidths,
          };
        }
        if ((prev.folds[id] ?? "open") === "folded") {
          const nextHeights = { ...prev.heights };
          if (col) {
            for (const pId of col) delete nextHeights[pId];
          }
          return {
            ...prev,
            folds: { ...prev.folds, [id]: "open" },
            widths: nextWidths,
            heights: nextHeights,
          };
        }
        if (prev.maximizedId === id) {
          return { ...prev, maximizedId: null, widths: nextWidths };
        }
        return {
          ...prev,
          maximizedId: id,
          colFolds: { ...prev.colFolds, [colId]: "open" },
          folds: { ...prev.folds, [id]: "open" },
        };
      });
    },
    [updateLayout],
  );

  const toggleFold = useCallback(
    (id: Id) => {
      updateLayout((prev) => {
        const col = prev.columns.find((c) => c.includes(id));
        if (col && col.length === 1) {
          const colId = col[0];
          return {
            ...prev,
            maximizedId: prev.maximizedId === id ? null : prev.maximizedId,
            colFolds: {
              ...prev.colFolds,
              [colId]: (prev.colFolds[colId] ?? "open") === "open" ? "folded" : "open",
            },
          };
        }
        const nextHeights = { ...prev.heights };
        if (col) {
          for (const pId of col) delete nextHeights[pId];
        }
        return {
          ...prev,
          maximizedId: prev.maximizedId === id ? null : prev.maximizedId,
          heights: nextHeights,
          folds: { ...prev.folds, [id]: (prev.folds[id] ?? "open") === "open" ? "folded" : "open" },
        };
      });
    },
    [updateLayout],
  );

  const minimizePanel = useCallback(
    (id: Id, clearMobileTab = false) => {
      updateLayout((prev) => {
        const nextWidths = { ...prev.widths };
        const nextHeights = { ...prev.heights };
        const nextColFolds = { ...prev.colFolds };
        delete nextHeights[id];

        const nextColumns = prev.columns
          .map((col) => {
            if (!col.includes(id)) return col;
            const remaining = col.filter((item) => item !== id);
            if (col[0] === id) {
              if (remaining[0]) {
                if (nextWidths[id] !== undefined) nextWidths[remaining[0]] = nextWidths[id];
                if (nextColFolds[id] !== undefined) nextColFolds[remaining[0]] = nextColFolds[id];
              }
              delete nextWidths[id];
              delete nextColFolds[id];
            }
            if (remaining.length === 1) {
              delete nextHeights[remaining[0]];
            }
            return remaining;
          })
          .filter((col) => col.length > 0);

        const openFlat = nextColumns.flat();
        if (clearMobileTab) {
          setMobileTab(null);
        } else if (mobileTab === id) {
          setMobileTab(openFlat[0] ?? null);
        }

        return {
          ...prev,
          columns: nextColumns,
          widths: nextWidths,
          heights: nextHeights,
          colFolds: nextColFolds,
          maximizedId: prev.maximizedId === id ? null : prev.maximizedId,
        };
      });
    },
    [mobileTab, updateLayout],
  );

  const restorePanel = useCallback(
    (id: Id) => {
      updateLayout((prev) => {
        const openFlat = prev.columns.flat();
        if (openFlat.includes(id)) return prev;
        setMobileTab(id);
        return {
          ...prev,
          columns: [...prev.columns, [id]],
          colFolds: { ...prev.colFolds, [id]: "open" },
          folds: { ...prev.folds, [id]: "open" },
        };
      });
    },
    [updateLayout],
  );

  const openFlatIds = layout.columns.flat();

  const handleSelectMobileTab = useCallback(
    (id: Id) => {
      if (!openFlatIds.includes(id)) {
        restorePanel(id);
      }
      setMobileTab(id);
    },
    [openFlatIds, restorePanel],
  );

  function applyLayoutPreset(rowsPerCol: number[]) {
    updateLayout((prev) => {
      const currentOpen = prev.columns.flat();
      const remainingPool = panels.map((p) => p.id).filter((id) => !currentOpen.includes(id));
      const totalRequested = rowsPerCol.reduce((sum, count) => sum + count, 0);
      const orderedIds = [...currentOpen, ...remainingPool].slice(0, totalRequested);

      const nextColumns: Id[][] = [];
      let cursor = 0;
      for (const rowCount of rowsPerCol) {
        const slice = orderedIds.slice(cursor, cursor + rowCount);
        if (slice.length > 0) nextColumns.push(slice);
        cursor += rowCount;
      }

      const firstId = nextColumns.flat()[0] ?? null;
      if (firstId) setMobileTab(firstId);

      return {
        columns: nextColumns,
        widths: {},
        heights: {},
        colFolds: {},
        folds: {},
        maximizedId: null,
      };
    });
  }

  function movePanel(sourceId: Id, targetId: Id, position: DropPosition) {
    if (sourceId === targetId) return;
    updateLayout((prev) => {
      const nextWidths = { ...prev.widths };
      const nextHeights = { ...prev.heights };
      const nextColFolds = { ...prev.colFolds };
      delete nextHeights[sourceId];

      const strippedColumns = prev.columns
        .map((col) => {
          if (!col.includes(sourceId)) return col;
          const remaining = col.filter((id) => id !== sourceId);
          if (col[0] === sourceId) {
            if (remaining[0]) {
              if (nextWidths[sourceId] !== undefined) nextWidths[remaining[0]] = nextWidths[sourceId];
              if (nextColFolds[sourceId] !== undefined) nextColFolds[remaining[0]] = nextColFolds[sourceId];
            }
            delete nextWidths[sourceId];
            delete nextColFolds[sourceId];
          }
          if (remaining.length === 1) {
            delete nextHeights[remaining[0]];
          }
          return remaining;
        })
        .filter((col) => col.length > 0);

      const targetColIdx = strippedColumns.findIndex((col) => col.includes(targetId));
      if (targetColIdx === -1) return prev;
      const targetRowIdx = strippedColumns[targetColIdx].indexOf(targetId);

      const nextColumns = strippedColumns.map((col) => [...col]);

      if (position === "left") {
        nextColumns.splice(targetColIdx, 0, [sourceId]);
        nextColFolds[sourceId] = "open";
      } else if (position === "right") {
        nextColumns.splice(targetColIdx + 1, 0, [sourceId]);
        nextColFolds[sourceId] = "open";
      } else {
        const col = nextColumns[targetColIdx];
        for (const id of col) delete nextHeights[id];
        const insertIdx = position === "top" ? targetRowIdx : targetRowIdx + 1;
        col.splice(insertIdx, 0, sourceId);
      }

      return {
        ...prev,
        columns: nextColumns,
        widths: nextWidths,
        heights: nextHeights,
        colFolds: nextColFolds,
        folds: { ...prev.folds, [sourceId]: "open" },
      };
    });
  }

  function handleColResizeStart(e: ReactPointerEvent, leftColId: Id, rightColId: Id) {
    const leftEl = containerRef.current?.querySelector(`[data-col-id="${leftColId}"]`) as HTMLElement | null;
    const rightEl = containerRef.current?.querySelector(`[data-col-id="${rightColId}"]`) as HTMLElement | null;
    if (!leftEl || !rightEl) return;
    dragResizeRef.current = {
      mode: "col",
      leftColId,
      rightColId,
      startX: e.clientX,
      startLeftPx: leftEl.getBoundingClientRect().width,
      startRightPx: rightEl.getBoundingClientRect().width,
    };
    document.body.style.userSelect = "none";
  }

  function handleRowResizeStart(e: ReactPointerEvent, topId: Id, bottomId: Id) {
    const topEl = containerRef.current?.querySelector(`[data-panel-id="${topId}"]`) as HTMLElement | null;
    const bottomEl = containerRef.current?.querySelector(`[data-panel-id="${bottomId}"]`) as HTMLElement | null;
    if (!topEl || !bottomEl) return;
    dragResizeRef.current = {
      mode: "row",
      topId,
      bottomId,
      startY: e.clientY,
      startTopPx: topEl.getBoundingClientRect().height,
      startBottomPx: bottomEl.getBoundingClientRect().height,
    };
    document.body.style.userSelect = "none";
  }

  const toggleMaximizeById = useCallback(
    (id: Id) => {
      updateLayout((prev) => {
        const col = prev.columns.find((c) => c.includes(id));
        const colId = col?.[0] ?? id;
        const nextWidths = { ...prev.widths };
        delete nextWidths[colId];
        if (prev.maximizedId === id) {
          return { ...prev, maximizedId: null, widths: nextWidths };
        }
        return {
          ...prev,
          maximizedId: id,
          colFolds: { ...prev.colFolds, [colId]: "open" },
          folds: { ...prev.folds, [id]: "open" },
        };
      });
    },
    [updateLayout],
  );

  const handleResetLayout = useCallback(() => {
    updateLayout(defaultState);
    const firstId = defaultState.columns.flat()[0] ?? null;
    if (firstId) setMobileTab(firstId);
  }, [defaultState, updateLayout]);

  useEffect(() => {
    function handleWorkspaceKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableTarget(event.target) || hasOpenModal()) return;

      const openFlat = layout.columns.flat();
      const key = event.key.toLowerCase();
      if (key >= "1" && key <= String(Math.min(9, panels.length))) {
        const targetPanel = panels[Number(key) - 1];
        if (!targetPanel) return;
        event.preventDefault();
        if (!openFlat.includes(targetPanel.id)) {
          restorePanel(targetPanel.id);
        } else {
          setMobileTab(targetPanel.id);
        }
        setFocusedPanelId(targetPanel.id);
        const el = containerRef.current?.querySelector(
          `[data-panel-id="${targetPanel.id}"]`,
        ) as HTMLElement | null;
        el?.focus({ preventScroll: true });
        return;
      }

      if (key === "r") {
        event.preventDefault();
        handleResetLayout();
        return;
      }

      const activeId =
        layout.maximizedId ??
        (focusedPanelId && openFlat.includes(focusedPanelId) ? focusedPanelId : openFlat[0]);
      if (!activeId) return;

      if (key === "f") {
        event.preventDefault();
        toggleFold(activeId);
      } else if (key === "m") {
        event.preventDefault();
        toggleMaximizeById(activeId);
      } else if (key === "x") {
        event.preventDefault();
        minimizePanel(activeId);
      }
    }

    window.addEventListener("keydown", handleWorkspaceKeyDown);
    return () => window.removeEventListener("keydown", handleWorkspaceKeyDown);
  }, [
    focusedPanelId,
    handleResetLayout,
    layout.columns,
    layout.maximizedId,
    minimizePanel,
    panels,
    restorePanel,
    toggleFold,
    toggleMaximizeById,
  ]);

  const activePanels = openFlatIds
    .map((id) => panelMap.get(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const minimizedPanels = panels.filter((p) => !openFlatIds.includes(p.id));
  const mobileOrderedPanels = [...activePanels, ...minimizedPanels];
  const currentMobilePanel =
    mobileTab && openFlatIds.includes(mobileTab) ? (panelMap.get(mobileTab) ?? null) : null;

  const layoutSignature = layout.columns.map((col) => col.length).join("-");

  const hasQuickActions = Boolean(mobileQuickActions && mobileQuickActions.length > 0);
  const topPanels = hasQuickActions ? mobileOrderedPanels.slice(0, 3) : mobileOrderedPanels.slice(0, 4);
  const morePanels = hasQuickActions ? mobileOrderedPanels.slice(3) : mobileOrderedPanels.slice(4);

  const toMobileTab = (p: WorkspacePanelDef<Id>): MobileBottomBarItem<string> => ({
    id: p.id,
    label: p.shortTitle ?? p.title,
    icon: p.icon,
    variant: "tab",
    onClick: () => handleSelectMobileTab(p.id),
  });

  const mobileNavItems: MobileBottomBarItem<string>[] = [
    ...(topPanels[0] ? [toMobileTab(topPanels[0])] : []),
    ...(topPanels[1] ? [toMobileTab(topPanels[1])] : []),
    ...(hasQuickActions
      ? [
          {
            id: "__quick_action__",
            label: mobileQuickActionLabel,
            icon: mobileQuickActionIcon,
            variant: "accent" as const,
            subItems: mobileQuickActions,
          },
        ]
      : []),
    ...(topPanels[2] ? [toMobileTab(topPanels[2])] : []),
    ...(!hasQuickActions && topPanels[3] ? [toMobileTab(topPanels[3])] : []),
    ...(morePanels.length > 0
      ? [
          {
            id: "__more__",
            label: "More",
            icon: MenuIcon,
            variant: "submenu" as const,
            active: Boolean(currentMobilePanel && morePanels.some((p) => p.id === currentMobilePanel.id)),
            subItems: morePanels.map((p) => ({
              id: p.id,
              label: p.shortTitle ?? p.title,
              icon: p.icon,
              active: currentMobilePanel?.id === p.id,
              onSelect: () => handleSelectMobileTab(p.id),
            })),
          },
        ]
      : []),
  ];

  const rootClassName =
    className ??
    (embedded
      ? "flex h-[480px] flex-col overflow-hidden rounded-2xl border border-[var(--rtw-border,#e7dfd8)] bg-[var(--rtw-bg,#f3eee9)] lg:h-auto lg:min-h-[420px] lg:flex-1"
      : "flex h-dvh flex-col overflow-hidden bg-[var(--rtw-bg,#f3eee9)]");

  return (
    <div className={rootClassName}>
      {isDesktop !== null && (
        <WorkspaceTopBar
          isDesktop={isDesktop}
          allPanels={panels}
          activePanels={activePanels}
          minimizedPanels={minimizedPanels}
          mobileActivePanel={currentMobilePanel}
          layoutSignature={layoutSignature}
          isDropActive={dragOverTarget === "topbar"}
          presets={presets}
          renderTooltip={renderTooltip}
          renderTopBarActions={renderTopBarActions}
          renderMobileTopBarActions={renderMobileTopBarActions}
          renderLayoutFooterExtra={renderLayoutFooterExtra}
          onDragOver={(e) => {
            if (!draggedId) return;
            e.preventDefault();
            setDragOverTarget("topbar");
          }}
          onDragLeave={() => {
            if (dragOverTarget === "topbar") setDragOverTarget(null);
          }}
          onDrop={(e) => {
            e.preventDefault();
            if (draggedId) minimizePanel(draggedId);
            setDraggedId(null);
            setDragOverTarget(null);
          }}
          onRestore={restorePanel}
          onCloseMobilePanel={(id) => minimizePanel(id, true)}
          onApplyLayout={applyLayoutPreset}
          onSaveAsDefault={
            onSaveAsDefault ? () => onSaveAsDefault(layout.columns) : undefined
          }
          onResetLayout={handleResetLayout}
        />
      )}

      {isDesktop === null ? (
        <WorkspaceBodySkeleton />
      ) : isDesktop ? (
        activePanels.length === 0 ? (
          <div className="m-4 flex flex-1 items-center justify-center rounded-[var(--rtw-radius-panel,0.75rem)] border border-dashed border-[var(--rtw-border-dashed,#d8cec7)] bg-[var(--rtw-surface,#fffdfb)] p-8 text-center">
            <p className="text-sm font-medium text-[var(--rtw-text-subtle,#71655f)]">
              Choose a panel from the top bar to restore it
            </p>
          </div>
        ) : (
          <div
            ref={containerRef}
            className="flex min-h-0 flex-1 overflow-x-auto overflow-y-hidden bg-[var(--rtw-bg,#f3eee9)] p-2"
          >
            {layout.columns.map((colIds, colIndex) => {
              const colPanels = colIds
                .map((id) => panelMap.get(id))
                .filter((p): p is NonNullable<typeof p> => Boolean(p));
              if (colPanels.length === 0) return null;

              const colId = colPanels[0].id;
              const nextColIds = layout.columns[colIndex + 1];
              const nextColFirstId = nextColIds?.[0];
              const nextColTitle = nextColIds
                ?.map((id) => panelMap.get(id)?.title)
                .filter(Boolean)
                .join(" & ");

              return (
                <WorkspaceColumn
                  key={colIds.join("-")}
                  panels={colPanels}
                  isLastColumn={colIndex === layout.columns.length - 1 && layout.columns.length > 1}
                  nextColumnFirstId={nextColFirstId}
                  nextColumnTitle={nextColTitle}
                  maximizedId={layout.maximizedId}
                  isColFolded={(layout.colFolds[colId] ?? "open") === "folded"}
                  folds={layout.folds}
                  savedWidth={layout.widths[colId]}
                  heights={layout.heights}
                  railWidthPx={RAIL_WIDTH_PX}
                  draggedId={draggedId}
                  dragOverTarget={
                    dragOverTarget && dragOverTarget !== "topbar" ? dragOverTarget : null
                  }
                  focusedPanelId={focusedPanelId ?? activePanels[0].id}
                  renderTooltip={renderTooltip}
                  onFocusPanel={(id) => setFocusedPanelId(id)}
                  onDragStart={(id) => setDraggedId(id)}
                  onDragEnd={() => {
                    setDraggedId(null);
                    setDragOverTarget(null);
                  }}
                  onPanelDragOver={(e, panelId) => {
                    if (!draggedId || draggedId === panelId) return;
                    e.preventDefault();
                    const position = getColumnDropPosition(e);
                    setDragOverTarget((prev) =>
                      prev &&
                      prev !== "topbar" &&
                      prev.panelId === panelId &&
                      prev.position === position
                        ? prev
                        : { panelId, position },
                    );
                  }}
                  onPanelDragLeave={(panelId) => {
                    if (
                      dragOverTarget &&
                      dragOverTarget !== "topbar" &&
                      dragOverTarget.panelId === panelId
                    ) {
                      setDragOverTarget(null);
                    }
                  }}
                  onPanelDrop={(e, panelId) => {
                    e.preventDefault();
                    const position = getColumnDropPosition(e);
                    if (draggedId) movePanel(draggedId, panelId, position);
                    setDraggedId(null);
                    setDragOverTarget(null);
                  }}
                  onHeaderDoubleClick={handleHeaderDoubleClick}
                  onToggleFold={toggleFold}
                  onMinimize={minimizePanel}
                  onColResizeStart={handleColResizeStart}
                  onRowResizeStart={handleRowResizeStart}
                />
              );
            })}
          </div>
        )
      ) : (
        <>
          {!currentMobilePanel ? (
            <div
              className={`flex flex-1 items-center justify-center rounded-[var(--rtw-radius-panel,0.75rem)] border border-dashed border-[var(--rtw-border-dashed,#d8cec7)] bg-[var(--rtw-surface,#fffdfb)] p-6 text-center ${
                embedded ? "m-3" : "m-3 mb-[68px]"
              }`}
            >
              <p className="text-sm font-medium text-[var(--rtw-text-subtle,#71655f)]">
                Choose a panel from below
              </p>
            </div>
          ) : (
            <div
              className={`flex-1 overflow-y-auto bg-[var(--rtw-surface,#fffdfb)] ${
                embedded ? "pb-0" : "pb-[60px]"
              }`}
            >
              {activePanels.map((panel) => (
                <div
                  key={panel.id}
                  className={currentMobilePanel.id === panel.id ? "h-full" : "hidden"}
                >
                  {panel.render()}
                </div>
              ))}
            </div>
          )}

          {renderMobileBottomBar ? (
            renderMobileBottomBar({
              panels: mobileOrderedPanels,
              activePanel: currentMobilePanel,
              selectTab: handleSelectMobileTab,
            })
          ) : embedded ? (
            <div className="flex shrink-0 items-center justify-around gap-1 border-t border-[var(--rtw-border,#e7dfd8)] bg-[var(--rtw-surface,#fffdfb)] px-2 py-1.5">
              {mobileOrderedPanels.map((p) => {
                const Icon = p.icon;
                const isActive = currentMobilePanel?.id === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectMobileTab(p.id)}
                    className={`flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-colors ${
                      isActive
                        ? "bg-[var(--rtw-accent,#602329)] text-[var(--rtw-accent-foreground,#ffffff)]"
                        : "text-[var(--rtw-text-subtle,#71655f)] hover:bg-[var(--rtw-surface-subtle,#f4efe9)]"
                    }`}
                  >
                    <Icon aria-hidden="true" className="size-3.5 shrink-0" />
                    <span className="truncate">{p.shortTitle ?? p.title}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <MobileBottomBar
              items={mobileNavItems}
              activeId={currentMobilePanel?.id ?? null}
              ariaLabel="Workspace navigation"
            />
          )}
        </>
      )}
    </div>
  );
}

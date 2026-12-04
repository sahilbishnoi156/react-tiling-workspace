import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
  type Ref,
  type ReactNode,
} from "react";
import { useIsDesktop } from "../hooks/useIsDesktop";
import type {
  DropPosition,
  LayoutPreset,
  RenderTooltip,
  WorkspaceLayoutNode,
  WorkspaceLayoutState,
  WorkspaceLayoutTemplate,
  WorkspaceCommands,
  WorkspacePanelDef,
} from "../types";
import {
  createHorizontalTree,
  getPanelIds,
  getSplitAtPath,
  insertBesidePanel,
  instantiateLayoutTemplate,
  layoutTreeSignature,
  MAX_WORKSPACE_SPLIT_DEPTH,
  removePanel,
  resizeSplitAtPath,
  splitDepth,
  validateLayoutTree,
} from "../layout";
import { hasOpenModal, isEditableTarget } from "../utils/dom";
import { MenuIcon, PlusIcon } from "./icons";
import {
  MobileBottomBar,
  type MobileBottomBarItem,
  type MobileBottomBarSubItem,
} from "./MobileBottomBar";
import { WorkspaceLayoutNodeView } from "./WorkspaceLayoutNode";
import { WorkspaceTopBar } from "./WorkspaceTopBar";

type DragOverTarget<Id extends string> =
  | { panelId: Id; position: DropPosition }
  | "topbar"
  | null;

type ResizeState = {
  path: number[];
  index: number;
  direction: "horizontal" | "vertical";
  startX: number;
  startY: number;
  startFirstPx: number;
  startSecondPx: number;
};

const DEFAULT_STORAGE_KEY = "react-tiling-workspace.layout.v2";
const FOLD_SNAP_THRESHOLD = 56;
const COLLAPSE_SNAP_THRESHOLD = 60;

function getDefaultState<Id extends string>(
  panelList: WorkspacePanelDef<Id>[],
  panelMap: Map<Id, WorkspacePanelDef<Id>>,
  defaultLayout?: WorkspaceLayoutNode<Id>,
): WorkspaceLayoutState<Id> {
  const knownIds = new Set(panelMap.keys());
  if (defaultLayout && !validateLayoutTree(defaultLayout, knownIds)) {
    throw new Error(
      `Invalid defaultLayout: expected a valid split tree with unique declared panel IDs and no more than ${MAX_WORKSPACE_SPLIT_DEPTH} split levels.`,
    );
  }
  const defaultIds = panelList.filter((panel) => panel.defaultOpen !== false).map((panel) => panel.id);
  const tree =
    defaultLayout ??
    createHorizontalTree(defaultIds.length > 0 ? defaultIds : panelList.slice(0, 1).map((p) => p.id));
  return { tree, folds: {}, maximizedId: null };
}

function getDropPosition(event: DragEvent): DropPosition {
  const rect = event.currentTarget.getBoundingClientRect();
  const relativeX = (event.clientX - rect.left) / Math.max(1, rect.width);
  if (relativeX < 0.25) return "left";
  if (relativeX > 0.75) return "right";
  const relativeY = (event.clientY - rect.top) / Math.max(1, rect.height);
  return relativeY < 0.5 ? "top" : "bottom";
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
  defaultLayout?: WorkspaceLayoutNode<Id>;
  storageKey?: string | null;
  layout?: WorkspaceLayoutState<Id>;
  onLayoutChange?: (next: WorkspaceLayoutState<Id>) => void;
  commandsRef?: Ref<WorkspaceCommands<Id>>;
  keyboardShortcuts?: boolean;
  embedded?: boolean;
  breakpointPx?: number;
  presets?: Record<number, LayoutPreset[]>;
  onSaveAsDefault?: (tree: WorkspaceLayoutNode<Id> | null) => Promise<void> | void;
  renderTooltip?: RenderTooltip;
  renderTopBarActions?: (ctx: { openCount: number; layoutSignature: string }) => ReactNode;
  renderLayoutFooterExtra?: (ctx: { close: () => void }) => ReactNode;
  mobileQuickActions?: MobileBottomBarSubItem[];
  mobileQuickActionLabel?: string;
  mobileQuickActionIcon?: ReactNode;
  renderMobileBottomBar?: (ctx: {
    panels: WorkspacePanelDef<Id>[];
    activePanel: WorkspacePanelDef<Id> | null;
    selectTab: (id: Id) => void;
  }) => ReactNode;
  className?: string;
};

export function TilingWorkspace<Id extends string = string>({
  panels,
  defaultLayout,
  storageKey = DEFAULT_STORAGE_KEY,
  layout: controlledLayout,
  onLayoutChange,
  commandsRef,
  keyboardShortcuts = true,
  embedded = false,
  breakpointPx = 1024,
  presets,
  onSaveAsDefault,
  renderTooltip,
  renderTopBarActions,
  renderLayoutFooterExtra,
  mobileQuickActions,
  mobileQuickActionLabel = "Quick Action",
  mobileQuickActionIcon = <PlusIcon />,
  renderMobileBottomBar,
  className,
}: TilingWorkspaceProps<Id>) {
  const panelMap = useMemo(() => new Map(panels.map((panel) => [panel.id, panel])), [panels]);
  const knownIds = useMemo(() => new Set(panelMap.keys()), [panelMap]);
  const defaultState = useMemo(
    () => getDefaultState(panels, panelMap, defaultLayout),
    [panels, panelMap, defaultLayout],
  );
  const [uncontrolledLayout, setUncontrolledLayout] = useState<WorkspaceLayoutState<Id>>(defaultState);
  const rawLayout = controlledLayout ?? uncontrolledLayout;
  const isInvalidTree = rawLayout.tree !== null && !validateLayoutTree(rawLayout.tree, knownIds);
  if (controlledLayout && isInvalidTree) {
    throw new Error(
      `Invalid controlled layout: expected a valid split tree with unique declared panel IDs and no more than ${MAX_WORKSPACE_SPLIT_DEPTH} split levels.`,
    );
  }
  const layout = isInvalidTree
    ? { ...rawLayout, tree: defaultState.tree, folds: {}, maximizedId: null }
    : rawLayout;
  const openIds = useMemo(() => getPanelIds(layout.tree), [layout.tree]);
  const [mobileTab, setMobileTab] = useState<Id | null>(openIds[0] ?? panels[0]?.id ?? null);
  const [focusedPanelId, setFocusedPanelId] = useState<Id | null>(openIds[0] ?? panels[0]?.id ?? null);
  const [draggedId, setDraggedId] = useState<Id | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<DragOverTarget<Id>>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const resizeRef = useRef<ResizeState | null>(null);
  const isDesktop = useIsDesktop(breakpointPx);

  const persistLayout = useCallback(
    (next: WorkspaceLayoutState<Id>) => {
      if (!storageKey) return;
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Storage can be unavailable in restricted browser contexts.
      }
    },
    [storageKey],
  );

  const updateLayout = useCallback(
    (
      updater:
        | WorkspaceLayoutState<Id>
        | ((previous: WorkspaceLayoutState<Id>) => WorkspaceLayoutState<Id>),
    ) => {
      const commit = (previous: WorkspaceLayoutState<Id>) => {
        const next = typeof updater === "function" ? updater(previous) : updater;
        if (next.tree && !validateLayoutTree(next.tree, knownIds)) return previous;
        persistLayout(next);
        onLayoutChange?.(next);
        return next;
      };
      if (controlledLayout !== undefined) {
        commit(layout);
      } else {
        setUncontrolledLayout(commit);
      }
    },
    [controlledLayout, knownIds, layout, onLayoutChange, persistLayout],
  );

  useEffect(() => {
    if (controlledLayout !== undefined || !storageKey) return;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<WorkspaceLayoutState<Id>>;
      if (parsed.tree === null || validateLayoutTree(parsed.tree, knownIds)) {
        const tree = parsed.tree ?? null;
        const ids = getPanelIds(tree);
        setUncontrolledLayout({
          tree,
          folds: parsed.folds ?? {},
          maximizedId: parsed.maximizedId && ids.includes(parsed.maximizedId) ? parsed.maximizedId : null,
        });
        setMobileTab(ids[0] ?? null);
      }
    } catch {
      // Ignore malformed persisted layouts.
    }
  }, [controlledLayout, knownIds, storageKey]);

  useEffect(() => {
    function handlePointerMove(event: PointerEvent) {
      const resize = resizeRef.current;
      if (!resize) return;
      const delta = resize.direction === "horizontal"
        ? event.clientX - resize.startX
        : event.clientY - resize.startY;
      const rawFirstSize = resize.startFirstPx + delta;
      const rawSecondSize = resize.startFirstPx + resize.startSecondPx - rawFirstSize;
      const firstSize = Math.max(42, rawFirstSize);
      const secondSize = Math.max(42, rawSecondSize);
      const snapThreshold =
        resize.direction === "horizontal" ? FOLD_SNAP_THRESHOLD : COLLAPSE_SNAP_THRESHOLD;
      updateLayout((previous) => ({
        ...previous,
        tree: previous.tree
          ? (() => {
              const split = getSplitAtPath(previous.tree!, resize.path);
              const first = split?.type === "split" ? split.children[resize.index] : null;
              const second = split?.type === "split" ? split.children[resize.index + 1] : null;
              const firstSnaps = first?.type === "panel" && rawFirstSize <= snapThreshold;
              const secondSnaps = second?.type === "panel" && rawSecondSize <= snapThreshold;
              if (firstSnaps || secondSnaps) return previous.tree;
              return resizeSplitAtPath(previous.tree!, resize.path, resize.index, firstSize, secondSize);
            })()
          : null,
        folds: previous.tree
          ? (() => {
              const split = getSplitAtPath(previous.tree!, resize.path);
              if (split?.type !== "split") return previous.folds;
              const first = split.children[resize.index];
              const second = split.children[resize.index + 1];
              const folds = { ...previous.folds };
              if (first?.type === "panel") {
                folds[first.id] = rawFirstSize <= snapThreshold ? "folded" : "open";
              }
              if (second?.type === "panel") {
                folds[second.id] = rawSecondSize <= snapThreshold ? "folded" : "open";
              }
              return folds;
            })()
          : previous.folds,
      }));
    }
    function handlePointerUp() {
      if (!resizeRef.current) return;
      resizeRef.current = null;
      document.body.style.userSelect = "";
    }
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [updateLayout]);

  const handleResizeStart = useCallback(
    (
      event: ReactPointerEvent,
      path: number[],
      index: number,
      direction: "horizontal" | "vertical",
    ) => {
      const split = containerRef.current?.querySelector<HTMLElement>(
        `[data-layout-path="${path.join(".")}"]`,
      );
      const childElements = split
        ? Array.from(split.children).filter(
            (element): element is HTMLElement =>
              element instanceof HTMLElement && element.hasAttribute("data-layout-child"),
          )
        : [];
      const first = childElements[index]?.getBoundingClientRect();
      const second = childElements[index + 1]?.getBoundingClientRect();
      if (!first || !second) return;
      resizeRef.current = {
        path,
        index,
        direction,
        startX: event.clientX,
        startY: event.clientY,
        startFirstPx: direction === "horizontal" ? first.width : first.height,
        startSecondPx: direction === "horizontal" ? second.width : second.height,
      };
      document.body.style.userSelect = "none";
    },
    [],
  );

  const toggleFold = useCallback((id: Id) => {
    updateLayout((previous) => ({
      ...previous,
      maximizedId: previous.maximizedId === id ? null : previous.maximizedId,
      folds: {
        ...previous.folds,
        [id]: (previous.folds[id] ?? "open") === "open" ? "folded" : "open",
      },
    }));
  }, [updateLayout]);

  const toggleMaximize = useCallback((id: Id) => {
    updateLayout((previous) => ({
      ...previous,
      maximizedId: previous.maximizedId === id ? null : id,
      folds: { ...previous.folds, [id]: "open" },
    }));
  }, [updateLayout]);

  const minimizePanel = useCallback(
    (id: Id, clearMobileTab = false) => {
      updateLayout((previous) => ({
        ...previous,
        tree: previous.tree ? removePanel(previous.tree, id) : null,
        maximizedId: previous.maximizedId === id ? null : previous.maximizedId,
      }));
      if (clearMobileTab || mobileTab === id) {
        const remaining = openIds.filter((panelId) => panelId !== id);
        setMobileTab(remaining[0] ?? null);
      }
    },
    [mobileTab, openIds, updateLayout],
  );

  const restorePanel = useCallback(
    (id: Id) => {
      if (openIds.includes(id)) return;
      updateLayout((previous) => {
        let tree = previous.tree;
        const leaf: WorkspaceLayoutNode<Id> = { type: "panel", id };
        if (!tree) {
          tree = leaf;
        } else if (tree.type === "split") {
          tree = { ...tree, children: [...tree.children, leaf], sizes: undefined };
        } else {
          tree = { type: "split", direction: "horizontal", children: [tree, leaf] };
        }
        return { ...previous, tree, folds: { ...previous.folds, [id]: "open" } };
      });
      setMobileTab(id);
    },
    [openIds, updateLayout],
  );

  const handleSelectMobileTab = useCallback(
    (id: Id) => {
      if (!openIds.includes(id)) restorePanel(id);
      setMobileTab(id);
    },
    [openIds, restorePanel],
  );

  const focusPanel = useCallback(
    (id: Id) => {
      if (!panelMap.has(id)) return;
      if (!openIds.includes(id)) restorePanel(id);
      setMobileTab(id);
      setFocusedPanelId(id);
      window.requestAnimationFrame(() => {
        const panelsInWorkspace = rootRef.current?.querySelectorAll<HTMLElement>("[data-panel-id]");
        const panelElement = Array.from(panelsInWorkspace ?? []).find(
          (element) => element.dataset.panelId === id,
        );
        panelElement?.focus({ preventScroll: true });
      });
    },
    [openIds, panelMap, restorePanel],
  );

  const applyLayoutPreset = useCallback(
    (template: WorkspaceLayoutTemplate) => {
      updateLayout((previous) => {
        const orderedIds = [...openIds, ...panels.map((panel) => panel.id).filter((id) => !openIds.includes(id))];
        const tree = instantiateLayoutTemplate(template, orderedIds);
        if (tree && !validateLayoutTree(tree, knownIds)) return previous;
        setMobileTab(getPanelIds(tree)[0] ?? null);
        return { tree, folds: {}, maximizedId: null };
      });
    },
    [knownIds, openIds, panels, updateLayout],
  );

  const movePanel = useCallback(
    (sourceId: Id, targetId: Id, position: DropPosition) => {
      if (sourceId === targetId || !layout.tree) return;
      const stripped = removePanel(layout.tree, sourceId);
      if (!stripped) {
        updateLayout((previous) => ({
          ...previous,
          tree: { type: "panel", id: sourceId },
        }));
        return;
      }
      const candidate = insertBesidePanel(stripped, targetId, sourceId, position);
      if (splitDepth(candidate) > 4 || !validateLayoutTree(candidate, knownIds)) return;
      updateLayout((previous) => ({
        ...previous,
        tree: candidate,
        maximizedId: null,
        folds: { ...previous.folds, [sourceId]: "open" },
      }));
    },
    [knownIds, layout.tree, updateLayout],
  );

  const handleResetLayout = useCallback(() => {
    updateLayout(defaultState);
    setMobileTab(getPanelIds(defaultState.tree)[0] ?? null);
  }, [defaultState, updateLayout]);

  const getFocusedPanelId = useCallback(
    () =>
      layout.maximizedId ??
      (focusedPanelId && openIds.includes(focusedPanelId) ? focusedPanelId : openIds[0] ?? null),
    [focusedPanelId, layout.maximizedId, openIds],
  );

  const commands = useMemo(
    () => ({
      focusPanel,
      getFocusedPanelId,
      toggleFold: (id?: Id) => {
        const targetId = id ?? getFocusedPanelId();
        if (targetId) toggleFold(targetId);
      },
      toggleMaximize: (id?: Id) => {
        const targetId = id ?? getFocusedPanelId();
        if (targetId) toggleMaximize(targetId);
      },
      minimizePanel: (id?: Id) => {
        const targetId = id ?? getFocusedPanelId();
        if (targetId) minimizePanel(targetId);
      },
      restorePanel,
      resetLayout: handleResetLayout,
    }),
    [
      focusPanel,
      getFocusedPanelId,
      handleResetLayout,
      minimizePanel,
      restorePanel,
      toggleFold,
      toggleMaximize,
    ],
  );

  useImperativeHandle(commandsRef, () => commands, [commands]);

  useEffect(() => {
    if (!keyboardShortcuts) return;
    function handleWorkspaceKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableTarget(event.target) || hasOpenModal()) return;
      const key = event.key.toLowerCase();
      if (key >= "1" && key <= String(Math.min(9, panels.length))) {
        const target = panels[Number(key) - 1];
        if (!target) return;
        event.preventDefault();
        focusPanel(target.id);
        return;
      }
      if (key === "r") {
        event.preventDefault();
        handleResetLayout();
        return;
      }
      const activeId =
        layout.maximizedId ??
        (focusedPanelId && openIds.includes(focusedPanelId) ? focusedPanelId : openIds[0]);
      if (!activeId) return;
      if (key === "f") {
        event.preventDefault();
        toggleFold(activeId);
      } else if (key === "m") {
        event.preventDefault();
        toggleMaximize(activeId);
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
    layout.maximizedId,
    minimizePanel,
    openIds,
    panels,
    keyboardShortcuts,
    focusPanel,
    restorePanel,
    toggleFold,
    toggleMaximize,
  ]);

  const activePanels = openIds
    .map((id) => panelMap.get(id))
    .filter((panel): panel is NonNullable<typeof panel> => Boolean(panel));
  const minimizedPanels = panels.filter((panel) => !openIds.includes(panel.id));
  const mobileOrderedPanels = [...activePanels, ...minimizedPanels];
  const currentMobilePanel =
    mobileTab && openIds.includes(mobileTab) ? (panelMap.get(mobileTab) ?? null) : null;
  const layoutSignature = layout.tree ? layoutTreeSignature(layout.tree) : "";

  const hasQuickActions = Boolean(mobileQuickActions && mobileQuickActions.length > 0);
  const topPanels = hasQuickActions ? mobileOrderedPanels.slice(0, 3) : mobileOrderedPanels.slice(0, 4);
  const morePanels = hasQuickActions ? mobileOrderedPanels.slice(3) : mobileOrderedPanels.slice(4);
  const toMobileTab = (panel: WorkspacePanelDef<Id>): MobileBottomBarItem<string> => ({
    id: panel.id,
    label: panel.shortTitle ?? panel.title,
    icon: panel.icon,
    variant: "tab",
    onClick: () => handleSelectMobileTab(panel.id),
  });
  const mobileNavItems: MobileBottomBarItem<string>[] = [
    ...(topPanels[0] ? [toMobileTab(topPanels[0])] : []),
    ...(topPanels[1] ? [toMobileTab(topPanels[1])] : []),
    ...(hasQuickActions
      ? [{
          id: "__quick_action__",
          label: mobileQuickActionLabel,
          icon: mobileQuickActionIcon,
          variant: "accent" as const,
          subItems: mobileQuickActions,
        }]
      : []),
    ...(topPanels[2] ? [toMobileTab(topPanels[2])] : []),
    ...(!hasQuickActions && topPanels[3] ? [toMobileTab(topPanels[3])] : []),
    ...(morePanels.length > 0
      ? [{
          id: "__more__",
          label: "More",
          icon: <MenuIcon />,
          variant: "submenu" as const,
          active: Boolean(currentMobilePanel && morePanels.some((panel) => panel.id === currentMobilePanel.id)),
          subItems: morePanels.map((panel) => ({
            id: panel.id,
            label: panel.shortTitle ?? panel.title,
            icon: panel.icon,
            active: currentMobilePanel?.id === panel.id,
            onSelect: () => handleSelectMobileTab(panel.id),
          })),
        }]
      : []),
  ];

  const rootClassName =
    className ??
    (embedded
      ? "flex h-[480px] flex-col overflow-hidden rounded-2xl border border-[var(--rtw-border,#e7dfd8)] bg-[var(--rtw-bg,#f3eee9)] lg:h-auto lg:min-h-[420px] lg:flex-1"
      : "flex h-dvh flex-col overflow-hidden bg-[var(--rtw-bg,#f3eee9)]");

  return (
    <div ref={rootRef} className={rootClassName}>
      {isDesktop && (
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
          renderLayoutFooterExtra={renderLayoutFooterExtra}
          onDragOver={(event) => {
            if (!draggedId) return;
            event.preventDefault();
            setDragOverTarget("topbar");
          }}
          onDragLeave={() => {
            if (dragOverTarget === "topbar") setDragOverTarget(null);
          }}
          onDrop={(event) => {
            event.preventDefault();
            if (draggedId) minimizePanel(draggedId);
            setDraggedId(null);
            setDragOverTarget(null);
          }}
          onRestore={restorePanel}
          onCloseMobilePanel={(id) => minimizePanel(id, true)}
          onApplyLayout={applyLayoutPreset}
          onSaveAsDefault={
            onSaveAsDefault ? () => onSaveAsDefault(layout.tree) : undefined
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
            className="flex min-h-0 flex-1 overflow-auto bg-[var(--rtw-bg,#f3eee9)] p-2"
          >
            {layout.tree && (
              <WorkspaceLayoutNodeView
                node={layout.tree}
                path={[]}
                parentDirection={null}
                panels={panelMap}
                folds={layout.folds}
                maximizedId={layout.maximizedId}
                focusedPanelId={focusedPanelId}
                draggedId={draggedId}
                dragOverTarget={dragOverTarget && dragOverTarget !== "topbar" ? dragOverTarget : null}
                renderTooltip={renderTooltip}
                onFocusPanel={setFocusedPanelId}
                onDragStart={setDraggedId}
                onDragEnd={() => {
                  setDraggedId(null);
                  setDragOverTarget(null);
                }}
                onPanelDragOver={(event, panelId) => {
                  if (!draggedId || draggedId === panelId) return;
                  event.preventDefault();
                  const position = getDropPosition(event);
                  setDragOverTarget((previous) =>
                    previous && previous !== "topbar" &&
                    previous.panelId === panelId && previous.position === position
                      ? previous
                      : { panelId, position },
                  );
                }}
                onPanelDragLeave={(panelId) => {
                  if (
                    dragOverTarget &&
                    dragOverTarget !== "topbar" &&
                    dragOverTarget.panelId === panelId
                  ) setDragOverTarget(null);
                }}
                onPanelDrop={(event, panelId) => {
                  event.preventDefault();
                  if (draggedId) movePanel(draggedId, panelId, getDropPosition(event));
                  setDraggedId(null);
                  setDragOverTarget(null);
                }}
                onToggleFold={toggleFold}
                onMaximize={toggleMaximize}
                onMinimize={minimizePanel}
                onResizeStart={handleResizeStart}
              />
            )}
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
            <div className={`flex-1 overflow-y-auto bg-[var(--rtw-surface,#fffdfb)] ${embedded ? "pb-0" : "pb-[60px]"}`}>
              {activePanels.map((panel) => (
                <div
                  key={panel.id}
                  data-panel-id={panel.id}
                  tabIndex={-1}
                  className={currentMobilePanel.id === panel.id ? "h-full" : "hidden"}
                >
                  {panel.content}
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
              {mobileOrderedPanels.map((panel) => {
                const isActive = currentMobilePanel?.id === panel.id;
                return (
                  <button
                    key={panel.id}
                    type="button"
                    onClick={() => handleSelectMobileTab(panel.id)}
                    className={`flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-colors ${
                      isActive
                        ? "bg-[var(--rtw-accent,#602329)] text-[var(--rtw-accent-foreground,#ffffff)]"
                        : "text-[var(--rtw-text-subtle,#71655f)] hover:bg-[var(--rtw-surface-subtle,#f4efe9)]"
                    }`}
                  >
                    <span aria-hidden="true" className="flex size-3.5 shrink-0 items-center justify-center">
                      {panel.icon}
                    </span>
                    <span className="truncate">{panel.shortTitle ?? panel.title}</span>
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

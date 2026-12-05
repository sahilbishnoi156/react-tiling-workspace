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
  computeKeyboardResizeStep,
  computeReadingTargetPx,
  computeResizeStep,
  createHorizontalTree,
  equalizeSplitAtPath,
  findPanelPath,
  growChildWeightsWithFallback,
  HORIZONTAL_FOLD_SNAP_PX,
  HORIZONTAL_MIN_OPEN_PX,
  getPanelIds,
  getSplitAtPath,
  instantiateLayoutTemplate,
  isNodeFolded,
  layoutTreeSignature,
  MAX_WORKSPACE_SPLIT_DEPTH,
  movePanelInTree,
  normalizeLayoutTree,
  removePanel,
  setSplitChildWeightsAtPath,
  VERTICAL_FOLD_SNAP_PX,
  VERTICAL_MIN_OPEN_PX,
  validateLayoutTree,
} from "../layout";
import { hasOpenModal, isEditableTarget } from "../utils/dom";
import { MenuIcon, PlusIcon } from "./icons";
import {
  MobileBottomBar,
  type MobileBottomBarItem,
  type MobileBottomBarSubItem,
} from "./MobileBottomBar";
import { type NearFoldTarget, WorkspaceLayoutNodeView } from "./WorkspaceLayoutNode";
import { WorkspaceTopBar } from "./WorkspaceTopBar";

type DragOverTarget<Id extends string> =
  | { panelId: Id; position: DropPosition }
  | "topbar"
  | "empty"
  | null;

type ResizeState = {
  path: number[];
  pathKey: string;
  index: number;
  direction: "horizontal" | "vertical";
  startX: number;
  startY: number;
  startFirstPx: number;
  startSecondPx: number;
};

const DEFAULT_STORAGE_KEY = "react-tiling-workspace.layout.v2";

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
  const defaultIds = panelList
    .filter((panel) => panel.defaultOpen !== false)
    .map((panel) => panel.id);
  const tree =
    defaultLayout ??
    createHorizontalTree(defaultIds.length > 0 ? defaultIds : panelList.slice(0, 1).map((p) => p.id));
  return { tree, folds: {}, maximizedId: null };
}

function getDropPosition(event: DragEvent): DropPosition {
  const rect = event.currentTarget.getBoundingClientRect();
  const relativeX = (event.clientX - rect.left) / Math.max(1, rect.width);
  if (relativeX < 0.28) return "left";
  if (relativeX > 0.72) return "right";
  const relativeY = (event.clientY - rect.top) / Math.max(1, rect.height);
  return relativeY < 0.5 ? "top" : "bottom";
}

function WorkspaceBodySkeleton() {
  return (
    <div className="flex min-h-0 flex-1 gap-2.5 bg-[var(--rtw-bg,#f1f4f9)] p-2.5" aria-busy="true">
      <div className="flex-1 animate-pulse rounded-[var(--rtw-radius-panel,0.875rem)] border border-[var(--rtw-border,#dfe5ef)] bg-[var(--rtw-surface,#ffffff)]" />
      <div className="hidden flex-1 animate-pulse rounded-[var(--rtw-radius-panel,0.875rem)] border border-[var(--rtw-border,#dfe5ef)] bg-[var(--rtw-surface,#ffffff)] lg:block" />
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
  mobileQuickActionLabel = "Actions",
  mobileQuickActionIcon = <PlusIcon />,
  renderMobileBottomBar,
  className,
}: TilingWorkspaceProps<Id>) {
  const panelMap = useMemo(() => new Map(panels.map((panel) => [panel.id, panel])), [panels]);
  const knownIdsKey = panels.map((panel) => panel.id).join("\0");
  const knownIds = useMemo(
    () => new Set(knownIdsKey ? (knownIdsKey.split("\0") as Id[]) : []),
    [knownIdsKey],
  );
  const knownIdsRef = useRef(knownIds);
  knownIdsRef.current = knownIds;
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
  const [isResizing, setIsResizing] = useState(false);
  const [activeDividerKey, setActiveDividerKey] = useState<string | null>(null);
  const [nearFoldTarget, setNearFoldTarget] = useState<NearFoldTarget>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const resizeRef = useRef<ResizeState | null>(null);
  const hydratedStorageKeyRef = useRef<string | null>(null);
  const latestLayoutRef = useRef<WorkspaceLayoutState<Id>>(layout);
  latestLayoutRef.current = layout;
  const onLayoutChangeRef = useRef(onLayoutChange);
  onLayoutChangeRef.current = onLayoutChange;
  const isControlled = controlledLayout !== undefined;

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
      options?: { skipPersist?: boolean },
    ) => {
      const previous = latestLayoutRef.current;
      const next = typeof updater === "function" ? updater(previous) : updater;
      if (next === previous) return;
      if (next.tree && !validateLayoutTree(next.tree, knownIdsRef.current)) return;
      latestLayoutRef.current = next;
      if (!isControlled) {
        setUncontrolledLayout(next);
      }
      if (!options?.skipPersist) {
        persistLayout(next);
      }
      onLayoutChangeRef.current?.(next);
    },
    [isControlled, persistLayout],
  );

  useEffect(() => {
    if (isControlled || !storageKey) return;
    if (hydratedStorageKeyRef.current === storageKey) return;
    hydratedStorageKeyRef.current = storageKey;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<WorkspaceLayoutState<Id>>;
      if (parsed.tree === null || validateLayoutTree(parsed.tree, knownIdsRef.current)) {
        const tree = parsed.tree ?? null;
        const ids = getPanelIds(tree);
        const restored: WorkspaceLayoutState<Id> = {
          tree,
          folds: parsed.folds ?? {},
          maximizedId: parsed.maximizedId && ids.includes(parsed.maximizedId) ? parsed.maximizedId : null,
        };
        latestLayoutRef.current = restored;
        setUncontrolledLayout(restored);
        setMobileTab(ids[0] ?? null);
      }
    } catch {
      // Ignore malformed persisted layouts.
    }
  }, [isControlled, storageKey]);

  useEffect(() => {
    function handlePointerMove(event: PointerEvent) {
      const resize = resizeRef.current;
      if (!resize) return;
      const deltaPx =
        resize.direction === "horizontal"
          ? event.clientX - resize.startX
          : event.clientY - resize.startY;

      let nextNearFold: NearFoldTarget = null;

      updateLayout(
        (previous) => {
          if (!previous.tree) return previous;
          const result = computeResizeStep({
            tree: previous.tree,
            folds: previous.folds,
            path: resize.path,
            index: resize.index,
            direction: resize.direction,
            startFirstPx: resize.startFirstPx,
            startSecondPx: resize.startSecondPx,
            deltaPx,
          });
          if (result.nearFoldSide) {
            nextNearFold = {
              pathKey: resize.pathKey,
              childIndex: result.nearFoldSide === "first" ? resize.index : resize.index + 1,
            };
          }
          if (result.tree === previous.tree && result.folds === previous.folds) {
            return previous;
          }
          return {
            ...previous,
            tree: result.tree,
            folds: result.folds,
          };
        },
        { skipPersist: true },
      );

      setNearFoldTarget((prev) => {
        if (!nextNearFold && !prev) return prev;
        if (
          nextNearFold &&
          prev &&
          nextNearFold.pathKey === prev.pathKey &&
          nextNearFold.childIndex === prev.childIndex
        ) {
          return prev;
        }
        return nextNearFold;
      });
    }

    function handlePointerUp() {
      if (!resizeRef.current) return;
      resizeRef.current = null;
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
      setIsResizing(false);
      setActiveDividerKey(null);
      setNearFoldTarget(null);
      persistLayout(latestLayoutRef.current);
    }

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [persistLayout, updateLayout]);

  const findOwnedElement = useCallback((selector: string): HTMLElement | null => {
    const root = rootRef.current;
    if (!root) return null;
    return (
      Array.from(root.querySelectorAll<HTMLElement>(selector)).find(
        (element) => element.closest('[data-rtw-root="true"]') === root,
      ) ?? null
    );
  }, []);

  const getSplitChildElements = useCallback(
    (splitPath: number[]): HTMLElement[] | null => {
      const splitElement = findOwnedElement(`[data-layout-path="${splitPath.join(".")}"]`);
      if (!splitElement) return null;
      return Array.from(splitElement.children).filter(
        (element): element is HTMLElement =>
          element instanceof HTMLElement && element.hasAttribute("data-layout-child"),
      );
    },
    [findOwnedElement],
  );

  const handleResizeStart = useCallback(
    (
      event: ReactPointerEvent,
      path: number[],
      index: number,
      direction: "horizontal" | "vertical",
    ) => {
      event.preventDefault();
      const pathKey = path.join(".");
      const childElements = getSplitChildElements(path) ?? [];
      const first = childElements[index]?.getBoundingClientRect();
      const second = childElements[index + 1]?.getBoundingClientRect();
      if (!first || !second) return;

      resizeRef.current = {
        path,
        pathKey,
        index,
        direction,
        startX: event.clientX,
        startY: event.clientY,
        startFirstPx: direction === "horizontal" ? first.width : first.height,
        startSecondPx: direction === "horizontal" ? second.width : second.height,
      };

      setIsResizing(true);
      setActiveDividerKey(`${pathKey}:${index}`);
      document.body.style.userSelect = "none";
      document.body.style.cursor = direction === "horizontal" ? "col-resize" : "row-resize";
    },
    [getSplitChildElements],
  );

  const handleRestoreCompactPanel = useCallback(
    (id: Id, panelPath: number[], direction: "horizontal" | "vertical") => {
      const minimumSizePx =
        direction === "horizontal" ? HORIZONTAL_MIN_OPEN_PX : VERTICAL_MIN_OPEN_PX;
      const snapFloorPx =
        (direction === "horizontal" ? HORIZONTAL_FOLD_SNAP_PX : VERTICAL_FOLD_SNAP_PX) + 4;
      const axis = direction === "horizontal" ? "width" : "height";
      const panelElement = findOwnedElement(`[data-layout-path="${panelPath.join(".")}"]`);
      if (!panelElement || panelElement.dataset.panelId !== id) return;

      const currentPanelSize = panelElement.getBoundingClientRect()[axis];
      if (currentPanelSize >= minimumSizePx + 4) return;

      updateLayout((previous) => {
        if (!previous.tree) return previous;

        for (let depth = panelPath.length - 1; depth >= 0; depth -= 1) {
          const splitPath = panelPath.slice(0, depth);
          const split = getSplitAtPath(previous.tree, splitPath);
          if (!split || split.type !== "split" || split.direction !== direction) continue;

          const targetIndex = panelPath[depth];
          const childElements = getSplitChildElements(splitPath);
          if (!childElements || childElements.length !== split.children.length || targetIndex === undefined) {
            continue;
          }

          const childSizes = childElements.map(
            (element) => element.getBoundingClientRect()[axis],
          );
          const foldedChildren = childElements.map(
            (element) => element.dataset.folded === "true",
          );
          const openTotalPx = childSizes.reduce(
            (sum, size, index) => sum + (foldedChildren[index] ? 0 : size),
            0,
          );
          const openCount = foldedChildren.filter((isFolded) => !isFolded).length;
          const readingTargetPx = computeReadingTargetPx(direction, openTotalPx, openCount);
          const weights = split.children.map((_, index) => split.sizes?.[index] ?? 1);
          // Scale the target child's desired reading width when restoring through an ancestor split
          // so the nested panel inside it also reaches reading size.
          const targetChildPx = childSizes[targetIndex] ?? currentPanelSize;
          const nestedRatio = Math.max(0.1, currentPanelSize / Math.max(1, targetChildPx));
          const desiredTargetPx = Math.max(
            readingTargetPx,
            Math.ceil(readingTargetPx / nestedRatio),
          );
          const nextWeights = growChildWeightsWithFallback(
            weights,
            childSizes,
            foldedChildren,
            targetIndex,
            desiredTargetPx,
            minimumSizePx,
            snapFloorPx,
          );
          if (!nextWeights) continue;

          return {
            ...previous,
            tree: setSplitChildWeightsAtPath(previous.tree, splitPath, nextWeights),
          };
        }

        return previous;
      });
    },
    [findOwnedElement, getSplitChildElements, updateLayout],
  );

  const handleEqualize = useCallback(
    (path: number[], index: number) => {
      updateLayout((previous) => {
        if (!previous.tree) return previous;
        return {
          ...previous,
          tree: equalizeSplitAtPath(previous.tree, path, index),
        };
      });
    },
    [updateLayout],
  );

  const handleKeyboardResize = useCallback(
    (
      path: number[],
      index: number,
      _direction: "horizontal" | "vertical",
      deltaRatio: number,
    ) => {
      updateLayout((previous) => {
        if (!previous.tree) return previous;
        const result = computeKeyboardResizeStep({
          tree: previous.tree,
          folds: previous.folds,
          path,
          index,
          deltaRatio,
        });
        if (result.tree === previous.tree && result.folds === previous.folds) {
          return previous;
        }
        return {
          ...previous,
          tree: result.tree,
          folds: result.folds,
        };
      });
    },
    [updateLayout],
  );

  const toggleFold = useCallback(
    (id: Id) => {
      updateLayout((previous) => {
        // A lone root panel has no split sibling to yield space to.
        if (!previous.tree || previous.tree.type === "panel") return previous;
        const wasFolded = (previous.folds[id] ?? "open") === "folded";
        const nextFolds: Partial<Record<Id, "open" | "folded">> = {
          ...previous.folds,
          [id]: wasFolded ? "open" : "folded",
        };
        let nextTree: WorkspaceLayoutNode<Id> = previous.tree;

        // If unfolding a panel whose weight was shrunk by snap-folding (either directly
        // or on a parent column/row), grow it straight to reading size so it doesn't
        // land in the intermediate compact state.
        if (wasFolded) {
          const panelPath = findPanelPath(previous.tree, id);
          if (panelPath) {
            const expectedSplitPx: { horizontal: number | null; vertical: number | null } = {
              horizontal: null,
              vertical: null,
            };

            for (let depth = 0; depth < panelPath.length; depth += 1) {
              const splitPath = panelPath.slice(0, depth);
              const split = getSplitAtPath(nextTree, splitPath);
              const targetIndex = panelPath[depth];
              if (!split || split.type !== "split" || targetIndex === undefined) continue;

              const targetChild = split.children[targetIndex];
              if (!targetChild) continue;
              const childUnfoldedNow =
                isNodeFolded(targetChild, previous.folds) &&
                !isNodeFolded(targetChild, nextFolds);
              const isLeafSplit = depth === panelPath.length - 1;
              if (!childUnfoldedNow && !isLeafSplit) continue;

              const axis = split.direction === "horizontal" ? "width" : "height";
              const childElements = getSplitChildElements(splitPath);
              if (!childElements || childElements.length !== split.children.length) continue;

              const domSizes = childElements.map(
                (element) => element.getBoundingClientRect()[axis],
              );
              const domTotal = domSizes.reduce((sum, s) => sum + s, 0);
              const expectedTotal = expectedSplitPx[split.direction];
              const scale =
                expectedTotal && expectedTotal > domTotal && domTotal > 0
                  ? expectedTotal / domTotal
                  : 1;
              const childSizes = domSizes.map((s) => s * scale);

              const stillFolded = split.children.map(
                (child, index) => index !== targetIndex && isNodeFolded(child, nextFolds),
              );
              const openAndTargetPx = childSizes.reduce(
                (sum, size, index) => sum + (stillFolded[index] ? 0 : size),
                0,
              );
              const weights = split.children.map((_, index) => split.sizes?.[index] ?? 1);
              const openAndTargetWeight = weights.reduce(
                (sum, weight, index) => sum + (stillFolded[index] ? 0 : weight),
                0,
              );
              if (openAndTargetPx <= 0 || openAndTargetWeight <= 0) continue;

              const projectedOpenPx =
                openAndTargetPx * (weights[targetIndex] / openAndTargetWeight);
              const minOpenPx =
                split.direction === "horizontal" ? HORIZONTAL_MIN_OPEN_PX : VERTICAL_MIN_OPEN_PX;
              const snapFloorPx =
                (split.direction === "horizontal"
                  ? HORIZONTAL_FOLD_SNAP_PX
                  : VERTICAL_FOLD_SNAP_PX) + 4;

              if (projectedOpenPx < minOpenPx + 24) {
                const openCount = stillFolded.filter((isFolded) => !isFolded).length;
                const readingTargetPx = computeReadingTargetPx(
                  split.direction,
                  openAndTargetPx,
                  openCount,
                );
                const nextWeights = growChildWeightsWithFallback(
                  weights,
                  childSizes,
                  stillFolded,
                  targetIndex,
                  readingTargetPx,
                  minOpenPx,
                  snapFloorPx,
                );

                if (nextWeights) {
                  nextTree = setSplitChildWeightsAtPath(nextTree, splitPath, nextWeights);
                  const nextOpenWeight = nextWeights.reduce(
                    (sum, weight, index) => sum + (stillFolded[index] ? 0 : weight),
                    0,
                  );
                  expectedSplitPx[split.direction] =
                    openAndTargetPx * (nextWeights[targetIndex] / Math.max(0.0001, nextOpenWeight));
                  continue;
                }
              }

              expectedSplitPx[split.direction] = projectedOpenPx;
            }
          }
        }

        return {
          ...previous,
          tree: nextTree,
          maximizedId: previous.maximizedId === id ? null : previous.maximizedId,
          folds: nextFolds,
        };
      });
    },
    [getSplitChildElements, updateLayout],
  );

  const toggleMaximize = useCallback(
    (id: Id) => {
      updateLayout((previous) => ({
        ...previous,
        maximizedId: previous.maximizedId === id ? null : id,
        folds: { ...previous.folds, [id]: "open" },
      }));
    },
    [updateLayout],
  );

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
      updateLayout((previous) => {
        const currentOpenIds = getPanelIds(previous.tree);
        if (currentOpenIds.includes(id)) return previous;
        let tree = previous.tree;
        const leaf: WorkspaceLayoutNode<Id> = { type: "panel", id };
        if (!tree) {
          tree = leaf;
        } else if (tree.type === "split" && tree.direction === "horizontal") {
          tree = normalizeLayoutTree({
            ...tree,
            children: [...tree.children, leaf],
            sizes: undefined,
          });
        } else {
          tree = normalizeLayoutTree({
            type: "split",
            direction: "horizontal",
            children: [tree, leaf],
          });
        }
        return { ...previous, tree, folds: { ...previous.folds, [id]: "open" } };
      });
      setMobileTab(id);
    },
    [updateLayout],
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
        const panelElement = findOwnedElement(`[data-panel-id="${id}"]`);
        panelElement?.focus({ preventScroll: true });
      });
    },
    [findOwnedElement, openIds, panelMap, restorePanel],
  );

  const applyLayoutPreset = useCallback(
    (template: WorkspaceLayoutTemplate) => {
      let nextFirstId: Id | null = null;
      updateLayout((previous) => {
        const currentOpenIds = getPanelIds(previous.tree);
        const orderedIds = [
          ...currentOpenIds,
          ...panels.map((panel) => panel.id).filter((id) => !currentOpenIds.includes(id)),
        ];
        const tree = instantiateLayoutTemplate(template, orderedIds);
        if (tree && !validateLayoutTree(tree, knownIds)) return previous;
        nextFirstId = getPanelIds(tree)[0] ?? null;
        return { tree, folds: {}, maximizedId: null };
      });
      setMobileTab(nextFirstId);
    },
    [knownIds, panels, updateLayout],
  );

  const movePanel = useCallback(
    (sourceId: Id, targetId: Id, position: DropPosition) => {
      if (sourceId === targetId) return;
      updateLayout((previous) => {
        const candidate = movePanelInTree(previous.tree, sourceId, targetId, position, knownIds);
        if (!candidate) return previous;
        return {
          ...previous,
          tree: candidate,
          maximizedId: null,
          folds: { ...previous.folds, [sourceId]: "open" },
        };
      });
    },
    [knownIds, updateLayout],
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
            icon: <MenuIcon />,
            variant: "submenu" as const,
            active: Boolean(
              currentMobilePanel && morePanels.some((panel) => panel.id === currentMobilePanel.id),
            ),
            subItems: morePanels.map((panel) => ({
              id: panel.id,
              label: panel.shortTitle ?? panel.title,
              icon: panel.icon,
              active: currentMobilePanel?.id === panel.id,
              onSelect: () => handleSelectMobileTab(panel.id),
            })),
          },
        ]
      : []),
  ];

  const rootClassName = className
    ? `flex flex-col overflow-hidden bg-[var(--rtw-bg,#f1f4f9)] ${className}`
    : embedded
      ? "flex h-[480px] flex-col overflow-hidden rounded-2xl border border-[var(--rtw-border,#dfe5ef)] bg-[var(--rtw-bg,#f1f4f9)] lg:h-auto lg:min-h-[420px] lg:flex-1"
      : "flex h-dvh flex-col overflow-hidden bg-[var(--rtw-bg,#f1f4f9)]";

  return (
    <div
      ref={rootRef}
      data-rtw-root="true"
      data-rtw-resizing={isResizing ? "true" : undefined}
      className={rootClassName}
    >
      {isDesktop !== null && (
        <WorkspaceTopBar
          isDesktop={isDesktop}
          allPanels={panels}
          activePanels={activePanels}
          minimizedPanels={minimizedPanels}
          mobileActivePanel={currentMobilePanel}
          layoutSignature={layoutSignature}
          isDropActive={dragOverTarget === "topbar"}
          isDraggingPanel={Boolean(draggedId && openIds.includes(draggedId))}
          presets={presets}
          renderTooltip={renderTooltip}
          renderTopBarActions={renderTopBarActions}
          renderLayoutFooterExtra={renderLayoutFooterExtra}
          onPanelDragStart={setDraggedId}
          onPanelDragEnd={() => {
            setDraggedId(null);
            setDragOverTarget(null);
          }}
          onDragOver={(event) => {
            if (!draggedId || !openIds.includes(draggedId)) return;
            event.preventDefault();
            setDragOverTarget("topbar");
          }}
          onDragLeave={(event) => {
            if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
            if (dragOverTarget === "topbar") setDragOverTarget(null);
          }}
          onDrop={(event) => {
            event.preventDefault();
            if (draggedId && openIds.includes(draggedId)) minimizePanel(draggedId);
            setDraggedId(null);
            setDragOverTarget(null);
          }}
          onRestore={restorePanel}
          onCloseMobilePanel={(id) => minimizePanel(id, true)}
          onApplyLayout={applyLayoutPreset}
          onSaveAsDefault={onSaveAsDefault ? () => onSaveAsDefault(layout.tree) : undefined}
          onResetLayout={handleResetLayout}
        />
      )}

      {isDesktop === null ? (
        <WorkspaceBodySkeleton />
      ) : isDesktop ? (
        activePanels.length === 0 ? (
          <div
            onDragOver={(event) => {
              if (!draggedId || openIds.includes(draggedId)) return;
              event.preventDefault();
              if (dragOverTarget !== "empty") setDragOverTarget("empty");
            }}
            onDragLeave={(event) => {
              if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
              if (dragOverTarget === "empty") setDragOverTarget(null);
            }}
            onDrop={(event) => {
              event.preventDefault();
              if (draggedId && !openIds.includes(draggedId)) restorePanel(draggedId);
              setDraggedId(null);
              setDragOverTarget(null);
            }}
            className={`m-4 flex min-h-0 flex-1 flex-col items-center justify-center gap-3 rounded-[var(--rtw-radius-panel,0.875rem)] border border-dashed p-8 text-center transition-colors ${
              dragOverTarget === "empty"
                ? "border-[var(--rtw-accent,#6366f1)] bg-[var(--rtw-surface-drop,rgba(99,102,241,0.08))]"
                : "border-[var(--rtw-border-dashed,#b9c5d6)] bg-[var(--rtw-surface,#ffffff)]"
            }`}
          >
            <p className="text-sm font-medium text-[var(--rtw-text-muted,#475569)]">
              {dragOverTarget === "empty"
                ? "Drop here to open panel"
                : "All panels are docked in the top bar"}
            </p>
            <button
              type="button"
              onClick={handleResetLayout}
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg bg-[var(--rtw-accent,#6366f1)] px-4 text-xs font-semibold text-[var(--rtw-accent-foreground,#ffffff)] transition-opacity hover:opacity-90"
            >
              Restore default layout
            </button>
          </div>
        ) : (
          <div
            ref={containerRef}
            className="flex min-h-0 flex-1 overflow-hidden bg-[var(--rtw-bg,#f1f4f9)] p-2.5"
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
                dragOverTarget={
                  dragOverTarget && dragOverTarget !== "topbar" && dragOverTarget !== "empty"
                    ? dragOverTarget
                    : null
                }
                activeDividerKey={activeDividerKey}
                nearFoldTarget={nearFoldTarget}
                renderTooltip={renderTooltip}
                onFocusPanel={setFocusedPanelId}
                onDragStart={setDraggedId}
                onDragEnd={() => {
                  setDraggedId(null);
                  setDragOverTarget(null);
                }}
                onPanelDragOver={(event, panelId) => {
                  if (!draggedId || draggedId === panelId) return;
                  const position = getDropPosition(event);
                  if (!movePanelInTree(layout.tree, draggedId, panelId, position, knownIds)) {
                    setDragOverTarget((previous) =>
                      previous &&
                      previous !== "topbar" &&
                      previous !== "empty" &&
                      previous.panelId === panelId
                        ? null
                        : previous,
                    );
                    return;
                  }
                  event.preventDefault();
                  setDragOverTarget((previous) =>
                    previous &&
                    previous !== "topbar" &&
                    previous !== "empty" &&
                    previous.panelId === panelId &&
                    previous.position === position
                      ? previous
                      : { panelId, position },
                  );
                }}
                onPanelDragLeave={(event, panelId) => {
                  if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
                  if (
                    dragOverTarget &&
                    dragOverTarget !== "topbar" &&
                    dragOverTarget !== "empty" &&
                    dragOverTarget.panelId === panelId
                  ) {
                    setDragOverTarget(null);
                  }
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
                onEqualize={handleEqualize}
                onKeyboardResize={handleKeyboardResize}
                onRestoreCompactPanel={handleRestoreCompactPanel}
              />
            )}
          </div>
        )
      ) : (
        <>
          {!currentMobilePanel ? (
            <div
              className={`flex flex-1 flex-col items-center justify-center gap-3 rounded-[var(--rtw-radius-panel,0.875rem)] border border-dashed border-[var(--rtw-border-dashed,#b9c5d6)] bg-[var(--rtw-surface,#ffffff)] p-6 text-center ${
                embedded ? "m-3" : "m-3 mb-[72px]"
              }`}
            >
              <p className="text-sm font-medium text-[var(--rtw-text-subtle,#64748b)]">
                Choose a panel from the bottom bar
              </p>
            </div>
          ) : (
            <div
              className={`flex-1 overflow-y-auto bg-[var(--rtw-surface,#ffffff)] ${
                embedded ? "pb-0" : "pb-[60px]"
              }`}
            >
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
            <div className="flex shrink-0 items-center justify-around gap-1 border-t border-[var(--rtw-border,#dfe5ef)] bg-[var(--rtw-surface,#ffffff)] px-2 py-1.5">
              {mobileOrderedPanels.map((panel) => {
                const isActive = currentMobilePanel?.id === panel.id;
                return (
                  <button
                    key={panel.id}
                    type="button"
                    onClick={() => handleSelectMobileTab(panel.id)}
                    className={`flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-colors ${
                      isActive
                        ? "bg-[var(--rtw-accent,#6366f1)] text-[var(--rtw-accent-foreground,#ffffff)]"
                        : "text-[var(--rtw-text-subtle,#64748b)] hover:bg-[var(--rtw-surface-subtle,#edf1f7)]"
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

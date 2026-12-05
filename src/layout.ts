import type {
  FoldState,
  WorkspaceLayoutNode,
  WorkspaceLayoutTemplate,
} from "./types";

export const MAX_WORKSPACE_SPLIT_DEPTH = 4;

export const HORIZONTAL_FOLD_SNAP_PX = 96;
export const VERTICAL_FOLD_SNAP_PX = 76;
export const HORIZONTAL_FOLDED_RAIL_PX = 46;
export const VERTICAL_FOLDED_BAR_PX = 44;
export const HORIZONTAL_UNFOLD_THRESHOLD_PX = 128;
export const VERTICAL_UNFOLD_THRESHOLD_PX = 104;
export const HORIZONTAL_MIN_OPEN_PX = 120;
export const VERTICAL_MIN_OPEN_PX = 92;
export const HORIZONTAL_READING_OPEN_PX = 320;
export const VERTICAL_READING_OPEN_PX = 220;
export const FOLD_APPROACH_MARGIN_PX = 38;

export function computeReadingTargetPx(
  direction: "horizontal" | "vertical",
  openTotalPx: number,
  openCount: number,
): number {
  const minOpenPx = direction === "horizontal" ? HORIZONTAL_MIN_OPEN_PX : VERTICAL_MIN_OPEN_PX;
  const preferredReadingPx =
    direction === "horizontal" ? HORIZONTAL_READING_OPEN_PX : VERTICAL_READING_OPEN_PX;
  const equalSharePx = Math.floor(openTotalPx / Math.max(1, openCount));
  return Math.max(minOpenPx + 24, Math.min(preferredReadingPx, equalSharePx));
}

export function findPanelPath<Id extends string>(
  node: WorkspaceLayoutNode<Id> | null | undefined,
  id: Id,
): number[] | null {
  if (!node) return null;
  if (node.type === "panel") return node.id === id ? [] : null;
  for (let i = 0; i < node.children.length; i += 1) {
    const subPath = findPanelPath(node.children[i], id);
    if (subPath !== null) return [i, ...subPath];
  }
  return null;
}

export function getResponsiveCompactAxis(
  widthPx: number,
  heightPx: number,
): "horizontal" | "vertical" | null {
  if (widthPx < HORIZONTAL_MIN_OPEN_PX) return "horizontal";
  if (heightPx < VERTICAL_MIN_OPEN_PX) return "vertical";
  return null;
}

export function getPanelIds<Id extends string>(
  tree: WorkspaceLayoutNode<Id> | null | undefined,
): Id[] {
  if (!tree) return [];
  if (tree.type === "panel") return [tree.id];
  return tree.children.flatMap((child) => getPanelIds(child));
}

export function isNodeFolded<Id extends string>(
  node: WorkspaceLayoutNode<Id>,
  folds: Partial<Record<Id, FoldState>>,
): boolean {
  if (node.type === "panel") {
    return (folds[node.id] ?? "open") === "folded";
  }
  return node.children.length > 0 && node.children.every((child) => isNodeFolded(child, folds));
}

export function setNodeFoldState<Id extends string>(
  node: WorkspaceLayoutNode<Id>,
  folds: Partial<Record<Id, FoldState>>,
  state: FoldState,
): Partial<Record<Id, FoldState>> {
  const ids = getPanelIds(node);
  if (ids.length === 0) return folds;
  let changed = false;
  for (const id of ids) {
    if ((folds[id] ?? "open") !== state) {
      changed = true;
      break;
    }
  }
  if (!changed) return folds;
  const next: Partial<Record<Id, FoldState>> = { ...folds };
  for (const id of ids) {
    next[id] = state;
  }
  return next;
}

export function normalizeLayoutTree<Id extends string>(
  node: WorkspaceLayoutNode<Id>,
): WorkspaceLayoutNode<Id> {
  if (node.type === "panel") return node;

  const rawSizes = node.children.map((_, index) => node.sizes?.[index] ?? 1);
  const nextChildren: WorkspaceLayoutNode<Id>[] = [];
  const nextSizes: number[] = [];
  let hasExplicitSizes = Boolean(node.sizes);

  for (let i = 0; i < node.children.length; i += 1) {
    const normalizedChild = normalizeLayoutTree(node.children[i]);
    const weight = rawSizes[i];

    if (normalizedChild.type === "split" && normalizedChild.direction === node.direction) {
      const childSizes = normalizedChild.children.map(
        (_, childIdx) => normalizedChild.sizes?.[childIdx] ?? 1,
      );
      const childTotal = childSizes.reduce((acc, value) => acc + value, 0) || 1;
      for (let j = 0; j < normalizedChild.children.length; j += 1) {
        nextChildren.push(normalizedChild.children[j]);
        nextSizes.push(weight * (childSizes[j] / childTotal));
      }
      if (normalizedChild.sizes) hasExplicitSizes = true;
    } else {
      nextChildren.push(normalizedChild);
      nextSizes.push(weight);
    }
  }

  if (nextChildren.length === 1) return nextChildren[0];
  return hasExplicitSizes
    ? { type: "split", direction: node.direction, children: nextChildren, sizes: nextSizes }
    : { type: "split", direction: node.direction, children: nextChildren };
}

export function validateLayoutTree<Id extends string>(
  value: unknown,
  knownIds: ReadonlySet<Id>,
): value is WorkspaceLayoutNode<Id> {
  const seen = new Set<Id>();
  function visit(node: unknown, splitDepthCount: number): boolean {
    if (!node || typeof node !== "object") return false;
    const candidate = node as Record<string, unknown>;
    if (candidate.type === "panel") {
      if (typeof candidate.id !== "string" || !knownIds.has(candidate.id as Id)) return false;
      const id = candidate.id as Id;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    }
    if (
      candidate.type !== "split" ||
      (candidate.direction !== "horizontal" && candidate.direction !== "vertical") ||
      !Array.isArray(candidate.children) ||
      candidate.children.length < 2 ||
      splitDepthCount >= MAX_WORKSPACE_SPLIT_DEPTH
    ) {
      return false;
    }
    if (
      candidate.sizes !== undefined &&
      (!Array.isArray(candidate.sizes) ||
        candidate.sizes.length !== candidate.children.length ||
        candidate.sizes.some(
          (size) => typeof size !== "number" || !Number.isFinite(size) || size <= 0,
        ))
    ) {
      return false;
    }
    return candidate.children.every((child) => visit(child, splitDepthCount + 1));
  }
  return visit(value, 0);
}

export function createHorizontalTree<Id extends string>(
  ids: Id[],
): WorkspaceLayoutNode<Id> | null {
  if (ids.length === 0) return null;
  const children = ids.map((id) => ({ type: "panel" as const, id }));
  return children.length === 1
    ? children[0]
    : { type: "split", direction: "horizontal", children };
}

export function instantiateLayoutTemplate<Id extends string>(
  template: WorkspaceLayoutTemplate,
  ids: Id[],
): WorkspaceLayoutNode<Id> | null {
  if (template.type === "panel") {
    const id = ids[template.index];
    return id === undefined ? null : { type: "panel", id };
  }
  const children = template.children
    .map((child) => instantiateLayoutTemplate(child, ids))
    .filter((child): child is WorkspaceLayoutNode<Id> => child !== null);
  if (children.length === 0) return null;
  if (children.length === 1) return children[0];
  return normalizeLayoutTree({ type: "split", direction: template.direction, children });
}

export function layoutTemplateSignature(template: WorkspaceLayoutTemplate): string {
  if (template.type === "panel") return "p";
  return `${template.direction === "horizontal" ? "h" : "v"}(${template.children
    .map(layoutTemplateSignature)
    .join(",")})`;
}

export function layoutTreeSignature<Id extends string>(
  tree: WorkspaceLayoutNode<Id>,
): string {
  if (tree.type === "panel") return "p";
  return `${tree.direction === "horizontal" ? "h" : "v"}(${tree.children
    .map(layoutTreeSignature)
    .join(",")})`;
}

export function removePanel<Id extends string>(
  node: WorkspaceLayoutNode<Id>,
  id: Id,
): WorkspaceLayoutNode<Id> | null {
  if (node.type === "panel") return node.id === id ? null : node;
  const nextChildren: WorkspaceLayoutNode<Id>[] = [];
  const nextSizes: number[] = [];
  for (let i = 0; i < node.children.length; i += 1) {
    const child = removePanel(node.children[i], id);
    if (child !== null) {
      nextChildren.push(child);
      nextSizes.push(node.sizes?.[i] ?? 1);
    }
  }
  if (nextChildren.length === 0) return null;
  if (nextChildren.length === 1) return nextChildren[0];
  return normalizeLayoutTree({
    ...node,
    children: nextChildren,
    sizes: node.sizes ? nextSizes : undefined,
  });
}

export function insertAtPanel<Id extends string>(
  node: WorkspaceLayoutNode<Id>,
  targetId: Id,
  inserted: WorkspaceLayoutNode<Id>,
): WorkspaceLayoutNode<Id> {
  if (node.type === "panel") {
    return node.id === targetId ? inserted : node;
  }
  return normalizeLayoutTree({
    ...node,
    children: node.children.map((child) => insertAtPanel(child, targetId, inserted)),
    sizes: node.sizes,
  });
}

export function insertBesidePanel<Id extends string>(
  node: WorkspaceLayoutNode<Id>,
  targetId: Id,
  sourceId: Id,
  position: "left" | "right" | "top" | "bottom",
): WorkspaceLayoutNode<Id> {
  if (node.type === "panel") {
    if (node.id !== targetId) return node;
    const source: WorkspaceLayoutNode<Id> = { type: "panel", id: sourceId };
    const horizontal = position === "left" || position === "right";
    const children =
      position === "left" || position === "top" ? [source, node] : [node, source];
    return {
      type: "split",
      direction: horizontal ? "horizontal" : "vertical",
      children,
    };
  }
  return normalizeLayoutTree({
    ...node,
    children: node.children.map((child) =>
      insertBesidePanel(child, targetId, sourceId, position),
    ),
    sizes: node.sizes,
  });
}

export function movePanelInTree<Id extends string>(
  tree: WorkspaceLayoutNode<Id> | null | undefined,
  sourceId: Id,
  targetId: Id,
  position: "left" | "right" | "top" | "bottom",
  knownIds: ReadonlySet<Id>,
): WorkspaceLayoutNode<Id> | null {
  if (!tree || sourceId === targetId) return null;
  const stripped = removePanel(tree, sourceId);
  if (!stripped) {
    return { type: "panel", id: sourceId };
  }
  const candidate = insertBesidePanel(stripped, targetId, sourceId, position);
  if (splitDepth(candidate) > MAX_WORKSPACE_SPLIT_DEPTH || !validateLayoutTree(candidate, knownIds)) {
    return null;
  }
  return candidate;
}

export function getSplitAtPath<Id extends string>(
  node: WorkspaceLayoutNode<Id>,
  path: number[],
): WorkspaceLayoutNode<Id> | null {
  let current = node;
  for (const index of path) {
    if (current.type !== "split" || !current.children[index]) return null;
    current = current.children[index];
  }
  return current;
}

export function resizeSplitAtPath<Id extends string>(
  node: WorkspaceLayoutNode<Id>,
  path: number[],
  index: number,
  firstSize: number,
  secondSize: number,
): WorkspaceLayoutNode<Id> {
  if (path.length === 0) {
    if (node.type !== "split") return node;
    const sizes = node.children.map((_, childIndex) => node.sizes?.[childIndex] ?? 1);
    if (index < 0 || index + 1 >= sizes.length) return node;
    const pairTotal = sizes[index] + sizes[index + 1];
    const measuredTotal = Math.max(1, firstSize + secondSize);
    sizes[index] = Math.max(0.05, pairTotal * (firstSize / measuredTotal));
    sizes[index + 1] = Math.max(0.05, pairTotal * (secondSize / measuredTotal));
    return { ...node, sizes };
  }
  if (node.type !== "split") return node;
  const [head, ...tail] = path;
  return {
    ...node,
    children: node.children.map((child, childIndex) =>
      childIndex === head
        ? resizeSplitAtPath(child, tail, index, firstSize, secondSize)
        : child,
    ),
  };
}

export function setSplitChildWeightsAtPath<Id extends string>(
  node: WorkspaceLayoutNode<Id>,
  path: number[],
  weights: readonly number[],
): WorkspaceLayoutNode<Id> {
  if (path.length === 0) {
    if (node.type !== "split" || weights.length !== node.children.length) return node;
    return { ...node, sizes: weights.map((weight) => Math.max(0.05, weight)) };
  }
  if (node.type !== "split") return node;
  const [head, ...tail] = path;
  return {
    ...node,
    children: node.children.map((child, childIndex) =>
      childIndex === head ? setSplitChildWeightsAtPath(child, tail, weights) : child,
    ),
  };
}

export function growSplitChildWeightsToMinimum(
  weights: readonly number[],
  sizesPx: readonly number[],
  foldedChildren: readonly boolean[],
  targetIndex: number,
  minimumTargetPx: number,
  minimumDonorPx = minimumTargetPx,
): number[] | null {
  if (
    weights.length !== sizesPx.length ||
    sizesPx.length !== foldedChildren.length ||
    targetIndex < 0 ||
    targetIndex >= sizesPx.length ||
    foldedChildren[targetIndex]
  ) {
    return null;
  }

  const neededPx = minimumTargetPx - sizesPx[targetIndex];
  if (neededPx <= 0) return null;

  const desiredSizes = [...sizesPx];
  const donors = sizesPx
    .map((size, index) => ({
      index,
      spare: !foldedChildren[index] && index !== targetIndex
        ? Math.max(0, size - minimumDonorPx)
        : 0,
    }))
    .filter((donor) => donor.spare > 0)
    .sort((a, b) => b.spare - a.spare);

  let remainingPx = neededPx;
  for (const donor of donors) {
    const contribution = Math.min(remainingPx, donor.spare);
    desiredSizes[donor.index] -= contribution;
    remainingPx -= contribution;
    if (remainingPx <= 0) break;
  }

  const transferredPx = neededPx - remainingPx;
  if (transferredPx <= 0) return null;
  desiredSizes[targetIndex] += transferredPx;

  const openWeightTotal = weights.reduce(
    (total, weight, index) => total + (foldedChildren[index] ? 0 : weight),
    0,
  );
  const openSizeTotal = sizesPx.reduce(
    (total, size, index) => total + (foldedChildren[index] ? 0 : size),
    0,
  );
  if (openWeightTotal <= 0 || openSizeTotal <= 0) return null;

  const weightPerPixel = openWeightTotal / openSizeTotal;
  return weights.map((weight, index) =>
    foldedChildren[index] ? weight : desiredSizes[index] * weightPerPixel,
  );
}

export function growChildWeightsWithFallback(
  weights: readonly number[],
  sizesPx: readonly number[],
  foldedChildren: readonly boolean[],
  targetIndex: number,
  desiredTargetPx: number,
  preferredDonorFloorPx: number,
  fallbackDonorFloorPx: number,
): number[] | null {
  return (
    growSplitChildWeightsToMinimum(
      weights,
      sizesPx,
      foldedChildren,
      targetIndex,
      desiredTargetPx,
      preferredDonorFloorPx,
    ) ??
    growSplitChildWeightsToMinimum(
      weights,
      sizesPx,
      foldedChildren,
      targetIndex,
      desiredTargetPx,
      fallbackDonorFloorPx,
    )
  );
}

export function equalizeSplitAtPath<Id extends string>(
  node: WorkspaceLayoutNode<Id>,
  path: number[],
  index: number,
): WorkspaceLayoutNode<Id> {
  if (path.length === 0) {
    if (node.type !== "split") return node;
    const sizes = node.children.map((_, childIndex) => node.sizes?.[childIndex] ?? 1);
    if (index < 0 || index + 1 >= sizes.length) return node;
    const avg = (sizes[index] + sizes[index + 1]) / 2;
    sizes[index] = avg;
    sizes[index + 1] = avg;
    return { ...node, sizes };
  }
  if (node.type !== "split") return node;
  const [head, ...tail] = path;
  return {
    ...node,
    children: node.children.map((child, childIndex) =>
      childIndex === head ? equalizeSplitAtPath(child, tail, index) : child,
    ),
  };
}

export function setSplitPairWeightsAtPath<Id extends string>(
  node: WorkspaceLayoutNode<Id>,
  path: number[],
  index: number,
  firstWeight: number,
  secondWeight: number,
): WorkspaceLayoutNode<Id> {
  if (path.length === 0) {
    if (node.type !== "split") return node;
    const sizes = node.children.map((_, childIndex) => node.sizes?.[childIndex] ?? 1);
    if (index < 0 || index + 1 >= sizes.length) return node;
    sizes[index] = Math.max(0.15, firstWeight);
    sizes[index + 1] = Math.max(0.15, secondWeight);
    return { ...node, sizes };
  }
  if (node.type !== "split") return node;
  const [head, ...tail] = path;
  return {
    ...node,
    children: node.children.map((child, childIndex) =>
      childIndex === head
        ? setSplitPairWeightsAtPath(child, tail, index, firstWeight, secondWeight)
        : child,
    ),
  };
}

export type ComputeResizeStepParams<Id extends string> = {
  tree: WorkspaceLayoutNode<Id>;
  folds: Partial<Record<Id, FoldState>>;
  path: number[];
  index: number;
  direction: "horizontal" | "vertical";
  startFirstPx: number;
  startSecondPx: number;
  deltaPx: number;
};

export type ComputeResizeStepResult<Id extends string> = {
  tree: WorkspaceLayoutNode<Id>;
  folds: Partial<Record<Id, FoldState>>;
  nearFoldSide: "first" | "second" | null;
  snappedSide: "first" | "second" | null;
};

/**
 * Computes the next split tree and fold map for a single divider drag frame.
 * Supports recursive subtrees (folding all panels inside a nested column/row),
 * hysteresis when dragging a folded panel back open, and preserves the fold-point
 * proportions so unaffected siblings do not jump when a panel folds.
 */
export function computeResizeStep<Id extends string>({
  tree,
  folds,
  path,
  index,
  direction,
  startFirstPx,
  startSecondPx,
  deltaPx,
}: ComputeResizeStepParams<Id>): ComputeResizeStepResult<Id> {
  const split = getSplitAtPath(tree, path);
  if (!split || split.type !== "split") {
    return { tree, folds, nearFoldSide: null, snappedSide: null };
  }
  const first = split.children[index];
  const second = split.children[index + 1];
  if (!first || !second) {
    return { tree, folds, nearFoldSide: null, snappedSide: null };
  }

  const snapThreshold =
    direction === "horizontal" ? HORIZONTAL_FOLD_SNAP_PX : VERTICAL_FOLD_SNAP_PX;
  const unfoldThreshold =
    direction === "horizontal" ? HORIZONTAL_UNFOLD_THRESHOLD_PX : VERTICAL_UNFOLD_THRESHOLD_PX;
  const minOpenPx = direction === "horizontal" ? HORIZONTAL_MIN_OPEN_PX : VERTICAL_MIN_OPEN_PX;

  const totalPx = Math.max(1, startFirstPx + startSecondPx);
  const rawFirstPx = startFirstPx + deltaPx;
  const rawSecondPx = totalPx - rawFirstPx;

  const firstFolded = isNodeFolded(first, folds);
  const secondFolded = isNodeFolded(second, folds);
  const pairFirstWeight = split.sizes?.[index] ?? 1;
  const pairSecondWeight = split.sizes?.[index + 1] ?? 1;
  const pairTotalWeight = pairFirstWeight + pairSecondWeight;
  const foldedSizePx =
    direction === "horizontal" ? HORIZONTAL_FOLDED_RAIL_PX : VERTICAL_FOLDED_BAR_PX;

  const foldChild = (side: "first" | "second"): ComputeResizeStepResult<Id> => {
    const foldedChild = side === "first" ? first : second;
    const nextFolds = setNodeFoldState(foldedChild, folds, "folded");
    const safeFirstPx = Math.max(0, Math.min(totalPx, rawFirstPx));
    const safeSecondPx = totalPx - safeFirstPx;
    const foldedWeight =
      pairTotalWeight * ((side === "first" ? safeFirstPx : safeSecondPx) / totalPx);
    const expandedNeighborWeight = pairTotalWeight * ((totalPx - foldedSizePx) / totalPx);

    return {
      tree: setSplitPairWeightsAtPath(
        tree,
        path,
        index,
        side === "first" ? foldedWeight : expandedNeighborWeight,
        side === "second" ? foldedWeight : expandedNeighborWeight,
      ),
      folds: nextFolds,
      nearFoldSide: null,
      snappedSide: side,
    };
  };

  // Check both sides before snapping either one: both siblings may be folded.
  const unfoldChild = (side: "first" | "second"): ComputeResizeStepResult<Id> => {
    const targetChild = side === "first" ? first : second;
    const nextFolds = setNodeFoldState(targetChild, folds, "open");
    if (firstFolded && secondFolded && pairTotalWeight < 1) {
      // Both siblings were previously snap-folded to tiny weights; give the newly
      // unfolded child a full unit weight while keeping the still-folded sibling small.
      const unfoldedWeight = Math.max(1, pairTotalWeight);
      const stillFoldedWeight = side === "first" ? pairSecondWeight : pairFirstWeight;
      return {
        tree: setSplitPairWeightsAtPath(
          tree,
          path,
          index,
          side === "first" ? unfoldedWeight : stillFoldedWeight,
          side === "second" ? unfoldedWeight : stillFoldedWeight,
        ),
        folds: nextFolds,
        nearFoldSide: null,
        snappedSide: null,
      };
    }
    const openTarget = Math.max(minOpenPx, side === "first" ? rawFirstPx : rawSecondPx);
    const openSibling = Math.max(minOpenPx, totalPx - openTarget);
    return {
      tree: resizeSplitAtPath(
        tree,
        path,
        index,
        side === "first" ? openTarget : openSibling,
        side === "second" ? openTarget : openSibling,
      ),
      folds: nextFolds,
      nearFoldSide: null,
      snappedSide: null,
    };
  };

  if (firstFolded && rawFirstPx >= unfoldThreshold) {
    return unfoldChild("first");
  }

  if (secondFolded && rawSecondPx >= unfoldThreshold) {
    return unfoldChild("second");
  }

  if (firstFolded) {
    return { tree, folds, nearFoldSide: null, snappedSide: "first" };
  }
  if (secondFolded) {
    return { tree, folds, nearFoldSide: null, snappedSide: "second" };
  }

  // Both children are open: check snap-fold thresholds (works for leaf panels AND nested splits!)
  if (rawFirstPx <= snapThreshold && totalPx > snapThreshold * 1.6) {
    return foldChild("first");
  }

  if (rawSecondPx <= snapThreshold && totalPx > snapThreshold * 1.6) {
    return foldChild("second");
  }

  // Normal live resize while open. When totalPx is too narrow for both children to
  // stay above snapThreshold + 4, scale the minimum clamp so resizing doesn't lock at 50/50.
  const minClampPx = Math.min(snapThreshold + 4, Math.max(1, Math.floor(totalPx * 0.25)));
  const clampedFirst = Math.max(minClampPx, Math.min(totalPx - minClampPx, rawFirstPx));
  const clampedSecond = Math.max(minClampPx, totalPx - clampedFirst);

  let nearFoldSide: "first" | "second" | null = null;
  if (totalPx > snapThreshold * 1.6) {
    if (rawFirstPx <= snapThreshold + FOLD_APPROACH_MARGIN_PX) {
      nearFoldSide = "first";
    } else if (rawSecondPx <= snapThreshold + FOLD_APPROACH_MARGIN_PX) {
      nearFoldSide = "second";
    }
  }

  return {
    tree: resizeSplitAtPath(tree, path, index, clampedFirst, clampedSecond),
    folds,
    nearFoldSide,
    snappedSide: null,
  };
}

export function computeKeyboardResizeStep<Id extends string>({
  tree,
  folds,
  path,
  index,
  deltaRatio,
}: {
  tree: WorkspaceLayoutNode<Id>;
  folds: Partial<Record<Id, FoldState>>;
  path: number[];
  index: number;
  deltaRatio: number;
}): { tree: WorkspaceLayoutNode<Id>; folds: Partial<Record<Id, FoldState>> } {
  const split = getSplitAtPath(tree, path);
  if (!split || split.type !== "split") return { tree, folds };
  const first = split.children[index];
  const second = split.children[index + 1];
  if (!first || !second) return { tree, folds };

  const firstFolded = isNodeFolded(first, folds);
  const secondFolded = isNodeFolded(second, folds);
  const sizes = split.children.map((_, i) => split.sizes?.[i] ?? 1);
  const firstWeight = sizes[index] ?? 1;
  const secondWeight = sizes[index + 1] ?? 1;
  const total = firstWeight + secondWeight;

  if (firstFolded) {
    if (deltaRatio <= 0) return { tree, folds };
    const nextFolds = setNodeFoldState(first, folds, "open");
    const nextFirst = Math.max(total * 0.25, firstWeight);
    const nextSecond = Math.max(0.15, secondFolded ? secondWeight : total - nextFirst);
    return {
      tree: setSplitPairWeightsAtPath(tree, path, index, nextFirst, nextSecond),
      folds: nextFolds,
    };
  }

  if (secondFolded) {
    if (deltaRatio >= 0) return { tree, folds };
    const nextFolds = setNodeFoldState(second, folds, "open");
    const nextSecond = Math.max(total * 0.25, secondWeight);
    const nextFirst = Math.max(0.15, total - nextSecond);
    return {
      tree: setSplitPairWeightsAtPath(tree, path, index, nextFirst, nextSecond),
      folds: nextFolds,
    };
  }

  const nextFirst = Math.max(total * 0.15, Math.min(total * 0.85, firstWeight + total * deltaRatio));
  const nextSecond = total - nextFirst;
  return {
    tree: resizeSplitAtPath(tree, path, index, nextFirst, nextSecond),
    folds,
  };
}

export function splitDepth<Id extends string>(node: WorkspaceLayoutNode<Id>): number {
  if (node.type === "panel") return 0;
  return 1 + Math.max(...node.children.map(splitDepth));
}

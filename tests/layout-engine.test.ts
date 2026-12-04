import assert from "node:assert/strict";
import test from "node:test";
import {
  computeResizeStep,
  equalizeSplitAtPath,
  HORIZONTAL_FOLD_SNAP_PX,
  HORIZONTAL_UNFOLD_THRESHOLD_PX,
  insertBesidePanel,
  isNodeFolded,
  normalizeLayoutTree,
  setNodeFoldState,
  splitDepth,
  VERTICAL_FOLD_SNAP_PX,
  VERTICAL_UNFOLD_THRESHOLD_PX,
} from "../src/layout.ts";
import type { WorkspaceLayoutNode } from "../src/types";

test("normalizeLayoutTree flattens nested same-direction splits and preserves proportional sizes", () => {
  const nested: WorkspaceLayoutNode<string> = {
    type: "split",
    direction: "horizontal",
    sizes: [1, 2],
    children: [
      { type: "panel", id: "a" },
      {
        type: "split",
        direction: "horizontal",
        sizes: [1, 3],
        children: [
          { type: "panel", id: "b" },
          { type: "panel", id: "c" },
        ],
      },
    ],
  };

  const normalized = normalizeLayoutTree(nested);
  assert.equal(normalized.type, "split");
  assert.equal(normalized.children.length, 3);
  assert.deepEqual(
    normalized.children.map((c) => (c.type === "panel" ? c.id : "")),
    ["a", "b", "c"],
  );
  assert.ok(normalized.sizes);
  assert.equal(normalized.sizes[0], 1);
  assert.equal(normalized.sizes[1], 0.5);
  assert.equal(normalized.sizes[2], 1.5);
});

test("insertBesidePanel normalizes same-direction splits so repeated drags do not bloat split depth", () => {
  let tree: WorkspaceLayoutNode<string> = {
    type: "split",
    direction: "horizontal",
    children: [
      { type: "panel", id: "a" },
      { type: "panel", id: "b" },
    ],
  };

  tree = insertBesidePanel(tree, "b", "c", "right");
  tree = insertBesidePanel(tree, "c", "d", "right");
  assert.equal(splitDepth(tree), 1);
  assert.equal(tree.type, "split");
  assert.equal(tree.children.length, 4);
});

test("isNodeFolded recursively reports folded state for nested splits", () => {
  const tree: WorkspaceLayoutNode<string> = {
    type: "split",
    direction: "vertical",
    children: [
      { type: "panel", id: "notes" },
      { type: "panel", id: "metrics" },
    ],
  };

  assert.equal(isNodeFolded(tree, { notes: "folded" }), false);
  assert.equal(isNodeFolded(tree, { notes: "folded", metrics: "folded" }), true);
  assert.deepEqual(setNodeFoldState(tree, {}, "folded"), {
    notes: "folded",
    metrics: "folded",
  });
});

test("computeResizeStep snap-folds a horizontal panel and preserves fold-point proportions", () => {
  const tree: WorkspaceLayoutNode<string> = {
    type: "split",
    direction: "horizontal",
    sizes: [1, 1],
    children: [
      { type: "panel", id: "tasks" },
      { type: "panel", id: "notes" },
    ],
  };

  const result = computeResizeStep({
    tree,
    folds: {},
    path: [],
    index: 0,
    direction: "horizontal",
    startFirstPx: 400,
    startSecondPx: 400,
    deltaPx: -(400 - (HORIZONTAL_FOLD_SNAP_PX - 10)),
  });

  assert.equal(result.snappedSide, "first");
  assert.equal(result.folds.tasks, "folded");
  assert.ok(result.tree.type === "split");
  assert.ok(result.tree.sizes);
  assert.ok(Math.abs(result.tree.sizes[0] - 0.215) < 1e-8);
  assert.ok(Math.abs(result.tree.sizes[1] - 1.885) < 1e-8);
});

test("computeResizeStep keeps the dragged-side neighbor enlarged when folding the middle panel", () => {
  const tree: WorkspaceLayoutNode<string> = {
    type: "split",
    direction: "horizontal",
    sizes: [1, 1, 1],
    children: [
      { type: "panel", id: "tasks" },
      { type: "panel", id: "notes" },
      { type: "panel", id: "activity" },
    ],
  };

  const result = computeResizeStep({
    tree,
    folds: {},
    path: [],
    index: 0,
    direction: "horizontal",
    startFirstPx: 387,
    startSecondPx: 387,
    deltaPx: 315,
  });

  assert.equal(result.snappedSide, "second");
  assert.equal(result.folds.notes, "folded");
  assert.ok(result.tree.type === "split");
  assert.ok(result.tree.sizes);
  assert.ok(result.tree.sizes[0] > result.tree.sizes[2]);
  assert.equal(result.tree.sizes[2], 1);
});

test("computeResizeStep keeps the left neighbor unchanged when folding the middle panel from its other side", () => {
  const tree: WorkspaceLayoutNode<string> = {
    type: "split",
    direction: "horizontal",
    sizes: [1, 1, 1],
    children: [
      { type: "panel", id: "tasks" },
      { type: "panel", id: "notes" },
      { type: "panel", id: "activity" },
    ],
  };

  const result = computeResizeStep({
    tree,
    folds: {},
    path: [],
    index: 1,
    direction: "horizontal",
    startFirstPx: 387,
    startSecondPx: 387,
    deltaPx: -315,
  });

  assert.equal(result.snappedSide, "first");
  assert.equal(result.folds.notes, "folded");
  assert.ok(result.tree.type === "split");
  assert.ok(result.tree.sizes);
  assert.equal(result.tree.sizes[0], 1);
  assert.ok(result.tree.sizes[2] > result.tree.sizes[0]);
});

test("computeResizeStep folds an entire nested split column when reduced below horizontal snap threshold", () => {
  const tree: WorkspaceLayoutNode<string> = {
    type: "split",
    direction: "horizontal",
    sizes: [1, 1, 1],
    children: [
      { type: "panel", id: "tasks" },
      {
        type: "split",
        direction: "vertical",
        children: [
          { type: "panel", id: "notes" },
          { type: "panel", id: "metrics" },
        ],
      },
      { type: "panel", id: "activity" },
    ],
  };

  const result = computeResizeStep({
    tree,
    folds: {},
    path: [],
    index: 0,
    direction: "horizontal",
    startFirstPx: 400,
    startSecondPx: 400,
    deltaPx: 400 - (HORIZONTAL_FOLD_SNAP_PX - 12),
  });

  assert.equal(result.snappedSide, "second");
  assert.equal(result.folds.notes, "folded");
  assert.equal(result.folds.metrics, "folded");
  assert.equal(result.folds.tasks, undefined);
});

test("computeResizeStep snap-folds and unfolds vertical panels with hysteresis", () => {
  const tree: WorkspaceLayoutNode<string> = {
    type: "split",
    direction: "vertical",
    sizes: [1, 1],
    children: [
      { type: "panel", id: "notes" },
      { type: "panel", id: "metrics" },
    ],
  };

  const folded = computeResizeStep({
    tree,
    folds: {},
    path: [],
    index: 0,
    direction: "vertical",
    startFirstPx: 300,
    startSecondPx: 300,
    deltaPx: -(300 - (VERTICAL_FOLD_SNAP_PX - 8)),
  });

  assert.equal(folded.snappedSide, "first");
  assert.equal(folded.folds.notes, "folded");

  const stillFolded = computeResizeStep({
    tree: folded.tree,
    folds: folded.folds,
    path: [],
    index: 0,
    direction: "vertical",
    startFirstPx: 44,
    startSecondPx: 556,
    deltaPx: 30,
  });
  assert.equal(stillFolded.folds.notes, "folded");

  const reopened = computeResizeStep({
    tree: folded.tree,
    folds: folded.folds,
    path: [],
    index: 0,
    direction: "vertical",
    startFirstPx: 44,
    startSecondPx: 556,
    deltaPx: VERTICAL_UNFOLD_THRESHOLD_PX,
  });
  assert.equal(reopened.folds.notes, "open");
  assert.equal(reopened.snappedSide, null);
});

test("computeResizeStep drags a folded horizontal panel back open past hysteresis", () => {
  const tree: WorkspaceLayoutNode<string> = {
    type: "split",
    direction: "horizontal",
    sizes: [1, 1],
    children: [
      { type: "panel", id: "tasks" },
      { type: "panel", id: "notes" },
    ],
  };

  const reopened = computeResizeStep({
    tree,
    folds: { tasks: "folded" },
    path: [],
    index: 0,
    direction: "horizontal",
    startFirstPx: 44,
    startSecondPx: 756,
    deltaPx: HORIZONTAL_UNFOLD_THRESHOLD_PX,
  });
  assert.equal(reopened.folds.tasks, "open");
});

test("computeResizeStep unfolds the second folded horizontal sibling", () => {
  const tree: WorkspaceLayoutNode<string> = {
    type: "split",
    direction: "horizontal",
    sizes: [1, 1, 1],
    children: [
      { type: "panel", id: "tasks" },
      { type: "panel", id: "notes" },
      { type: "panel", id: "activity" },
    ],
  };

  const reopened = computeResizeStep({
    tree,
    folds: { tasks: "folded", notes: "folded" },
    path: [],
    index: 0,
    direction: "horizontal",
    startFirstPx: 46,
    startSecondPx: 46,
    deltaPx: -HORIZONTAL_UNFOLD_THRESHOLD_PX,
  });

  assert.equal(reopened.folds.tasks, "folded");
  assert.equal(reopened.folds.notes, "open");
  assert.equal(reopened.snappedSide, null);
});

test("computeResizeStep unfolds the second folded vertical sibling", () => {
  const tree: WorkspaceLayoutNode<string> = {
    type: "split",
    direction: "vertical",
    sizes: [1, 1, 1],
    children: [
      { type: "panel", id: "notes" },
      { type: "panel", id: "metrics" },
      { type: "panel", id: "activity" },
    ],
  };

  const reopened = computeResizeStep({
    tree,
    folds: { notes: "folded", metrics: "folded" },
    path: [],
    index: 0,
    direction: "vertical",
    startFirstPx: 44,
    startSecondPx: 44,
    deltaPx: -VERTICAL_UNFOLD_THRESHOLD_PX,
  });

  assert.equal(reopened.folds.notes, "folded");
  assert.equal(reopened.folds.metrics, "open");
  assert.equal(reopened.snappedSide, null);
});

test("equalizeSplitAtPath splits adjacent pair weights 50/50", () => {
  const tree: WorkspaceLayoutNode<string> = {
    type: "split",
    direction: "horizontal",
    sizes: [0.4, 1.6, 1],
    children: [
      { type: "panel", id: "a" },
      { type: "panel", id: "b" },
      { type: "panel", id: "c" },
    ],
  };

  const equalized = equalizeSplitAtPath(tree, [], 0);
  assert.equal(equalized.type, "split");
  assert.deepEqual(equalized.sizes, [1, 1, 1]);
});

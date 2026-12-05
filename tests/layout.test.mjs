import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DEFAULT_WORKSPACE_SHORTCUTS, getPanelIds, validateLayoutTree } from "react-tiling-workspace/server";
import { DEFAULT_LAYOUT_PRESETS, LayoutPickerDialog } from "react-tiling-workspace";

function hasLongSingleAxisSplit(node) {
  if (node.type === "panel") return false;
  if (node.children.length > 5 && node.children.every((child) => child.type === "panel")) return true;
  return node.children.some(hasLongSingleAxisSplit);
}

function countTemplatePanels(node) {
  if (node.type === "panel") return 1;
  return node.children.reduce((count, child) => count + countTemplatePanels(child), 0);
}

test("validates nested layouts up to four split levels", () => {
  const knownIds = new Set(["panel-0", "panel-1", "panel-2", "panel-3", "panel-4"]);
  let tree = { type: "panel", id: "panel-0" };

  for (let depth = 1; depth <= 4; depth += 1) {
    tree = {
      type: "split",
      direction: depth % 2 === 0 ? "vertical" : "horizontal",
      children: [tree, { type: "panel", id: `panel-${depth}` }],
    };
  }

  assert.equal(validateLayoutTree(tree, knownIds), true);
  assert.deepEqual(getPanelIds(tree), ["panel-0", "panel-1", "panel-2", "panel-3", "panel-4"]);
});

test("rejects layouts deeper than four split levels", () => {
  const knownIds = new Set(Array.from({ length: 6 }, (_, index) => `panel-${index}`));
  let tree = { type: "panel", id: "panel-0" };

  for (let depth = 1; depth <= 5; depth += 1) {
    tree = {
      type: "split",
      direction: "horizontal",
      children: [tree, { type: "panel", id: `panel-${depth}` }],
    };
  }

  assert.equal(validateLayoutTree(tree, knownIds), false);
});

test("rejects duplicate, unknown, and malformed panel nodes", () => {
  const knownIds = new Set(["tasks", "notes"]);
  const duplicate = {
    type: "split",
    direction: "horizontal",
    children: [
      { type: "panel", id: "tasks" },
      { type: "panel", id: "tasks" },
    ],
  };

  assert.equal(validateLayoutTree(duplicate, knownIds), false);
  assert.equal(validateLayoutTree({ type: "panel", id: "missing" }, knownIds), false);
  assert.equal(
    validateLayoutTree(
      { type: "split", direction: "horizontal", children: [{ type: "panel", id: "tasks" }] },
      knownIds,
    ),
    false,
  );
});

test("publishes default shortcut metadata from the server-safe entry", () => {
  assert.deepEqual(
    DEFAULT_WORKSPACE_SHORTCUTS.map(({ id }) => id),
    ["focus-panel", "toggle-fold", "toggle-maximize", "minimize-panel", "reset-layout"],
  );
});

test("layouts for more than five panels avoid long single-axis splits", () => {
  for (const [countText, presets] of Object.entries(DEFAULT_LAYOUT_PRESETS)) {
    const count = Number(countText);
    if (count <= 5) continue;

    for (const preset of presets) {
      assert.equal(countTemplatePanels(preset.layout), count, `${preset.label} should place every panel`);
      assert.equal(hasLongSingleAxisSplit(preset.layout), false, `${preset.label} should not be a long strip`);
    }
  }
});

test("fallback layouts above seven panels use mixed grids rather than a single row or stack", () => {
  const markup = renderToStaticMarkup(
    createElement(LayoutPickerDialog, {
      currentOpenCount: 8,
      currentSignature: "",
      maxPanels: 8,
      open: true,
      onApplyLayout: () => {},
    }),
  );

  assert.match(markup, /3 \+ 3 \+ 2 Grid/);
  assert.match(markup, /4 \+ 4 Split/);
  assert.doesNotMatch(markup, /8 Columns|8 Stacked/);
});

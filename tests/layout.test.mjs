import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_WORKSPACE_SHORTCUTS, getPanelIds, validateLayoutTree } from "react-tiling-workspace/server";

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

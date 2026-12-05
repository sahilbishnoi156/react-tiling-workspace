import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WorkspaceColumn } from "../dist/index.mjs";
import type { WorkspaceLayoutNode, WorkspacePanelDef } from "../src/types.ts";

function makePanels(ids: string[]): Map<string, WorkspacePanelDef<string>> {
  return new Map(
    ids.map((id) => [
      id,
      {
        id,
        title: id,
        icon: createElement("span", null, id[0]),
        content: createElement("div", { "data-content-id": id }, id),
      },
    ]),
  );
}

const noop = () => {};

const baseHandlers = {
  onFocusPanel: noop,
  onDragStart: noop,
  onDragEnd: noop,
  onPanelDragOver: noop,
  onPanelDragLeave: noop,
  onPanelDrop: noop,
  onToggleFold: noop,
  onMaximize: noop,
  onMinimize: noop,
  onRestoreCompactPanel: noop,
  onResizeStart: noop,
};

test("transposes nested horizontal splits to vertical inside a collapsed horizontal rail", () => {
  const tree: WorkspaceLayoutNode<string> = {
    type: "split",
    direction: "horizontal",
    children: [
      { type: "panel", id: "primary" },
      {
        type: "split",
        direction: "vertical",
        children: [
          { type: "panel", id: "top" },
          {
            type: "split",
            direction: "horizontal",
            children: [
              { type: "panel", id: "left" },
              { type: "panel", id: "right" },
            ],
          },
        ],
      },
    ],
  };

  const html = renderToStaticMarkup(
    createElement(WorkspaceColumn, {
      ...baseHandlers,
      node: tree,
      path: [],
      parentDirection: null,
      panels: makePanels(["primary", "top", "left", "right"]),
      folds: { top: "folded", left: "folded", right: "folded" },
      maximizedId: null,
      focusedPanelId: "primary",
      draggedId: null,
      dragOverTarget: { panelId: "left", position: "top" },
    }),
  );

  assert.match(html, /data-layout-path="1"[^>]*data-render-direction="vertical"/);
  assert.match(html, /data-layout-path="1\.1"[^>]*data-render-direction="vertical"/);
  assert.match(html, /flex:2 1 0%/);
  assert.match(html, /data-drop-position="top"/);
});

test("transposes nested vertical splits to horizontal inside a collapsed vertical bar", () => {
  const tree: WorkspaceLayoutNode<string> = {
    type: "split",
    direction: "vertical",
    children: [
      { type: "panel", id: "primary" },
      {
        type: "split",
        direction: "horizontal",
        children: [
          { type: "panel", id: "left" },
          {
            type: "split",
            direction: "vertical",
            children: [
              { type: "panel", id: "upper" },
              { type: "panel", id: "lower" },
            ],
          },
        ],
      },
    ],
  };

  const html = renderToStaticMarkup(
    createElement(WorkspaceColumn, {
      ...baseHandlers,
      node: tree,
      path: [],
      parentDirection: null,
      panels: makePanels(["primary", "left", "upper", "lower"]),
      folds: { left: "folded", upper: "folded", lower: "folded" },
      maximizedId: null,
      focusedPanelId: "primary",
      draggedId: null,
      dragOverTarget: { panelId: "upper", position: "right" },
    }),
  );

  assert.match(html, /data-layout-path="1"[^>]*data-render-direction="horizontal"/);
  assert.match(html, /data-layout-path="1\.1"[^>]*data-render-direction="horizontal"/);
  assert.match(html, /flex:2 1 0%/);
  assert.match(html, /data-drop-position="right"/);
});

test("keeps non-maximized panel content mounted and hides fold button for lone root panel", () => {
  const splitTree: WorkspaceLayoutNode<string> = {
    type: "split",
    direction: "horizontal",
    children: [
      { type: "panel", id: "a" },
      { type: "panel", id: "b" },
    ],
  };

  const maximizedHtml = renderToStaticMarkup(
    createElement(WorkspaceColumn, {
      ...baseHandlers,
      node: splitTree,
      path: [],
      parentDirection: null,
      panels: makePanels(["a", "b"]),
      folds: {},
      maximizedId: "a",
      focusedPanelId: "a",
      draggedId: null,
      dragOverTarget: null,
    }),
  );

  assert.match(maximizedHtml, /data-content-id="a"/);
  assert.match(maximizedHtml, /data-content-id="b"/);

  const loneRootHtml = renderToStaticMarkup(
    createElement(WorkspaceColumn, {
      ...baseHandlers,
      node: { type: "panel", id: "a" },
      path: [],
      parentDirection: null,
      panels: makePanels(["a"]),
      folds: {},
      maximizedId: null,
      focusedPanelId: "a",
      draggedId: null,
      dragOverTarget: null,
    }),
  );

  assert.doesNotMatch(loneRootHtml, /aria-label="Fold a"/);
});

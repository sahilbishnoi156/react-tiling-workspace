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
        content: createElement("div", null, id),
      },
    ]),
  );
}

const noop = () => {};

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
      node: tree,
      path: [],
      parentDirection: null,
      panels: makePanels(["primary", "top", "left", "right"]),
      folds: { top: "folded", left: "folded", right: "folded" },
      maximizedId: null,
      focusedPanelId: "primary",
      draggedId: null,
      dragOverTarget: null,
      onFocusPanel: noop,
      onDragStart: noop,
      onDragEnd: noop,
      onPanelDragOver: noop,
      onPanelDragLeave: noop,
      onPanelDrop: noop,
      onToggleFold: noop,
      onMaximize: noop,
      onMinimize: noop,
      onResizeStart: noop,
    }),
  );

  // Outer branch at path "1" and its nested horizontal split at "1.1" both render vertically
  assert.match(html, /data-layout-path="1"[^>]*data-render-direction="vertical"/);
  assert.match(html, /data-layout-path="1\.1"[^>]*data-render-direction="vertical"/);
  // The nested split container gets flex: 2 1 0% so all 3 folded rails share height equally
  assert.match(html, /flex:2 1 0%/);
  // All folded panels render as vertical rails with compact container-query class
  const railMatches = html.match(/rtw-folded-rail /g) ?? [];
  assert.equal(railMatches.length, 3);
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
      node: tree,
      path: [],
      parentDirection: null,
      panels: makePanels(["primary", "left", "upper", "lower"]),
      folds: { left: "folded", upper: "folded", lower: "folded" },
      maximizedId: null,
      focusedPanelId: "primary",
      draggedId: null,
      dragOverTarget: null,
      onFocusPanel: noop,
      onDragStart: noop,
      onDragEnd: noop,
      onPanelDragOver: noop,
      onPanelDragLeave: noop,
      onPanelDrop: noop,
      onToggleFold: noop,
      onMaximize: noop,
      onMinimize: noop,
      onResizeStart: noop,
    }),
  );

  assert.match(html, /data-layout-path="1"[^>]*data-render-direction="horizontal"/);
  assert.match(html, /data-layout-path="1\.1"[^>]*data-render-direction="horizontal"/);
  assert.match(html, /flex:2 1 0%/);
  const barMatches = html.match(/rtw-folded-bar /g) ?? [];
  assert.equal(barMatches.length, 3);
});

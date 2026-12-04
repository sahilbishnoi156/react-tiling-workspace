import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import test from "node:test";
import { TilingWorkspace } from "react-tiling-workspace";
import { LayoutPickerDialog } from "react-tiling-workspace/layout-picker";
import { MobileBottomBar } from "react-tiling-workspace/mobile";
import { WorkspaceTopBar } from "react-tiling-workspace/topbar";

const require = createRequire(import.meta.url);

test("resolves standalone optional UI entry points", () => {
  assert.equal(typeof TilingWorkspace, "function");
  assert.equal(typeof LayoutPickerDialog, "function");
  assert.equal(typeof MobileBottomBar, "function");
  assert.equal(typeof WorkspaceTopBar, "function");
});

test("marks the main ESM entry as a client module", () => {
  const entry = readFileSync(new URL("../dist/index.mjs", import.meta.url), "utf8");
  assert.match(entry, /^"use client";/);
});

test("resolves CommonJS server and UI entry points", () => {
  const client = require("react-tiling-workspace");
  const server = require("react-tiling-workspace/server");
  const mobile = require("react-tiling-workspace/mobile");

  assert.equal(typeof client.TilingWorkspace, "function");
  assert.equal(typeof server.validateLayoutTree, "function");
  assert.equal(typeof mobile.MobileBottomBar, "function");
});

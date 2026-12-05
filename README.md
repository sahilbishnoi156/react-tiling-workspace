# react-tiling-workspace

A standalone, Tailwind-friendly React tiling workspace with a recursive, draggable/resizable split tree, layout presets, CSS variable theming, and a GPU-composited SVG liquid-morphing mobile bottom bar.

## Features

- **Recursive Drag & Drop Tiling**: Drag panel headers to any edge to create nested horizontal (side-by-side) or vertical (stacked) splits. Drag to the top bar to minimize.
- **Resizable, Foldable Splits**: Resize split siblings, fold panels, maximize and restore panels. When a panel snaps closed, unaffected siblings keep their size while the open neighbor absorbs the freed space. Panels switch to a compact, clickable rail or bar when their available width or height is too small to use comfortably; titles and actions remain visible where space permits, and clicking restores reading size by borrowing from the sibling with the most spare room. Layout trees are limited to four split levels.
- **Layout Picker Dialog**: Built-in preset arrangements (1–7 panels) with `onSaveAsDefault` and custom footer slots.
- **Keyboard Shortcuts**: `1–9` focus/restore panels, `F` fold, `M` maximize/restore, `X` minimize, `R` reset layout.
- **Liquid-Morphing Mobile Bottom Bar**: Responsive `<1024px` navigation with a sliding active indicator and SVG-filleted floating submenu pill (`prefers-reduced-motion` aware).
- **Zero Runtime Dependencies**: Only `react` and `react-dom` peer dependencies; inline SVG icons and `--rtw-*` CSS custom properties.

## Installation

```bash
npm install react-tiling-workspace
```

Import the default theme variables once in your app CSS:

```css
@import "react-tiling-workspace/theme.css";
```

## Quick Start

```tsx
import { TilingWorkspace, type WorkspacePanelDef } from "react-tiling-workspace";

const panels: WorkspacePanelDef[] = [
  { id: "tasks", title: "Tasks", icon: <TasksIcon />, content: <Tasks /> },
  { id: "notes", title: "Notes", icon: <NotesIcon />, content: <Notes /> },
  { id: "activity", title: "Activity", icon: <ActivityIcon />, content: <Activity /> },
];

export function App() {
  return (
    <TilingWorkspace
      panels={panels}
      defaultLayout={{
        type: "split",
        direction: "horizontal",
        children: [
          { type: "panel", id: "tasks" },
          {
            type: "split",
            direction: "vertical",
            children: [
              { type: "panel", id: "notes" },
              { type: "panel", id: "activity" },
            ],
          },
        ],
      }}
    />
  );
}
```

Each split must contain at least two children. Panel IDs must be unique and refer to declared panels; trees deeper than four split nodes on any root-to-panel path are rejected. Controlled layouts use `WorkspaceLayoutState` with the same recursive node under `tree`, alongside panel `folds` and `maximizedId`. `LayoutPreset.layout` uses the same split shape, with panel leaves expressed as zero-based `{ type: "panel", index }` positions in the active panel order.

## Layout Persistence

Uncontrolled layouts are saved to `localStorage` under `react-tiling-workspace.layout.v2` by default. Pass a custom `storageKey` to isolate workspaces, or `storageKey={null}` to disable persistence. Persisted trees are validated against the current panel IDs and depth limit before being restored. For controlled state, pass `layout` and update it from `onLayoutChange`.

## Next.js App Router

The main entry is a Client Component because the workspace uses interaction, browser storage, and event handlers. Server Components can still provide panel content and icons as React element slots:

```tsx
// app/workspace/page.tsx — Server Component
import { TilingWorkspace, type WorkspacePanelDef } from "react-tiling-workspace";
import { TasksView } from "./TasksView";
import { TasksIcon } from "./TasksIcon";

const panels: WorkspacePanelDef[] = [
  { id: "tasks", title: "Tasks", icon: <TasksIcon />, content: <TasksView /> },
];

export default function WorkspacePage() {
  return <TilingWorkspace panels={panels} />;
}
```

Keep callback props (for example `onSaveAsDefault` and mobile action handlers) inside a Client Component. For server-safe layout helpers and shortcut metadata without importing the interactive UI, use `react-tiling-workspace/server`; shortcut metadata is also available from `react-tiling-workspace/shortcuts`.

Optional UI pieces have their own client entry points: `react-tiling-workspace/mobile`, `react-tiling-workspace/layout-picker`, and `react-tiling-workspace/topbar`. Import only the standalone component you use instead of the full workspace entry.

## Integrating Keyboard Shortcuts

The default shortcuts are exported as metadata so a host app can show them in its own help UI. Disable the workspace's built-in key handling when the host already owns those keys, then connect its command ref to the host's shortcut manager:

```tsx
import { useRef } from "react";
import {
  TilingWorkspace,
  type WorkspaceCommands,
  type WorkspacePanelDef,
} from "react-tiling-workspace";

export function Workspace({ panels }: { panels: WorkspacePanelDef[] }) {
  const commandsRef = useRef<WorkspaceCommands<string>>(null);
  return (
    <TilingWorkspace
      panels={panels}
      commandsRef={commandsRef}
      keyboardShortcuts={false}
    />
  );
}
```

Use `DEFAULT_WORKSPACE_SHORTCUTS` to populate the existing shortcut UI and call methods such as `commandsRef.current?.toggleFold()` from that UI's registered handlers.

## CSS Variable Theming

Override any `--rtw-*` variable on `:root` or a wrapper container:

```css
:root {
  --rtw-accent: #1e4d3b;
  --rtw-accent-hover: #163a2c;
  --rtw-bg: #eef2ef;
  --rtw-surface: #fbfdfb;
  --rtw-border: #d6e0da;
}
```

## Local Development & Demo

```bash
# Build the React client, server helpers, optional UI entries, and theme.css
npm install
npm run build

# Run the development playground (workspace preview, viewport sizes, themes, and source)
npm --prefix demo install
npm run demo:dev
```

`npm run dev` starts the demo's Vite server. The playground is for developing and inspecting the workspace component; the product website is maintained separately. Use `npm run dev:lib` to watch the library build, or `npm run dev:server` to watch the server-safe entry.

## Releases

Push a stable tag matching the `package.json` version (for example, `v1.2.3`) to run [the publish workflow](.github/workflows/publish.yml). It installs dependencies, type-checks, runs the test/build suite, builds the demo, and publishes the package to npm. Configure npm trusted publishing for this repository and the `publish.yml` workflow before creating a release tag.

To notify a separate products-site repository after publishing, set the `PRODUCTS_REPOSITORY` Actions variable to its `owner/repository` name and add a `PRODUCTS_REPOSITORY_DISPATCH_TOKEN` Actions secret using a fine-grained token with **Contents: read and write** permission on that repository. The site repository must handle the `npm-package-published` `repository_dispatch` event, update the package version and lockfile, and open a pull request. If the variable is unset, the package is published without notifying another repository.

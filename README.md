<div align="center">
  <h1>react-tiling-workspace</h1>
  <p>
    Modern, lightweight React and Next.js workspaces for recursive split-pane and mosaic layouts.
    Drag, resize, snap-fold, and navigate panels across desktop and mobile with Tailwind and CSS variables.
    Built by 
    <a href="https://x.com/sahilpoonia_">@sahilpoonia_</a>
    (<a href="https://nlargecorp.com">nlarge</a>).
  </p>
  <p>
    <a href="https://www.npmjs.com/package/react-tiling-workspace"><img alt="npm version" src="https://img.shields.io/npm/v/react-tiling-workspace" /></a>
    <a href="https://bundlephobia.com/package/react-tiling-workspace"><img alt="main JavaScript entry bundle size: 19.8 kB gzip" src="https://img.shields.io/badge/main%20JS-19.8%20kB%20gzip-2ea44f" /></a>
    <a href="https://www.npmjs.com/package/react-tiling-workspace"><img alt="MIT license" src="https://img.shields.io/npm/l/react-tiling-workspace" /></a>
    <br/>
    <a href="https://github.com/sahilbishnoi156/react-tiling-workspace"><img alt="GitHub repository" src="https://img.shields.io/badge/GitHub-Repository-181717?logo=github&logoColor=white" /></a>
    <img alt="zero regular dependencies" src="https://img.shields.io/badge/runtime%20dependencies-0-brightgreen" />
    <img alt="React 18+" src="https://img.shields.io/badge/React-18%2B-61dafb" />
  </p>
  <p>
    <a href="https://x.com/sahilpoonia_">X / Twitter</a> ·
    <a href="https://sahilpoonia.dev">sahilpoonia.dev</a> ·
    <a href="https://nlargecorp.com">nlargecorp.com</a>
  </p>
</div>

<p align="center">
  <sub>Bundle size is for the main JavaScript entry; React and React DOM are peer dependencies, and theme CSS is separate.</sub>
</p>

## Features

- **Recursive mosaic layouts.** Drag panels into nested horizontal or vertical splits.
- **Resize and snap-fold.** Collapse panels into rails, then restore, maximize, or minimize them.
- **Responsive mobile bottom-menu navigation.** Switch panels and access quick actions on smaller screens.
- **Layout control.** Use 1–7-panel presets, keyboard shortcuts, controlled state, or localStorage persistence.

## Install

```bash
npm install react-tiling-workspace
```

Import the default theme once in your global stylesheet:

```css
@import "react-tiling-workspace/theme.css";
```

### Package entry points

| Import | Use |
| --- | --- |
| `react-tiling-workspace` | Full workspace and shared layout utilities. |
| `react-tiling-workspace/mobile` | Standalone mobile bottom bar. |
| `react-tiling-workspace/layout-picker` | Standalone layout picker dialog. |
| `react-tiling-workspace/topbar` | Standalone workspace top bar. |
| `react-tiling-workspace/server` | Server-safe layout helpers, types, and shortcut metadata. |
| `react-tiling-workspace/shortcuts` | Default keyboard shortcut metadata only. |
| `react-tiling-workspace/theme.css` | Default `--rtw-*` theme variables. Import once in your app stylesheet. |

### Tailwind setup

The package uses Tailwind utility classes. Make sure your Tailwind build scans the package output.

Tailwind CSS v4, in your CSS file (adjust the path relative to that file):

```css
@import "tailwindcss";
@source "../node_modules/react-tiling-workspace/dist";
```

Tailwind CSS v3, add the package output to `content` in `tailwind.config.js`:

```js
content: [
  "./src/**/*.{js,ts,jsx,tsx}",
  "./node_modules/react-tiling-workspace/dist/**/*.{js,mjs,cjs}",
],
```

## Quick start

```tsx
"use client";

import { TilingWorkspace, type WorkspacePanelDef } from "react-tiling-workspace";

type PanelId = "editor" | "preview";

const panels: WorkspacePanelDef<PanelId>[] = [
  {
    id: "editor",
    title: "Editor",
    icon: "E",
    content: <div>Write or edit content here.</div>,
  },
  {
    id: "preview",
    title: "Preview",
    icon: "P",
    content: <div>See the result in this panel.</div>,
  },
];

export function App() {
  return <TilingWorkspace panels={panels} />;
}
```

The default layout splits open panels evenly; pass `defaultLayout` to define a nested starting layout. Panel IDs must be unique, and each split must have at least two children.

### Next.js App Router

`TilingWorkspace` needs a Client Component boundary. Server Components can provide `content` and `icon` slots; callback props must be created on the client.

## Props

| Prop | Description |
| --- | --- |
| `panels` | **Required.** Panel IDs, titles, icons, content, and default-open state. |
| `defaultLayout` | Initial split tree; omit for an even horizontal layout. |
| `storageKey` | localStorage key (default `react-tiling-workspace.layout.v2`); `null` disables persistence. |
| `layout` | Controlled state; use with `onLayoutChange`. |
| `onLayoutChange` | Receives the next layout state. |
| `commandsRef` | Exposes imperative panel and layout commands. |
| `keyboardShortcuts` | Built-in shortcuts (default `true`); disable if the host handles keys. |
| `embedded` | Bounded layout with simple mobile tabs (default `false`). |
| `breakpointPx` | Desktop/mobile width threshold (default `1024`). |
| `presets` | Override presets by number of active panels. |
| `onSaveAsDefault` | Receives the current tree when saved as default. |
| `renderTooltip` | Custom tooltip renderer. |
| `renderTopBarActions` | Add custom top-bar actions. |
| `renderLayoutFooterExtra` | Add picker footer content; receives `close`. |
| `mobileQuickActions` | Actions for the mobile menu. |
| `mobileQuickActionLabel` | Mobile menu label (default `"Actions"`). |
| `mobileQuickActionIcon` | Mobile menu icon (default plus icon). |
| `renderMobileBottomBar` | Replace the mobile bottom bar. |
| `className` | Root classes; set a height when embedding. |

## TypeScript types

Types are included; no `@types` package is needed. Import them from the package entry point:

```tsx
import { TilingWorkspace, type WorkspacePanelDef } from "react-tiling-workspace";
```

### Workspace and layouts

- `WorkspacePanelDef<Id>` and `TilingWorkspaceProps<Id>` describe panels and workspace props.
- `WorkspaceLayoutNode<Id>` and `WorkspaceLayoutState<Id>` describe recursive layouts and controlled state.
- `WorkspaceLayoutTemplate` and `LayoutPreset` describe reusable layout presets.
- `WorkspaceCommands<Id>` types the imperative API exposed through `commandsRef`.

Splits use relative `sizes` and support a maximum depth of four.

### Standalone components

The package also exports `MobileBottomBarProps`, `MobileBottomBarItem`, `MobileBottomBarSubItem`, `LayoutPickerDialogProps`, and `WorkspaceTopBarProps` for the optional components.

### Shared interaction types

`WorkspaceIcon`, `RenderTooltip`, and `TooltipRenderProps` cover icons and tooltips; `FoldState` and `DropPosition` describe panel interactions.

## Keyboard shortcuts

`1–9` focus or restore; `F` folds; `M` maximizes; `X` minimizes; `R` resets. Import `react-tiling-workspace/shortcuts` for shortcut metadata. Disable `keyboardShortcuts` and use `commandsRef` to connect your own handler.

## CSS variable theming

Import the default theme once, then override any `--rtw-*` variable globally or on a wrapper:

```css
@import "react-tiling-workspace/theme.css";

:root {
  --rtw-accent: #1e4d3b;
  --rtw-accent-hover: #163a2c;
  --rtw-bg: #eef2ef;
  --rtw-surface: #fbfdfb;
  --rtw-border: #d6e0da;
}
```

## AI coding agents

Use documented public imports, match the installed package version, keep panel IDs unique and typed, and respect the Next.js Client Component boundary. Don't rely on internal `src` paths or invent unsupported props.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for development setup, checks, and pull request guidance.

## License

MIT © 2026 Sahil Poonia (NLarge). See [LICENSE](./LICENSE).

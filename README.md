# react-tiling-workspace

A standalone, Tailwind-friendly React tiling workspace with draggable/resizable split columns, vertical panel stacking, layout presets, CSS variable theming, and a GPU-composited SVG liquid-morphing mobile bottom bar.

## Features

- **Drag & Drop Tiling**: Drag panel headers to the left/right edges to create columns, or top/bottom halves to stack vertically. Drag to the top bar to minimize.
- **Snap-Fold Dividers**: Drag column or row dividers past the snap threshold to fold columns into vertical rails or collapse stacked panels.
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
  { id: "tasks", title: "Tasks", icon: TasksIcon, render: () => <Tasks /> },
  { id: "notes", title: "Notes", icon: NotesIcon, render: () => <Notes /> },
  { id: "activity", title: "Activity", icon: ActivityIcon, render: () => <Activity /> },
];

export function App() {
  return (
    <TilingWorkspace
      panels={panels}
      defaultColumns={[["tasks"], ["notes", "activity"]]}
    />
  );
}
```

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
# Build library (ESM + CJS + .d.ts + theme.css)
npm install
npm run build

# Run interactive Vite playground
npm --prefix demo install
npm run demo:dev
```

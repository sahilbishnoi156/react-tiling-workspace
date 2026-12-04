export { TilingWorkspace, type TilingWorkspaceProps } from "./components/TilingWorkspace";
export { WorkspaceColumn, type WorkspaceColumnProps } from "./components/WorkspaceColumn";
export { WorkspaceTopBar, type WorkspaceTopBarProps } from "./components/WorkspaceTopBar";
export {
  LayoutPickerDialog,
  DEFAULT_LAYOUT_PRESETS,
  type LayoutPickerDialogProps,
} from "./components/LayoutPickerDialog";
export {
  MobileBottomBar,
  type MobileBottomBarProps,
  type MobileBottomBarItem,
  type MobileBottomBarSubItem,
} from "./components/MobileBottomBar";
export { DEFAULT_WORKSPACE_SHORTCUTS, type WorkspaceShortcutDefinition } from "./shortcuts";
export {
  equalizeSplitAtPath,
  getPanelIds,
  isNodeFolded,
  layoutTemplateSignature,
  layoutTreeSignature,
  normalizeLayoutTree,
  validateLayoutTree,
} from "./layout";
export { useIsDesktop } from "./hooks/useIsDesktop";
export { MAX_WORKSPACE_SPLIT_DEPTH } from "./layout";
export type {
  WorkspaceIcon,
  FoldState,
  DropPosition,
  WorkspacePanelDef,
  WorkspaceCommands,
  WorkspaceLayoutNode,
  WorkspaceLayoutTemplate,
  WorkspaceLayoutState,
  LayoutPreset,
  TooltipRenderProps,
  RenderTooltip,
} from "./types";

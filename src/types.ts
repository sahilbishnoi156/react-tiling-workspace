import type { ComponentType, ReactNode } from "react";

/** Any React icon component accepting `className` and `aria-hidden` (Lucide, React Icons, Heroicons, or inline SVG). */
export type WorkspaceIcon = ComponentType<{
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

export type FoldState = "open" | "folded";

export type DropPosition = "left" | "right" | "top" | "bottom";

export type WorkspaceLayoutNode<Id extends string = string> =
  | { type: "panel"; id: Id }
  | {
      type: "split";
      direction: "horizontal" | "vertical";
      children: WorkspaceLayoutNode<Id>[];
      /** Relative child sizes. Omitted values distribute space evenly. */
      sizes?: number[];
    };

/** Preset leaves reference panels by their zero-based position in the active panel order. */
export type WorkspaceLayoutTemplate =
  | { type: "panel"; index: number }
  | {
      type: "split";
      direction: "horizontal" | "vertical";
      children: WorkspaceLayoutTemplate[];
    };

export type WorkspacePanelDef<Id extends string = string> = {
  id: Id;
  title: string;
  shortTitle?: string;
  icon: ReactNode;
  defaultOpen?: boolean;
  content: ReactNode;
};

export type WorkspaceLayoutState<Id extends string = string> = {
  tree: WorkspaceLayoutNode<Id> | null;
  folds: Partial<Record<Id, FoldState>>;
  maximizedId: Id | null;
};

export type WorkspaceCommands<Id extends string = string> = {
  focusPanel: (id: Id) => void;
  getFocusedPanelId: () => Id | null;
  toggleFold: (id?: Id) => void;
  toggleMaximize: (id?: Id) => void;
  minimizePanel: (id?: Id) => void;
  restorePanel: (id: Id) => void;
  resetLayout: () => void;
};

export type LayoutPreset = {
  id: string;
  label: string;
  layout: WorkspaceLayoutTemplate;
};

export type TooltipRenderProps = {
  label: string;
  shortcut?: string[];
  side?: "top" | "bottom" | "left" | "right";
  children: ReactNode;
};

export type RenderTooltip = (props: TooltipRenderProps) => ReactNode;

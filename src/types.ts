import type { ComponentType, ReactNode } from "react";

/** Any React icon component accepting `className` and `aria-hidden` (Lucide, React Icons, Heroicons, or inline SVG). */
export type WorkspaceIcon = ComponentType<{
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

export type FoldState = "open" | "folded";

export type DropPosition = "left" | "right" | "top" | "bottom";

export type WorkspacePanelDef<Id extends string = string> = {
  id: Id;
  title: string;
  shortTitle?: string;
  icon: WorkspaceIcon;
  defaultOpen?: boolean;
  render: () => ReactNode;
};

export type WorkspaceLayoutState<Id extends string = string> = {
  columns: Id[][];
  widths: Partial<Record<Id, number>>;
  heights: Partial<Record<Id, number>>;
  colFolds: Partial<Record<Id, FoldState>>;
  folds: Partial<Record<Id, FoldState>>;
  maximizedId: Id | null;
};

export type LayoutPreset = {
  id: string;
  label: string;
  columns: number[];
};

export type TooltipRenderProps = {
  label: string;
  shortcut?: string[];
  side?: "top" | "bottom" | "left" | "right";
  children: ReactNode;
};

export type RenderTooltip = (props: TooltipRenderProps) => ReactNode;

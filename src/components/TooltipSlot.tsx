import type { ReactNode } from "react";
import type { RenderTooltip } from "../types";

type TooltipSlotProps = {
  renderTooltip?: RenderTooltip;
  label: string;
  shortcut?: string[];
  side?: "top" | "bottom" | "left" | "right";
  children: ReactNode;
};

export function TooltipSlot({
  renderTooltip,
  label,
  shortcut,
  side = "bottom",
  children,
}: TooltipSlotProps) {
  if (!renderTooltip) return <>{children}</>;
  return <>{renderTooltip({ label, shortcut, side, children })}</>;
}

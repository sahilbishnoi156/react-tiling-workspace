import { useRef, useState } from "react";
import type { TooltipRenderProps } from "react-tiling-workspace";

export function DemoTooltip({ label, shortcut, side = "bottom", children }: TooltipRenderProps) {
  const wrapRef = useRef<HTMLSpanElement>(null);
  const [coords, setCoords] = useState<{ x: number; y: number } | null>(null);

  const openTooltip = () => {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x =
      side === "right"
        ? rect.right + 10
        : side === "left"
          ? rect.left - 10
          : rect.left + rect.width / 2;
    const y =
      side === "top"
        ? rect.top - 8
        : side === "bottom"
          ? rect.bottom + 8
          : rect.top + rect.height / 2;
    setCoords({ x, y });
  };

  const closeTooltip = () => setCoords(null);

  const transformStyle =
    side === "top"
      ? "translate(-50%, -100%)"
      : side === "right"
        ? "translate(0, -50%)"
        : side === "left"
          ? "translate(-100%, -50%)"
          : "translate(-50%, 0)";

  return (
    <span
      ref={wrapRef}
      className="demo-tooltip-wrap"
      onMouseEnter={openTooltip}
      onMouseLeave={closeTooltip}
      onPointerDown={closeTooltip}
      onFocus={openTooltip}
      onBlur={closeTooltip}
    >
      {children}
      {coords && (
        <span
          role="tooltip"
          style={{
            left: Math.max(80, Math.min(window.innerWidth - 80, coords.x)),
            top: coords.y,
            transform: transformStyle,
          }}
          className="pointer-events-none fixed z-[90] flex items-center gap-2 whitespace-nowrap rounded-lg border border-(--rtw-border-strong) bg-(--rtw-surface) px-2.5 py-1.5 text-[11px] font-medium text-(--rtw-text-strong) shadow-xl"
        >
          <span>{label}</span>
          {shortcut && shortcut.length > 0 && (
            <kbd className="rounded border border-(--rtw-border-strong) bg-(--rtw-surface-subtle) px-1.5 py-0.5 font-mono text-[10px] font-semibold text-(--rtw-text-muted)">
              {shortcut.join("+")}
            </kbd>
          )}
        </span>
      )}
    </span>
  );
}

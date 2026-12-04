import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useId,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { CloseIcon, LoaderIcon, MenuIcon } from "./icons";

export type MobileBottomBarSubItem = {
  id: string;
  label: string;
  icon: ReactNode;
  active?: boolean;
  onSelect: () => void;
};

export type MobileBottomBarItem<T extends string = string> = {
  id: T;
  label: string;
  renderLabel?: () => ReactNode;
  icon: ReactNode;
  variant?: "tab" | "action" | "submenu" | "accent";
  active?: boolean;
  loading?: boolean;
  badge?: number | string;
  onClick?: () => void;
  subItems?: MobileBottomBarSubItem[];
};

export type MobileBottomBarProps<T extends string = string> = {
  items: MobileBottomBarItem<T>[];
  activeId?: T | null;
  onSelect?: (id: T) => void;
  ariaLabel?: string;
  zIndexClassName?: string;
};

const PILL_MARGIN_PX = 10;
const PILL_HEIGHT_PX = 64;
const PILL_CORNER_PX = 22;
const KNOB_RADIUS_PX = 19;
const KNOB_CY_PX = 94;
const TOTAL_SVG_HEIGHT_PX = 113;
const FILLET_SPREAD_PX = 40;

/**
 * Generates an SVG path for a rounded floating pill seamlessly fused via smooth concave fillets
 * to a circular knob protruding from the bottom edge at `cx`.
 */
function buildLiquidMenuPath(width: number, cx: number): string {
  const safeW = Math.max(width, 200);
  const left = PILL_MARGIN_PX;
  const right = safeW - PILL_MARGIN_PX;
  const top = 0;
  const bottom = PILL_HEIGHT_PX;
  const r = PILL_CORNER_PX;
  const kr = KNOB_RADIUS_PX;
  const cy = KNOB_CY_PX;

  const clampedCx = Math.max(left + r + FILLET_SPREAD_PX, Math.min(right - r - FILLET_SPREAD_PX, cx));
  const filletLeftX = clampedCx - FILLET_SPREAD_PX;
  const filletRightX = clampedCx + FILLET_SPREAD_PX;
  const knobLeftX = clampedCx - kr;
  const knobRightX = clampedCx + kr;

  return [
    `M ${left + r} ${top}`,
    `L ${right - r} ${top}`,
    `Q ${right} ${top} ${right} ${top + r}`,
    `L ${right} ${bottom - r}`,
    `Q ${right} ${bottom} ${right - r} ${bottom}`,
    `L ${filletRightX} ${bottom}`,
    `C ${clampedCx + kr * 1.15} ${bottom} ${knobRightX} ${bottom + 14} ${knobRightX} ${cy}`,
    `A ${kr} ${kr} 0 1 1 ${knobLeftX} ${cy}`,
    `C ${knobLeftX} ${bottom + 14} ${clampedCx - kr * 1.15} ${bottom} ${filletLeftX} ${bottom}`,
    `L ${left + r} ${bottom}`,
    `Q ${left} ${bottom} ${left} ${bottom - r}`,
    `L ${left} ${top + r}`,
    `Q ${left} ${top} ${left + r} ${top}`,
    "Z",
  ].join(" ");
}

/**
 * Responsive mobile bottom navigation bar with:
 * - Animated sliding top active indicator
 * - Optional raised center accent slot
 * - GPU-composited SVG liquid-morphing submenu pill
 */
export function MobileBottomBar<T extends string = string>({
  items,
  activeId,
  onSelect,
  ariaLabel = "Mobile navigation",
  zIndexClassName = "z-30",
}: MobileBottomBarProps<T>) {
  const navRef = useRef<HTMLElement>(null);
  const timersRef = useRef<number[]>([]);
  const animationFramesRef = useRef<number[]>([]);
  const transitionIdRef = useRef(0);
  const menuPhaseRef = useRef<"closed" | "opening" | "open" | "closing">("closed");
  const submenuTriggerRef = useRef<HTMLElement | null>(null);
  const submenuId = useId();
  const [mountedMenuId, setMountedMenuId] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isTriggerVisualOpen, setIsTriggerVisualOpen] = useState(false);
  const [navWidthPx, setNavWidthPx] = useState(375);
  const [anchorCenterPx, setAnchorCenterPx] = useState(187);
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

  const centerSlot = items.find((item) => item.variant === "accent") ?? null;
  const otherSlots = items.filter((item) => item.variant !== "accent");

  const maxOtherSlots = centerSlot ? 4 : 5;
  const needsOverflow = otherSlots.length > maxOtherSlots;
  const rawVisible = needsOverflow ? otherSlots.slice(0, maxOtherSlots - 1) : otherSlots;
  const overflowItems = needsOverflow ? otherSlots.slice(maxOtherSlots - 1) : [];

  const overflowMoreItem: MobileBottomBarItem<T> | null = needsOverflow
    ? {
        id: "__overflow__" as T,
        label: "More",
        icon: <MenuIcon />,
        variant: "submenu",
        active: overflowItems.some((item) => activeId === item.id || item.active),
        subItems: overflowItems.map((item) => ({
          id: item.id,
          label: item.label,
          icon: item.icon,
          active: activeId === item.id || Boolean(item.active),
          onSelect: () => {
            if (item.onClick) item.onClick();
            else onSelect?.(item.id);
          },
        })),
      }
    : null;

  const renderedItems = overflowMoreItem
    ? [...rawVisible, overflowMoreItem].slice(0, 5)
    : rawVisible.slice(0, 5);

  const activeMenuItem =
    [...renderedItems, ...(centerSlot ? [centerSlot] : [])].find((item) => item.id === mountedMenuId) ??
    null;

  const clearTimers = useCallback(() => {
    transitionIdRef.current += 1;
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
    for (const id of animationFramesRef.current) {
      window.cancelAnimationFrame(id);
    }
    animationFramesRef.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const prefersReducedMotion = useCallback(() => {
    return (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }, []);

  const finishClosing = useCallback(() => {
    menuPhaseRef.current = "closed";
    setIsTriggerVisualOpen(false);
    setMountedMenuId(null);
    submenuTriggerRef.current = null;
  }, []);

  const closeMorphMenu = useCallback(
    (restoreFocus = false) => {
      if (menuPhaseRef.current === "closed" || menuPhaseRef.current === "closing") {
        if (restoreFocus && submenuTriggerRef.current?.isConnected) {
          submenuTriggerRef.current.focus();
        }
        return;
      }

      clearTimers();
      menuPhaseRef.current = "closing";
      setIsOpen(false);
      if (restoreFocus && submenuTriggerRef.current?.isConnected) {
        submenuTriggerRef.current.focus();
      } else {
        const menu = document.getElementById(submenuId);
        const activeElement = document.activeElement;
        if (menu?.contains(activeElement) && activeElement instanceof HTMLElement) {
          activeElement.blur();
        }
      }

      if (prefersReducedMotion()) {
        finishClosing();
        return;
      }

      const transitionId = transitionIdRef.current;
      const tIcon = window.setTimeout(() => {
        if (transitionIdRef.current === transitionId) {
          setIsTriggerVisualOpen(false);
        }
      }, 170);
      const tUnmount = window.setTimeout(() => {
        if (transitionIdRef.current === transitionId) {
          finishClosing();
        }
      }, 260);
      timersRef.current.push(tIcon, tUnmount);
    },
    [clearTimers, finishClosing, prefersReducedMotion, submenuId],
  );

  const openMorphMenu = useCallback(
    (id: string, buttonEl: HTMLElement) => {
      clearTimers();
      menuPhaseRef.current = "opening";
      submenuTriggerRef.current = buttonEl;
      const nav = navRef.current;
      if (nav) {
        const navRect = nav.getBoundingClientRect();
        const btnRect = buttonEl.getBoundingClientRect();
        setNavWidthPx(navRect.width);
        setAnchorCenterPx(btnRect.left - navRect.left + btnRect.width / 2);
      }

      setMountedMenuId(id);
      setIsTriggerVisualOpen(true);

      if (prefersReducedMotion()) {
        menuPhaseRef.current = "open";
        setIsOpen(true);
        return;
      }

      setIsOpen(false);
      const transitionId = transitionIdRef.current;
      const firstFrame = window.requestAnimationFrame(() => {
        if (transitionIdRef.current !== transitionId || menuPhaseRef.current !== "opening") return;
        const secondFrame = window.requestAnimationFrame(() => {
          if (transitionIdRef.current !== transitionId || menuPhaseRef.current !== "opening") return;
          animationFramesRef.current = [];
          menuPhaseRef.current = "open";
          setIsOpen(true);
        });
        animationFramesRef.current = [secondFrame];
      });
      animationFramesRef.current = [firstFrame];
    },
    [clearTimers, prefersReducedMotion],
  );

  useEffect(() => {
    if (!mountedMenuId || typeof window.matchMedia !== "function") return;
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    function onMotionPreferenceChange(event: MediaQueryListEvent) {
      if (!event.matches || menuPhaseRef.current === "closed") return;
      clearTimers();
      if (menuPhaseRef.current === "closing") {
        finishClosing();
      } else {
        menuPhaseRef.current = "open";
        setIsOpen(true);
      }
    }
    mediaQuery.addEventListener("change", onMotionPreferenceChange);
    return () => mediaQuery.removeEventListener("change", onMotionPreferenceChange);
  }, [mountedMenuId, clearTimers, finishClosing]);

  useEffect(() => {
    if (!mountedMenuId) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMorphMenu(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mountedMenuId, closeMorphMenu]);

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;

    function updateMeasurements() {
      const container = navRef.current;
      if (!container) return;
      const navRect = container.getBoundingClientRect();
      setNavWidthPx(navRect.width);

      const trigger = submenuTriggerRef.current;
      if (trigger?.isConnected && container.contains(trigger)) {
        const triggerRect = trigger.getBoundingClientRect();
        setAnchorCenterPx(triggerRect.left - navRect.left + triggerRect.width / 2);
      }

      const activeButton = container.querySelector<HTMLElement>('[data-active-tab="true"]');
      if (!activeButton) {
        setIndicator(null);
        return;
      }
      const buttonRect = activeButton.getBoundingClientRect();
      const horizontalInset = Math.min(12, Math.max(4, Math.floor(buttonRect.width * 0.18)));
      setIndicator({
        left: buttonRect.left - navRect.left + horizontalInset,
        width: Math.max(16, buttonRect.width - horizontalInset * 2),
      });
    }

    updateMeasurements();
    window.addEventListener("resize", updateMeasurements);
    window.addEventListener("orientationchange", updateMeasurements);
    const resizeObserver =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(updateMeasurements);
    resizeObserver?.observe(nav);
    return () => {
      window.removeEventListener("resize", updateMeasurements);
      window.removeEventListener("orientationchange", updateMeasurements);
      resizeObserver?.disconnect();
    };
  }, [activeId, renderedItems.length, Boolean(centerSlot)]);

  function handleSlotClick(item: MobileBottomBarItem<T>, event: MouseEvent<HTMLButtonElement>) {
    const hasSubmenu = Boolean(item.subItems && item.subItems.length > 0);
    if (hasSubmenu) {
      if (mountedMenuId === item.id && menuPhaseRef.current !== "closing") {
        closeMorphMenu();
      } else {
        openMorphMenu(item.id, event.currentTarget);
      }
      return;
    }

    if (mountedMenuId) {
      closeMorphMenu();
    }

    if (item.onClick) {
      item.onClick();
    } else {
      onSelect?.(item.id);
    }
  }

  function renderSlot(item: MobileBottomBarItem<T>) {
    const isThisMenuMounted = mountedMenuId === item.id;
    const isThisTriggerOpen = isThisMenuMounted && isTriggerVisualOpen;
    const isTabActive =
      item.variant !== "action" &&
      item.variant !== "accent" &&
      (activeId === item.id || Boolean(item.active));
    const isCenterAccent = item.variant === "accent";

    if (isCenterAccent) {
      return (
        <button
          key={item.id}
          type="button"
          onClick={(e) => handleSlotClick(item, e)}
          aria-haspopup={item.subItems?.length ? "menu" : undefined}
          aria-controls={item.subItems?.length ? submenuId : undefined}
          aria-expanded={item.subItems?.length ? isOpen && isThisMenuMounted : undefined}
          aria-label={isThisTriggerOpen ? `Close ${item.label}` : item.label}
          className="relative flex flex-col items-center justify-end pb-1 pt-0.5 cursor-pointer"
        >
          <span
            className={`relative z-30 -mt-5 grid size-11 place-items-center rounded-full bg-[var(--rtw-accent,#602329)] text-[var(--rtw-accent-foreground,#ffffff)] shadow-[0_6px_16px_rgba(96,35,41,0.35)] ring-4 ring-[var(--rtw-surface,#fffdfb)] transition-transform duration-200 ease-out active:scale-95 motion-reduce:transition-none ${
              isThisTriggerOpen ? "scale-95" : "scale-100"
            }`}
          >
            {item.loading ? (
              <LoaderIcon className="size-5 animate-spin" />
            ) : isThisTriggerOpen ? (
              <CloseIcon className="size-5" />
            ) : (
              <span aria-hidden="true" className="flex size-5 items-center justify-center">
                {item.icon}
              </span>
            )}
          </span>
          <span className="relative z-30 mt-0.5 text-[10px] font-semibold leading-tight text-[var(--rtw-accent,#602329)]">
            {isThisTriggerOpen ? "Close" : item.renderLabel ? item.renderLabel() : item.label}
          </span>
        </button>
      );
    }

    return (
      <button
        key={item.id}
        type="button"
        data-active-tab={isTabActive ? "true" : undefined}
        onClick={(e) => handleSlotClick(item, e)}
        aria-haspopup={item.subItems?.length ? "menu" : undefined}
        aria-controls={item.subItems?.length ? submenuId : undefined}
        aria-expanded={item.subItems?.length ? isOpen && isThisMenuMounted : undefined}
        aria-current={isTabActive ? "page" : undefined}
        className={`relative flex min-h-12 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1 text-center transition-colors ${
          isTabActive || isThisTriggerOpen
            ? "font-semibold text-[var(--rtw-accent,#602329)]"
            : "font-medium text-[var(--rtw-text-subtle,#71655f)] hover:text-[var(--rtw-text,#352c29)]"
        }`}
      >
        <span className="relative inline-flex items-center justify-center">
          {item.loading ? (
            <LoaderIcon className="size-4.5 animate-spin" />
          ) : isThisTriggerOpen ? (
            <CloseIcon className="size-4.5" />
          ) : (
            <span aria-hidden="true" className="flex size-4.5 shrink-0 items-center justify-center">
              {item.icon}
            </span>
          )}
          {item.badge !== undefined && item.badge !== 0 && (
            <span className="absolute -right-2 -top-1 min-w-4 rounded-full bg-[var(--rtw-accent,#602329)] px-1 text-center text-[9px] font-bold leading-4 text-[var(--rtw-accent-foreground,#ffffff)]">
              {item.badge}
            </span>
          )}
        </span>
        <span className="line-clamp-1 max-w-full text-[10px] leading-tight">
          {isThisTriggerOpen ? "Close" : item.renderLabel ? item.renderLabel() : item.label}
        </span>
      </button>
    );
  }

  const nonCenterItems = renderedItems.filter((item) => item.variant !== "accent");
  const splitIndex = centerSlot ? Math.ceil(nonCenterItems.length / 2) : nonCenterItems.length;
  const leftSlots = nonCenterItems.slice(0, splitIndex);
  const rightSlots = nonCenterItems.slice(splitIndex);

  const subItems = activeMenuItem?.subItems ?? [];
  const svgPath = buildLiquidMenuPath(navWidthPx, anchorCenterPx);

  return (
    <>
      {mountedMenuId && (
        <div
          aria-hidden="true"
          onClick={() => closeMorphMenu()}
          className={`fixed inset-0 bg-black/20 transition-opacity duration-200 motion-reduce:transition-none lg:hidden ${zIndexClassName} ${
            isOpen
              ? "pointer-events-auto opacity-100"
              : menuPhaseRef.current === "opening"
                ? "pointer-events-auto opacity-0"
                : "pointer-events-none opacity-0"
          }`}
        />
      )}

      <nav
        ref={navRef}
        aria-label={ariaLabel}
        className={`fixed inset-x-0 bottom-0 flex h-[60px] items-stretch border-t border-[var(--rtw-border,#e7dfd8)] bg-[var(--rtw-surface,#fffdfb)]/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden ${zIndexClassName}`}
      >
        {activeMenuItem && subItems.length > 0 && (
          <div
            id={submenuId}
            role="menu"
            aria-label={`${activeMenuItem.label} options`}
            aria-hidden={!isOpen}
            style={{
              bottom: "24px",
              height: `${TOTAL_SVG_HEIGHT_PX}px`,
              transformOrigin: `${anchorCenterPx}px ${KNOB_CY_PX}px`,
            }}
            className={`pointer-events-none fixed inset-x-0 z-20 transition-[transform,opacity] duration-260 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:hidden ${
              isOpen ? "scale-100 opacity-100" : "scale-[0.22] opacity-0"
            }`}
          >
            <svg
              aria-hidden="true"
              width={navWidthPx}
              height={TOTAL_SVG_HEIGHT_PX}
              viewBox={`0 0 ${navWidthPx} ${TOTAL_SVG_HEIGHT_PX}`}
              className="pointer-events-none absolute inset-0 drop-shadow-[0_14px_28px_rgba(35,16,18,0.32)]"
            >
              <path d={svgPath} fill="var(--rtw-accent, #602329)" />
            </svg>

            <div
              style={{ height: `${PILL_HEIGHT_PX}px` }}
              className={`relative z-10 grid items-center gap-1 px-3 ${
                isOpen ? "pointer-events-auto" : "pointer-events-none"
              } ${
                subItems.length <= 2
                  ? "grid-cols-2"
                  : subItems.length === 3
                    ? "grid-cols-3"
                    : "grid-cols-4"
              }`}
            >
              {subItems.map((sub, index) => {
                return (
                  <button
                    key={sub.id}
                    type="button"
                    role="menuitem"
                    tabIndex={isOpen ? 0 : -1}
                    onClick={() => {
                      closeMorphMenu(true);
                      sub.onSelect();
                    }}
                    style={{
                      transitionDelay: isOpen ? `${70 + index * 25}ms` : "0ms",
                    }}
                    className={`flex min-h-12 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl bg-transparent px-1 py-1 text-center transition-opacity duration-180 ease-out active:scale-95 motion-reduce:transition-none ${
                      sub.active
                        ? "font-semibold text-[var(--rtw-accent-foreground,#ffffff)] underline decoration-white/80 underline-offset-2"
                        : "font-medium text-[var(--rtw-accent-foreground,#ffffff)]/90 hover:text-[var(--rtw-accent-foreground,#ffffff)]"
                    } ${isOpen ? "opacity-100" : "opacity-0"}`}
                  >
                    <span aria-hidden="true" className="flex size-4.5 shrink-0 items-center justify-center">
                      {sub.icon}
                    </span>
                    <span className="line-clamp-1 text-[10px] leading-tight">{sub.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {indicator && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 z-10 h-0.5 rounded-full bg-[var(--rtw-accent,#602329)] transition-[transform,width] duration-300 ease-out motion-reduce:transition-none"
            style={{
              width: indicator.width,
              transform: `translateX(${indicator.left}px)`,
            }}
          />
        )}

        <div className="flex min-w-0 flex-1 items-stretch justify-around gap-0.5">
          {leftSlots.map(renderSlot)}
        </div>

        {centerSlot && (
          <div className="flex w-16 shrink-0 items-center justify-center">
            {renderSlot(centerSlot)}
          </div>
        )}

        {centerSlot && (
          <div className="flex min-w-0 flex-1 items-stretch justify-around gap-0.5">
            {rightSlots.map(renderSlot)}
          </div>
        )}
      </nav>
    </>
  );
}

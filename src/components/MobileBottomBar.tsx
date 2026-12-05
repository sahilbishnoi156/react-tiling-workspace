import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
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

/* ------------------------------------------------------------------ layout */

const NAV_HEIGHT_PX = 64;
const NAV_BORDER_PX = 1; // `border-t` on the nav
const MAX_SLOTS = 5;

// Submenu shape
const KNOB_RADIUS_PX = 18; // the circular trigger (36px) the submenu is fused to
const TAB_KNOB_START_PX = 9; // tabs grow their knob from here, accent is already full size
const FILLET_PX = 26; // horizontal reach of the concave fillets beside the knob
const PANEL_GAP_PX = 10; // distance from the bar to the bottom of the pill
const PANEL_PAD_X_PX = 6;
const PANEL_PAD_Y_PX = 4;
const PANEL_EDGE_PX = 10;
const PANEL_CORNER_PX = 18;
const ITEM_WIDTH_PX = 76;
const ITEM_HEIGHT_PX = 48;
const ITEM_GAP_PX = 4;

const EASE_OUT = "ease-[cubic-bezier(0.22,1,0.36,1)]";

/* -------------------------------------------------------------------- math */

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), Math.max(min, max));
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const roundHalf = (value: number) => Math.round(value * 2) / 2;
const f = (value: number) => Math.round(value * 100) / 100;

type MenuGeometry = {
  cx: number; // trigger centre x (SVG space == bar space)
  ky: number; // trigger centre y (SVG space)
  kr: number; // knob radius
  knobFrom: number; // radius the knob starts growing from
  left: number; // final pill edges
  right: number;
  pillH: number;
  corner: number;
};

/**
 * One continuous outline: a rounded pill, two concave fillets, and a circular knob.
 * `p` is the morph progress: at 0 the shape is only the knob, at 1 the pill has
 * been pushed up out of it with the neck stretched between the two. It can go a
 * touch past 1 (spring overshoot), which gives the liquid feel.
 */
function buildMorphPath(g: MenuGeometry, rawP: number): string {
  const p = Math.max(0, rawP);
  const pw = Math.min(1, p * 1.08); // width leads height slightly
  const { cx, ky, kr, pillH } = g;

  const k = lerp(g.knobFrom, kr, clamp01(p * 4));
  const knobL = cx - k;
  const knobR = cx + k;

  const L = lerp(knobL, g.left, pw);
  const R = lerp(knobR, g.right, pw);
  const T = ky * (1 - p);
  const B = ky - (ky - pillH) * p;
  const h = B - T;

  const rt = Math.min(g.corner, h / 2, (R - L) / 2);
  const K = 0.5523; // quarter-ellipse cubic constant
  const reach = FILLET_PX * pw;
  const edgeThreshold = rt + 6;

  // Right side: either fan out along the bottom edge, or merge smoothly into the right border.
  const rightRoom = R - knobR;
  const mergeRight = rightRoom < edgeThreshold;
  let rightSideCmds: string[];
  if (mergeRight) {
    const joinY = Math.max(T + rt, B - (edgeThreshold - rightRoom) * 0.85 * pw);
    const midY = (joinY + ky) / 2;
    rightSideCmds = [
      `L ${f(R)} ${f(joinY)}`,
      `C ${f(R)} ${f(midY)} ${f(knobR)} ${f(midY)} ${f(knobR)} ${f(ky)}`,
    ];
  } else {
    const rbR = Math.min(rt, Math.max(rightRoom - 6, 4));
    const filletR = Math.min(R - rbR, knobR + reach);
    const neckY = ky - (ky - B) * K;
    rightSideCmds = [
      `L ${f(R)} ${f(B - rbR)}`,
      `Q ${f(R)} ${f(B)} ${f(R - rbR)} ${f(B)}`,
      `L ${f(filletR)} ${f(B)}`,
      `C ${f(filletR + (knobR - filletR) * K)} ${f(B)} ${f(knobR)} ${f(neckY)} ${f(knobR)} ${f(ky)}`,
    ];
  }

  // Left side: either fan out along the bottom edge, or merge smoothly into the left border.
  const leftRoom = knobL - L;
  const mergeLeft = leftRoom < edgeThreshold;
  let leftSideCmds: string[];
  if (mergeLeft) {
    const joinY = Math.max(T + rt, B - (edgeThreshold - leftRoom) * 0.85 * pw);
    const midY = (joinY + ky) / 2;
    leftSideCmds = [
      `C ${f(knobL)} ${f(midY)} ${f(L)} ${f(midY)} ${f(L)} ${f(joinY)}`,
    ];
  } else {
    const rbL = Math.min(rt, Math.max(leftRoom - 6, 4));
    const filletL = Math.max(L + rbL, knobL - reach);
    const neckY = ky - (ky - B) * K;
    leftSideCmds = [
      `C ${f(knobL)} ${f(neckY)} ${f(filletL + (knobL - filletL) * K)} ${f(B)} ${f(filletL)} ${f(B)}`,
      `L ${f(L + rbL)} ${f(B)}`,
      `Q ${f(L)} ${f(B)} ${f(L)} ${f(B - rbL)}`,
    ];
  }

  return [
    `M ${f(L + rt)} ${f(T)}`,
    `L ${f(R - rt)} ${f(T)}`,
    `Q ${f(R)} ${f(T)} ${f(R)} ${f(T + rt)}`,
    ...rightSideCmds,
    `A ${f(k)} ${f(k)} 0 1 1 ${f(knobL)} ${f(ky)}`,
    ...leftSideCmds,
    `L ${f(L)} ${f(T + rt)}`,
    `Q ${f(L)} ${f(T)} ${f(L + rt)} ${f(T)}`,
    "Z",
  ].join(" ");
}

/**
 * Mobile bottom navigation.
 *
 * - A soft pill glides behind the active tab.
 * - A submenu pops out of whichever slot opens it: the trigger becomes a circular
 *   knob, and the submenu is one fluid shape fused to it with smooth concave
 *   curves, in the same colour. The shape is morphed on a spring, so it truly
 *   stretches up out of the button instead of just scaling in.
 * - `action` slots get a quiet filled well, `accent` is a circular accent button.
 *   Everything stays inside the bar.
 * - Colours come from `--rtw-*` CSS variables so the host theme stays in control.
 */
export function MobileBottomBar<T extends string = string>({
  items,
  activeId,
  onSelect,
  ariaLabel = "Mobile navigation",
  zIndexClassName = "z-30",
}: MobileBottomBarProps<T>) {
  const navRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const geometryRef = useRef<MenuGeometry | null>(null);
  const lastDrawnGeometryRef = useRef<MenuGeometry | null>(null);
  const switchTweenRef = useRef<{
    from: MenuGeometry;
    startTime: number;
    duration: number;
  } | null>(null);
  const phaseRef = useRef<"closed" | "open" | "closing">("closed");
  const menuIdRef = useRef<string | null>(null);
  const pendingRef = useRef<{ id: string; trigger: HTMLElement; viaKeyboard: boolean } | null>(null);
  const openedByKeyboardRef = useRef(false);

  const progressRef = useRef(0);
  const velocityRef = useRef(0);
  const targetRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef(0);
  const finishCloseRef = useRef<() => void>(() => {});
  const closeMenuRef = useRef<(restoreFocus?: boolean) => void>(() => {});

  const submenuId = useId();
  const [mountedMenuId, setMountedMenuId] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [navWidth, setNavWidth] = useState(375);
  const [anchor, setAnchor] = useState({ x: 187, y: NAV_BORDER_PX + 24 });
  const [pill, setPill] = useState({ x: 0, width: 0, visible: false, instant: true });

  /* ---------------------------------------------------------------- slots */
  const accentItem = items.find((item) => item.variant === "accent") ?? null;
  const otherItems = items.filter((item) => item.variant !== "accent");

  const maxOthers = accentItem ? MAX_SLOTS - 1 : MAX_SLOTS;
  const needsOverflow = otherItems.length > maxOthers;
  const visibleItems = needsOverflow ? otherItems.slice(0, maxOthers - 1) : otherItems;
  const overflowItems = needsOverflow ? otherItems.slice(maxOthers - 1) : [];

  const moreItem: MobileBottomBarItem<T> | null = needsOverflow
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

  const row = moreItem ? [...visibleItems, moreItem] : visibleItems;
  const centerIndex = Math.ceil(row.length / 2);
  const slots = accentItem
    ? [...row.slice(0, centerIndex), accentItem, ...row.slice(centerIndex)]
    : row;

  const menuItem = slots.find((item) => item.id === mountedMenuId) ?? null;
  const subItems = menuItem?.subItems ?? [];
  const openMenuId = isOpen ? mountedMenuId : null;

  /* ------------------------------------------------------------- geometry */
  let geometry: MenuGeometry | null = null;
  let panel = { left: 0, width: 0, top: 0, height: 0, svgHeight: 0 };
  if (menuItem && subItems.length > 0) {
    const cols = Math.min(4, subItems.length);
    const rows = Math.ceil(subItems.length / cols);
    const pillH = rows * ITEM_HEIGHT_PX + (rows - 1) * ITEM_GAP_PX + PANEL_PAD_Y_PX * 2;
    const layoutCols = Math.max(cols, 2);
    const idealWidth =
      layoutCols * ITEM_WIDTH_PX + (layoutCols - 1) * ITEM_GAP_PX + PANEL_PAD_X_PX * 2;
    const width = Math.min(idealWidth, navWidth - PANEL_EDGE_PX * 2);
    const left = clamp(anchor.x - width / 2, PANEL_EDGE_PX, navWidth - width - PANEL_EDGE_PX);

    const ky = pillH + PANEL_GAP_PX + anchor.y;
    geometry = {
      cx: anchor.x,
      ky,
      kr: KNOB_RADIUS_PX,
      knobFrom: menuItem.variant === "accent" ? KNOB_RADIUS_PX : TAB_KNOB_START_PX,
      // Align pill edges cleanly with the knob when near the leftmost/rightmost bar edge.
      left: Math.min(left, anchor.x - KNOB_RADIUS_PX),
      right: Math.max(left + width, anchor.x + KNOB_RADIUS_PX),
      pillH,
      corner: PANEL_CORNER_PX,
    };
    panel = {
      left,
      width,
      // SVG/bar offset: SVG y=ky must land on the measured trigger centre
      top: anchor.y - NAV_BORDER_PX - ky,
      height: pillH,
      svgHeight: ky + KNOB_RADIUS_PX + 2,
    };
  }
  const gridCols = Math.min(4, Math.max(1, subItems.length));

  /* ------------------------------------------------------------ utilities */
  const prefersReducedMotion = useCallback(
    () =>
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );

  const draw = useCallback((progress: number, now = performance.now()) => {
    const path = pathRef.current;
    const targetG = geometryRef.current;
    if (!path || !targetG) return;

    let g = targetG;
    const tween = switchTweenRef.current;
    if (tween) {
      const rawT = clamp01((now - tween.startTime) / tween.duration);
      const t = 1 - Math.pow(1 - rawT, 3);
      g = {
        cx: lerp(tween.from.cx, targetG.cx, t),
        ky: lerp(tween.from.ky, targetG.ky, t),
        kr: lerp(tween.from.kr, targetG.kr, t),
        knobFrom: lerp(tween.from.knobFrom, targetG.knobFrom, t),
        left: lerp(tween.from.left, targetG.left, t),
        right: lerp(tween.from.right, targetG.right, t),
        pillH: lerp(tween.from.pillH, targetG.pillH, t),
        corner: lerp(tween.from.corner, targetG.corner, t),
      };
      if (rawT >= 1) switchTweenRef.current = null;
    }

    lastDrawnGeometryRef.current = g;
    path.setAttribute("d", buildMorphPath(g, progress));
  }, []);

  const tick = useCallback(
    (now: number) => {
      const dt = clamp((now - lastFrameRef.current) / 1000, 0.001, 0.032);
      lastFrameRef.current = now;

      const target = targetRef.current;
      const opening = target === 1;
      // opening: snappy under-damped spring; closing: fast, crisp retract
      const stiffness = opening ? 340 : 880;
      const damping = opening ? 26 : 58;

      let p = progressRef.current;
      let v = velocityRef.current;
      const h = dt / 2;
      for (let i = 0; i < 2; i += 1) {
        v += (stiffness * (target - p) - damping * v) * h;
        p += v * h;
      }
      if (!opening && p < 0) {
        p = 0;
        v = 0;
      }
      progressRef.current = p;
      velocityRef.current = v;
      draw(p, now);

      if (
        Math.abs(target - p) < 0.001 &&
        Math.abs(v) < 0.02 &&
        switchTweenRef.current === null
      ) {
        progressRef.current = target;
        velocityRef.current = 0;
        draw(target, now);
        rafRef.current = null;
        if (target === 0) finishCloseRef.current();
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    },
    [draw],
  );

  const animateTo = useCallback(
    (target: 0 | 1) => {
      targetRef.current = target;
      if (prefersReducedMotion()) {
        if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
        progressRef.current = target;
        velocityRef.current = 0;
        draw(target);
        if (target === 0) finishCloseRef.current();
        return;
      }
      if (rafRef.current === null) {
        lastFrameRef.current = performance.now();
        rafRef.current = window.requestAnimationFrame(tick);
      }
    },
    [draw, prefersReducedMotion, tick],
  );

  useEffect(
    () => () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    },
    [],
  );

  // Reads layout and keeps the pill and the submenu anchor in sync with the DOM.
  // Every setter bails out when nothing changed, so running each render is safe.
  const measure = useCallback(() => {
    const nav = navRef.current;
    if (!nav) return;
    const navRect = nav.getBoundingClientRect();
    setNavWidth((prev) => (prev === navRect.width ? prev : navRect.width));

    const trigger = triggerRef.current;
    if (trigger?.isConnected && nav.contains(trigger)) {
      const target = trigger.querySelector<HTMLElement>("[data-anchor]") ?? trigger;
      const rect = target.getBoundingClientRect();
      const x = roundHalf(rect.left - navRect.left + rect.width / 2);
      const y = roundHalf(rect.top - navRect.top + rect.height / 2);
      setAnchor((prev) => (prev.x === x && prev.y === y ? prev : { x, y }));
    }

    const pillTarget = nav.querySelector<HTMLElement>('[data-pill-target="true"]');
    if (pillTarget) {
      const rect = pillTarget.getBoundingClientRect();
      const x = roundHalf(rect.left - navRect.left);
      const width = roundHalf(rect.width);
      setPill((prev) => {
        const next = { x, width, visible: true, instant: !prev.visible };
        return prev.x === next.x &&
          prev.width === next.width &&
          prev.visible === next.visible &&
          prev.instant === next.instant
          ? prev
          : next;
      });
    } else {
      setPill((prev) => (prev.visible ? { ...prev, visible: false, instant: false } : prev));
    }
  }, []);

  useLayoutEffect(() => {
    measure();
    geometryRef.current = geometry;
    if (geometry) draw(progressRef.current);
  });

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    window.addEventListener("resize", measure);
    window.addEventListener("orientationchange", measure);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(nav);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("orientationchange", measure);
      observer?.disconnect();
    };
  }, [measure]);

  /* ----------------------------------------------------------- open/close */
  function openMenu(id: string, trigger: HTMLElement, viaKeyboard: boolean) {
    // Switching directly between two submenus: smoothly glide the stem & pill to the new button.
    const isSwitching = phaseRef.current !== "closed" && menuIdRef.current !== id;
    if (isSwitching && !prefersReducedMotion() && lastDrawnGeometryRef.current) {
      switchTweenRef.current = {
        from: lastDrawnGeometryRef.current,
        startTime: performance.now(),
        duration: 220,
      };
    } else if (!isSwitching) {
      switchTweenRef.current = null;
    }

    pendingRef.current = null;
    openedByKeyboardRef.current = viaKeyboard;
    triggerRef.current = trigger;
    measure();

    if (phaseRef.current === "closed") {
      progressRef.current = 0;
      velocityRef.current = 0;
    }
    phaseRef.current = "open";
    menuIdRef.current = id;
    setMountedMenuId(id);
    setIsOpen(true);
    animateTo(1);
  }

  function closeMenu(restoreFocus = false) {
    if (phaseRef.current === "closed") return;
    const trigger = triggerRef.current;

    if (restoreFocus && trigger?.isConnected) {
      trigger.focus({ preventScroll: true });
    } else if (panelRef.current?.contains(document.activeElement)) {
      (document.activeElement as HTMLElement).blur();
    }

    if (phaseRef.current === "closing") return;
    phaseRef.current = "closing";
    setIsOpen(false);
    animateTo(0);
  }

  function finishClose() {
    phaseRef.current = "closed";
    menuIdRef.current = null;
    triggerRef.current = null;
    setMountedMenuId(null);

    const pending = pendingRef.current;
    if (pending && pending.trigger.isConnected) {
      pendingRef.current = null;
      openMenu(pending.id, pending.trigger, pending.viaKeyboard);
    }
    pendingRef.current = null;
  }

  finishCloseRef.current = finishClose;
  closeMenuRef.current = closeMenu;

  useEffect(() => {
    if (!mountedMenuId) return;
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenuRef.current(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mountedMenuId]);

  // Keyboard users land on the first option as soon as the menu is open.
  useEffect(() => {
    if (!isOpen || !openedByKeyboardRef.current) return;
    openedByKeyboardRef.current = false;
    panelRef.current
      ?.querySelector<HTMLElement>('[role="menuitem"]')
      ?.focus({ preventScroll: true });
  }, [isOpen, mountedMenuId]);

  function handleSlotClick(item: MobileBottomBarItem<T>, event: MouseEvent<HTMLButtonElement>) {
    if (item.subItems && item.subItems.length > 0) {
      if (mountedMenuId === item.id && phaseRef.current === "open") {
        closeMenu();
      } else {
        openMenu(item.id, event.currentTarget, event.detail === 0);
      }
      return;
    }

    if (mountedMenuId) closeMenu();

    if (item.onClick) item.onClick();
    else onSelect?.(item.id);
  }

  function handleMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Tab") {
      closeMenu();
      return;
    }
    const entries = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]'),
    );
    const current = entries.indexOf(document.activeElement as HTMLElement);
    let next = -1;
    if (event.key === "ArrowRight") next = (current + 1) % entries.length;
    else if (event.key === "ArrowLeft") next = (current - 1 + entries.length) % entries.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = entries.length - 1;
    if (next >= 0) {
      event.preventDefault();
      entries[next]?.focus();
    }
  }

  /* --------------------------------------------------------------- render */
  function renderSlot(item: MobileBottomBarItem<T>) {
    const hasSubmenu = Boolean(item.subItems && item.subItems.length > 0);
    const isAccent = item.variant === "accent";
    const isAction = item.variant === "action";
    const isMenuMounted = mountedMenuId === item.id;
    const isMenuOpen = openMenuId === item.id;
    const isTabActive = !isAction && !isAccent && (activeId === item.id || Boolean(item.active));
    // the knob replaces the pill while this slot's menu is open
    const isPillTarget = isTabActive && !isMenuOpen;

    const wellShape = isAccent ? "-my-1 size-9" : "h-7 w-12";
    const wellTone = isAccent
      ? "bg-[var(--rtw-accent,#6366f1)] text-[var(--rtw-accent-foreground,#ffffff)]"
      : isMenuOpen
        ? "text-[var(--rtw-accent-foreground,#ffffff)]"
        : isAction
          ? "bg-[var(--rtw-surface-subtle,#edf1f7)] text-[var(--rtw-text-strong,#0f172a)] group-hover/slot:bg-[var(--rtw-border,#dfe5ef)]"
          : isTabActive
            ? "text-[var(--rtw-accent,#6366f1)]"
            : "text-[var(--rtw-text-subtle,#64748b)] group-hover/slot:text-[var(--rtw-text-strong,#0f172a)]";

    const labelTone =
      isAccent || isMenuOpen || isTabActive
        ? "text-[var(--rtw-accent,#6366f1)]"
        : isAction
          ? "text-[var(--rtw-text-strong,#0f172a)]"
          : "text-[var(--rtw-text-subtle,#64748b)] group-hover/slot:text-[var(--rtw-text-strong,#0f172a)]";

    const glyphMotion = `transition-[transform,opacity] duration-[280ms] ${EASE_OUT} motion-reduce:transition-none`;

    let glyph: ReactNode;
    if (item.loading) {
      glyph = <LoaderIcon className="size-5 animate-spin" />;
    } else if (isAccent) {
      glyph = (
        <span
          aria-hidden="true"
          style={{ transform: isMenuOpen ? "rotate(135deg)" : "rotate(0deg)" }}
          className={`flex size-[22px] items-center justify-center transition-transform duration-[260ms] ${EASE_OUT} motion-reduce:!transition-none [&>svg]:size-[22px]`}
        >
          {item.icon}
        </span>
      );
    } else if (hasSubmenu) {
      glyph = (
        <span className="relative flex size-5 items-center justify-center">
          <span
            aria-hidden="true"
            className={`absolute inset-0 flex items-center justify-center [&>svg]:size-5 ${glyphMotion} ${
              isMenuOpen ? "scale-50 -rotate-90 opacity-0" : "scale-100 rotate-0 opacity-100"
            }`}
          >
            {item.icon}
          </span>
          <CloseIcon
            aria-hidden="true"
            className={`absolute size-[19px] ${glyphMotion} ${
              isMenuOpen ? "scale-100 rotate-0 opacity-100" : "scale-50 rotate-90 opacity-0"
            }`}
          />
        </span>
      );
    } else {
      glyph = (
        <span aria-hidden="true" className="flex size-5 items-center justify-center [&>svg]:size-5">
          {item.icon}
        </span>
      );
    }

    return (
      <button
        key={item.id}
        type="button"
        data-pill-target={isPillTarget ? "true" : undefined}
        onClick={(event) => handleSlotClick(item, event)}
        aria-haspopup={hasSubmenu ? "menu" : undefined}
        aria-controls={hasSubmenu && isMenuMounted ? submenuId : undefined}
        aria-expanded={hasSubmenu ? isMenuOpen : undefined}
        aria-current={isTabActive ? "page" : undefined}
        className="group/slot relative flex min-w-0 flex-1 cursor-pointer select-none flex-col items-center gap-[5px] pt-2.5 outline-none [-webkit-tap-highlight-color:transparent]"
      >
        <span
          data-anchor="true"
          className={`relative flex items-center justify-center rounded-full transition-[background-color,color] duration-200 group-focus-visible/slot:ring-2 group-focus-visible/slot:ring-[var(--rtw-accent,#6366f1)]/60 motion-reduce:transition-none ${wellShape} ${wellTone}`}
        >
          <span className="flex items-center justify-center transition-transform duration-150 group-active/slot:scale-90 motion-reduce:transition-none">
            {glyph}
          </span>
          {item.badge !== undefined && item.badge !== 0 && !isMenuOpen && (
            <span className="absolute left-1/2 top-0 ml-1 min-w-4 -translate-y-0.5 rounded-full bg-[var(--rtw-accent,#6366f1)] px-1 text-center text-[9px] font-semibold leading-4 text-[var(--rtw-accent-foreground,#ffffff)]">
              {item.badge}
            </span>
          )}
        </span>
        <span
          className={`max-w-full truncate text-[10px] font-medium leading-[10px] transition-colors duration-200 motion-reduce:transition-none ${labelTone}`}
        >
          {item.renderLabel ? item.renderLabel() : item.label}
        </span>
      </button>
    );
  }

  return (
    <>
      {mountedMenuId && (
        <div
          aria-hidden="true"
          onClick={() => closeMenu()}
          className={`fixed inset-0 bg-[var(--rtw-scrim,rgba(15,23,42,0.18))] transition-opacity motion-reduce:transition-none lg:hidden ${zIndexClassName} ${
            isOpen ? "pointer-events-auto duration-200 opacity-100" : "pointer-events-none duration-120 opacity-0"
          }`}
        />
      )}

      <nav
        ref={navRef}
        aria-label={ariaLabel}
        style={{ height: `calc(${NAV_HEIGHT_PX}px + env(safe-area-inset-bottom))` }}
        className={`fixed inset-x-0 bottom-0 flex items-stretch border-t border-[var(--rtw-border,#dfe5ef)] bg-[var(--rtw-surface,#ffffff)]/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden ${zIndexClassName}`}
      >
        {/* Sliding top indicator line taking full width of the active tab */}
        <span
          aria-hidden="true"
          style={{
            transform: `translateX(${pill.x}px)`,
            opacity: pill.visible ? 1 : 0,
            top: 0,
            width: pill.width,
          }}
          className={`pointer-events-none absolute left-0 z-10 h-[2.5px] rounded-b-full bg-[var(--rtw-accent,#6366f1)] motion-reduce:transition-none ${
            pill.instant
              ? "transition-opacity duration-200"
              : `transition-[transform,width,opacity] duration-[320ms] ${EASE_OUT}`
          }`}
        />

        {/* Submenu: one fluid shape (pill + fillets + knob), morphed from the trigger */}
        {geometry && (
          <>
            <svg
              aria-hidden="true"
              width={navWidth}
              height={panel.svgHeight}
              viewBox={`0 0 ${navWidth} ${panel.svgHeight}`}
              style={{ top: panel.top }}
              className="pointer-events-none absolute left-0 z-[1] overflow-visible drop-shadow-[0_8px_20px_rgba(15,23,42,0.2)]"
            >
              <path ref={pathRef} fill="var(--rtw-accent, #6366f1)" />
            </svg>

            <div
              id={submenuId}
              ref={panelRef}
              role="menu"
              aria-label={`${menuItem?.label ?? ""} options`}
              aria-hidden={!isOpen}
              onKeyDown={handleMenuKeyDown}
              style={{
                top: panel.top,
                left: panel.left,
                width: panel.width,
                height: panel.height,
                padding: `${PANEL_PAD_Y_PX}px ${PANEL_PAD_X_PX}px`,
                gap: ITEM_GAP_PX,
                gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))`,
              }}
              className={`absolute z-20 grid items-center transition-[left,width,top,height] duration-[220ms] ${EASE_OUT} motion-reduce:transition-none ${
                isOpen ? "pointer-events-auto" : "pointer-events-none"
              }`}
            >
              {subItems.map((sub, index) => (
                <button
                  key={sub.id}
                  type="button"
                  role="menuitem"
                  tabIndex={isOpen ? 0 : -1}
                  onClick={() => {
                    closeMenu(true);
                    sub.onSelect();
                  }}
                  className={`flex h-12 min-w-0 cursor-pointer items-center justify-center rounded-2xl px-1 text-[var(--rtw-accent-foreground,#ffffff)] outline-none transition-[background-color,transform] duration-150 [-webkit-tap-highlight-color:transparent] active:scale-95 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--rtw-accent-foreground,#ffffff)]/70 motion-reduce:transition-none ${
                    sub.active
                      ? "bg-[var(--rtw-accent-foreground,#ffffff)]/18"
                      : "hover:bg-[var(--rtw-accent-foreground,#ffffff)]/10"
                  }`}
                >
                  <span
                    style={{
                      transitionDelay: isOpen ? `${65 + index * 22}ms` : "0ms",
                      transitionDuration: isOpen ? "200ms" : "50ms",
                    }}
                    className={`flex min-w-0 flex-col items-center gap-1 transition-[opacity,transform] ${EASE_OUT} motion-reduce:transition-none ${
                      isOpen ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
                   }`}
                  >
                    <span aria-hidden="true" className="flex size-5 items-center justify-center [&>svg]:size-5">
                      {sub.icon}
                    </span>
                    <span className="max-w-full truncate text-[10px] font-medium leading-[10px]">
                      {sub.label}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        <div className="relative z-10 flex min-w-0 flex-1 items-stretch">{slots.map(renderSlot)}</div>
      </nav>
    </>
  );
}
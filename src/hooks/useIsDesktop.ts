import { useEffect, useState } from "react";

/**
 * Returns whether the viewport matches the desktop breakpoint (`>= breakpointPx`, default `1024px`).
 * Returns `null` during SSR and before client mount to avoid hydration mismatches.
 */
export function useIsDesktop(breakpointPx = 1024): boolean | null {
  const [isDesktop, setIsDesktop] = useState<boolean | null>(null);

  useEffect(() => {
    const mql = window.matchMedia(`(min-width: ${breakpointPx}px)`);
    const update = () => setIsDesktop(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, [breakpointPx]);

  return isDesktop;
}

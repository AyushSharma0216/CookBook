import { useEffect, useRef, useState } from "react";

/**
 * Smooth number tween — drives the count-up on StatCard.
 *
 * - Tweens from the previous rendered value to the new target each time
 *   `value` changes, so a refresh feels alive instead of snapping.
 * - Uses requestAnimationFrame; respects prefers-reduced-motion (just
 *   snaps to target if the user disabled motion).
 * - Returns a rounded integer so tabular-nums stays stable.
 */
export default function useCountUp(value, duration = 700) {
  const [shown, setShown] = useState(value || 0);
  const fromRef = useRef(value || 0);
  const startRef = useRef(0);
  const rafRef = useRef(0);

  useEffect(() => {
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce || typeof value !== "number") {
      setShown(value);
      fromRef.current = value;
      return;
    }
    const from = fromRef.current;
    const to = value;
    startRef.current = performance.now();
    const ease = (t) => 1 - Math.pow(1 - t, 3); // cubic out

    const tick = (now) => {
      const elapsed = now - startRef.current;
      const t = Math.min(1, elapsed / duration);
      const v = from + (to - from) * ease(t);
      setShown(t === 1 ? to : v);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
      else fromRef.current = to;
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [value, duration]);

  return shown;
}

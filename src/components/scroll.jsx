import { useRef } from "react";
import { motion, useScroll, useTransform, useSpring } from "framer-motion";

/**
 * Shared scroll primitives so every section on the landing page uses
 * the SAME easing, timing and feel — that's what makes the page read
 * as one continuous piece instead of independent animated widgets.
 *
 * - <ScrollReveal>  fades + slides children up when they enter view.
 *                   Use for headings, paragraphs, cards. Supports an
 *                   index-based `delay` so a row staggers neatly.
 *
 * - <ScrollDrift>   applies a slow, scroll-linked vertical parallax to
 *                   its children (default `range={80}` → translates
 *                   -range/2…+range/2 across its viewport pass).
 *                   Use for backgrounds, decorative illustrations.
 *
 * - <ScrollFloat>   like ScrollDrift but also fades in on entry and
 *                   gently rotates — perfect for floating ingredients,
 *                   garnish SVGs, paper props that drift past.
 */

/* Shared transition values keep every reveal on the same clock. */
const REVEAL_EASE = [0.22, 1, 0.36, 1];
const REVEAL_DUR  = 0.7;

export function ScrollReveal({
  children,
  as = "div",
  y = 24,
  delay = 0,
  amount = 0.2,
  once = true,
  className,
  ...rest
}) {
  const MotionTag = motion[as] || motion.div;
  return (
    <MotionTag
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, amount }}
      transition={{ duration: REVEAL_DUR, ease: REVEAL_EASE, delay }}
      className={className}
      {...rest}
    >
      {children}
    </MotionTag>
  );
}

/**
 * Hook: scroll-linked vertical offset for an element.
 * Returns a MotionValue whose range is [-range/2, +range/2] as the
 * element travels from entering to leaving the viewport.
 */
export function useScrollParallax(ref, range = 80) {
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const smooth = useSpring(scrollYProgress, {
    stiffness: 80, damping: 20, mass: 0.6,
  });
  return useTransform(smooth, [0, 1], [range / 2, -range / 2]);
}

export function ScrollDrift({ children, range = 80, className, ...rest }) {
  const ref = useRef(null);
  const y = useScrollParallax(ref, range);
  return (
    <motion.div ref={ref} style={{ y }} className={className} {...rest}>
      {children}
    </motion.div>
  );
}

export function ScrollFloat({
  children,
  range = 120,
  rotate = 8,
  delay = 0,
  className,
  ...rest
}) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const smooth = useSpring(scrollYProgress, {
    stiffness: 70, damping: 22, mass: 0.6,
  });
  const y    = useTransform(smooth, [0, 1], [range / 2, -range / 2]);
  const rot  = useTransform(smooth, [0, 1], [-rotate, rotate]);
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.9, ease: REVEAL_EASE, delay }}
      style={{ y, rotate: rot }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

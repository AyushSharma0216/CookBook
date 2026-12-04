import { motion, useScroll, useSpring } from "framer-motion";

/**
 * Thin ember progress bar fixed to the very top of the viewport.
 * Grows left-to-right as the reader scrolls down the page. Springed
 * so a touchpad flick doesn't make it jitter.
 */
export default function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 24,
    mass: 0.4,
  });
  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: "0 50%" }}
      className="fixed top-0 left-0 right-0 h-[2px] bg-ember-500 z-[60] pointer-events-none"
    />
  );
}

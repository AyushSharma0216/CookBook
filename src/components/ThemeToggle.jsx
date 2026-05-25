import { motion, AnimatePresence } from "framer-motion";
import { Sun, Moon } from "lucide-react";
import { useTheme } from "../lib/theme";

/**
 * Sleek round toggle that rotates a sun/moon icon as it crossfades.
 * Matches the existing 10x10 round chrome buttons in the navbars.
 *
 *   Light → orange sun on cream surface.
 *   Dark  → butter moon on a glassy elevated surface + soft glow on hover.
 *
 * Accessible:
 *   • <button> with aria-label that describes the target state
 *   • aria-pressed reflects the current state
 *   • full keyboard support (Enter/Space) by virtue of being a real button
 *   • focus-visible ring inherits from `:focus-visible` in index.css
 */
export default function ThemeToggle({ className = "" }) {
  const { isDark, toggle } = useTheme();

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
      aria-pressed={isDark}
      title={`Switch to ${isDark ? "light" : "dark"} mode`}
      className={
        "relative h-10 w-10 shrink-0 rounded-full grid place-items-center " +
        "border border-forest-500/20 text-forest-700 " +
        "bg-cream-50 hover:bg-forest-500 hover:text-cream-50 " +
        "dark:bg-cream-50/70 dark:hover:bg-cream-200 dark:hover:text-butter-300 " +
        "dark:hover:shadow-glow " +
        "transition-all duration-300 cursor-pointer overflow-hidden " +
        className
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        {isDark ? (
          <motion.span
            key="moon"
            initial={{ rotate: -90, scale: 0.4, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: 90, scale: 0.4, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
            className="absolute inset-0 grid place-items-center"
          >
            <Moon size={16} className="text-butter-300" strokeWidth={2.2} />
          </motion.span>
        ) : (
          <motion.span
            key="sun"
            initial={{ rotate: 90, scale: 0.4, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: -90, scale: 0.4, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
            className="absolute inset-0 grid place-items-center"
          >
            <Sun size={16} className="text-ember-500" strokeWidth={2.2} />
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

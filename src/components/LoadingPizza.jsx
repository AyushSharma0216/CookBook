import { motion } from "framer-motion";
import { Pizza } from "./FoodIllustrations";

/**
 * A friendly little spinning pizza in place of the usual loading circle.
 * Reuses the Pizza SVG from FoodIllustrations and rotates it forever.
 */
export default function LoadingPizza({ size = 56, className = "" }) {
  return (
    <motion.div
      animate={{ rotate: 360 }}
      transition={{ duration: 2.4, repeat: Infinity, ease: "linear" }}
      style={{ width: size, height: size }}
      className={`drop-shadow-[0_6px_10px_rgba(15,30,25,0.25)] ${className}`}
      aria-label="Loading"
      role="status"
    >
      <Pizza className="w-full h-full" />
    </motion.div>
  );
}

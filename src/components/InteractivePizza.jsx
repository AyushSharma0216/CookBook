import { motion } from "framer-motion";
import { useState } from "react";

/**
 * Interactive pizza illustration.
 *
 *  - Continuously hovers up & down ever so slightly (idle "alive" feel).
 *  - On HOVER: lifts up, tilts, scales, basil leaves wiggle outward,
 *    pepperoni slices pop up, hot steam rises from the top, and the
 *    optional slice fans out.
 *  - On CLICK (tap): does a quick 360° spin.
 *
 * Pure SVG + Framer Motion variants — parent state propagates to every
 * child motion element so all the animations stay in sync.
 */
export default function InteractivePizza({ className = "" }) {
  const [tapCount, setTapCount] = useState(0);

  // 8 evenly-spaced pepperoni positions
  const pepperonis = [
    { x: 200, y: 130, r: 22 },
    { x: 268, y: 158, r: 20 },
    { x: 296, y: 220, r: 22 },
    { x: 264, y: 282, r: 20 },
    { x: 200, y: 308, r: 22 },
    { x: 138, y: 280, r: 20 },
    { x: 110, y: 220, r: 22 },
    { x: 138, y: 160, r: 20 },
  ];

  // basil leaves placed near the center
  const basils = [
    { x: 200, y: 200, rot: -20, w: 36 },
    { x: 168, y: 220, rot: 45, w: 30 },
    { x: 232, y: 218, rot: 20, w: 32 },
    { x: 218, y: 168, rot: -38, w: 28 },
  ];

  return (
    <motion.div
      className={`relative cursor-pointer select-none ${className}`}
      initial="rest"
      animate="rest"
      whileHover="hover"
      whileTap="tap"
      onTap={() => setTapCount((c) => c + 1)}
      variants={{ rest: {}, hover: {}, tap: {} }}
    >
      {/* Whole pie — continuous gentle bob + reacts to hover/tap */}
      <motion.svg
        viewBox="0 0 400 400"
        className="w-full h-full drop-shadow-[0_20px_30px_rgba(10,20,15,0.35)]"
        variants={{
          rest: { y: [0, -4, 0], rotate: 0, scale: 1 },
          hover: { y: -8, rotate: 6, scale: 1.05 },
          tap: { rotate: 360 + tapCount * 360, scale: 0.96 },
        }}
        transition={{
          y: {
            duration: 4,
            repeat: Infinity,
            ease: "easeInOut",
            repeatType: "loop",
          },
          rotate: { duration: 0.7, ease: "easeOut" },
          scale: { duration: 0.35 },
        }}
      >
        <defs>
          <radialGradient id="ip-shadow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#0d1a14" stopOpacity="0.45" />
            <stop offset="80%" stopColor="#0d1a14" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="ip-crust" cx="50%" cy="50%" r="50%">
            <stop offset="60%" stopColor="#D9AB78" />
            <stop offset="100%" stopColor="#8A5A2E" />
          </radialGradient>
          <radialGradient id="ip-sauce" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#E76A3C" />
            <stop offset="100%" stopColor="#A93A11" />
          </radialGradient>
          <radialGradient id="ip-cheese" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FBF6EA" />
            <stop offset="100%" stopColor="#EFC34A" />
          </radialGradient>
        </defs>

        {/* shadow on the board */}
        <ellipse cx="200" cy="370" rx="160" ry="14" fill="url(#ip-shadow)" />

        {/* crust outer */}
        <circle cx="200" cy="200" r="180" fill="url(#ip-crust)" />
        <circle cx="200" cy="200" r="180" fill="#7A4A28" opacity="0.22" />

        {/* crust bubble texture */}
        {Array.from({ length: 22 }).map((_, i) => {
          const a = (i * 16.4 * Math.PI) / 180;
          const x = 200 + Math.cos(a) * 165;
          const y = 200 + Math.sin(a) * 165;
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={3 + (i % 3)}
              fill="#F2D9AC"
              opacity={0.6 + (i % 3) * 0.15}
            />
          );
        })}

        {/* inner crust ring */}
        <circle cx="200" cy="200" r="162" fill="#E8C998" />

        {/* sauce */}
        <circle cx="200" cy="200" r="150" fill="url(#ip-sauce)" />
        <circle cx="200" cy="200" r="148" fill="#C44617" opacity="0.4" />

        {/* cheese blobs (organic) */}
        <g fill="url(#ip-cheese)" opacity="0.96">
          <ellipse cx="172" cy="160" rx="40" ry="30" />
          <ellipse cx="250" cy="170" rx="44" ry="28" />
          <ellipse cx="138" cy="222" rx="34" ry="26" />
          <ellipse cx="266" cy="240" rx="40" ry="30" />
          <ellipse cx="200" cy="258" rx="48" ry="34" />
          <ellipse cx="232" cy="120" rx="28" ry="18" />
          <ellipse cx="172" cy="296" rx="32" ry="18" />
          <ellipse cx="276" cy="304" rx="28" ry="16" />
        </g>
        <g fill="#FBF6EA" opacity="0.6">
          <ellipse cx="170" cy="150" rx="18" ry="9" />
          <ellipse cx="248" cy="160" rx="22" ry="10" />
          <ellipse cx="200" cy="252" rx="22" ry="10" />
        </g>

        {/* pepperoni — pop up + jiggle on hover */}
        {pepperonis.map((p, i) => (
          <motion.g
            key={i}
            style={{ originX: `${p.x}px`, originY: `${p.y}px` }}
            variants={{
              rest: { y: 0, scale: 1, rotate: 0 },
              hover: {
                y: -6,
                scale: 1.08,
                rotate: i % 2 === 0 ? 10 : -10,
              },
              tap: { y: 0, scale: 1, rotate: 0 },
            }}
            transition={{
              duration: 0.45,
              delay: i * 0.025,
              ease: "easeOut",
            }}
          >
            <circle cx={p.x} cy={p.y} r={p.r} fill="#C44617" />
            <circle
              cx={p.x}
              cy={p.y}
              r={p.r}
              fill="#E76A3C"
              opacity="0.45"
            />
            <circle
              cx={p.x - p.r * 0.25}
              cy={p.y - p.r * 0.3}
              r={p.r * 0.25}
              fill="#FBD9B8"
              opacity="0.55"
            />
            <circle
              cx={p.x + 3}
              cy={p.y + 2}
              r="2"
              fill="#7A2009"
              opacity="0.75"
            />
            <circle
              cx={p.x - 5}
              cy={p.y + 7}
              r="1.5"
              fill="#7A2009"
              opacity="0.75"
            />
          </motion.g>
        ))}

        {/* basil leaves — wiggle outward on hover */}
        {basils.map((b, i) => (
          <motion.g
            key={i}
            transform={`translate(${b.x} ${b.y}) rotate(${b.rot})`}
            style={{ originX: "0px", originY: "0px" }}
            variants={{
              rest: { scale: 1, rotate: b.rot },
              hover: { scale: 1.18, rotate: b.rot + (i % 2 === 0 ? 12 : -12) },
              tap: { scale: 1, rotate: b.rot },
            }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          >
            <path
              d={`M 0 0 Q 14 -22 ${b.w} -8 Q ${b.w * 0.5} 12 0 0 Z`}
              fill="#2D4A3D"
              stroke="#15241D"
              strokeWidth="0.8"
            />
            <path
              d={`M 4 -4 L ${b.w * 0.6} -12`}
              stroke="#15241D"
              strokeWidth="0.8"
              opacity="0.5"
              fill="none"
            />
          </motion.g>
        ))}

        {/* oregano flakes scattered */}
        {Array.from({ length: 18 }).map((_, i) => {
          const a = (i * 31 * Math.PI) / 180;
          const r = 40 + (i % 6) * 18;
          const x = 200 + Math.cos(a) * r;
          const y = 200 + Math.sin(a) * r;
          return (
            <rect
              key={i}
              x={x}
              y={y}
              width="2.4"
              height="2.4"
              fill="#1A2D24"
              opacity="0.65"
              transform={`rotate(${i * 31} ${x} ${y})`}
            />
          );
        })}

        {/* highlight */}
        <ellipse
          cx="160"
          cy="140"
          rx="56"
          ry="12"
          fill="#FBF6EA"
          opacity="0.22"
        />
      </motion.svg>

      {/* Steam puffs — only visible on hover, rise above the pizza */}
      <motion.svg
        viewBox="0 0 200 120"
        className="absolute -top-6 left-1/2 -translate-x-1/2 w-1/2 pointer-events-none"
        variants={{
          rest: { opacity: 0 },
          hover: { opacity: 1 },
          tap: { opacity: 1 },
        }}
        transition={{ duration: 0.3 }}
      >
        {[0, 1, 2].map((i) => (
          <motion.circle
            key={i}
            cx={70 + i * 30}
            cy="90"
            r={10}
            fill="#FBF6EA"
            opacity="0.55"
            animate={{
              cy: [90, 30],
              opacity: [0, 0.6, 0],
              r: [8, 14, 18],
            }}
            transition={{
              duration: 2.2,
              repeat: Infinity,
              delay: i * 0.4,
              ease: "easeOut",
            }}
          />
        ))}
      </motion.svg>

      {/* tiny "yum!" sparkle on tap */}
      <motion.div
        key={tapCount}
        initial={{ opacity: 0, scale: 0.4, y: 0 }}
        animate={
          tapCount > 0
            ? { opacity: [0, 1, 0], scale: [0.4, 1.2, 0.9], y: [-4, -28] }
            : {}
        }
        transition={{ duration: 0.9, ease: "easeOut" }}
        className="absolute top-2 right-3 pointer-events-none font-hand text-ember-500 text-xl"
      >
        yum!
      </motion.div>
    </motion.div>
  );
}

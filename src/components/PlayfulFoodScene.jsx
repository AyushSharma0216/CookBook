import { motion, useMotionValue, animate } from "framer-motion";
import { useEffect, useRef, useState } from "react";

/* ------------------------------------------------------------------ */
/* SVG illustrations — small, stylized, hand-painted feel             */
/* ------------------------------------------------------------------ */

function PizzaWithMissingSlice() {
  // Pizza centered at (100, 100), radius 80.
  // We cut out a 60° wedge facing the upper-right.
  // Wedge corners:
  //   start angle: -100° (just below top-right corner) → (100 + 80·cos(-100°), 100 + 80·sin(-100°))
  //   end   angle:  -40°
  // The remaining pie is drawn from the end angle back around to start.
  const a1 = (-40 * Math.PI) / 180;
  const a2 = (-100 * Math.PI) / 180;
  const r = 80;
  const sx = (100 + r * Math.cos(a1)).toFixed(2);
  const sy = (100 + r * Math.sin(a1)).toFixed(2);
  const ex = (100 + r * Math.cos(a2)).toFixed(2);
  const ey = (100 + r * Math.sin(a2)).toFixed(2);
  // Path: start at one corner of the wedge → arc around the LONG way (sweep=1)
  // to the other corner → line back to center → close. This leaves the upper
  // wedge cut out and the rest of the pie intact.
  const pizzaPath = `M ${sx} ${sy} A ${r} ${r} 0 1 1 ${ex} ${ey} L 100 100 Z`;

  return (
    <svg viewBox="0 0 200 200" className="w-full h-full">
      <defs>
        <radialGradient id="pwms-crust" cx="50%" cy="50%" r="50%">
          <stop offset="60%" stopColor="#D9AB78" />
          <stop offset="100%" stopColor="#8A5A2E" />
        </radialGradient>
        <radialGradient id="pwms-sauce" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#E76A3C" />
          <stop offset="100%" stopColor="#A93A11" />
        </radialGradient>
        <clipPath id="pwms-clip">
          <path d={pizzaPath} />
        </clipPath>
      </defs>

      <ellipse cx="100" cy="178" rx="74" ry="6" fill="#0d1a14" opacity="0.3" />

      {/* Full crust + sauce, then clipped to "missing slice" shape */}
      <g clipPath="url(#pwms-clip)">
        <circle cx="100" cy="100" r="80" fill="url(#pwms-crust)" />
        <circle cx="100" cy="100" r="72" fill="#E8C998" />
        <circle cx="100" cy="100" r="66" fill="url(#pwms-sauce)" />

        {/* cheese blobs */}
        <ellipse cx="78" cy="76" rx="17" ry="13" fill="#FBF6EA" opacity="0.95" />
        <ellipse cx="118" cy="80" rx="20" ry="12" fill="#EFC34A" opacity="0.95" />
        <ellipse cx="64" cy="108" rx="16" ry="11" fill="#FBF6EA" opacity="0.9" />
        <ellipse cx="124" cy="120" rx="18" ry="13" fill="#EFC34A" opacity="0.95" />
        <ellipse cx="92" cy="128" rx="20" ry="14" fill="#FBF6EA" opacity="0.95" />

        {/* pepperoni */}
        {[
          [80, 84, 10],
          [124, 92, 9],
          [70, 122, 10],
          [114, 132, 11],
          [96, 152, 9],
        ].map(([cx, cy, rr], i) => (
          <g key={i}>
            <circle cx={cx} cy={cy} r={rr} fill="#C44617" />
            <circle cx={cx} cy={cy} r={rr} fill="#E76A3C" opacity="0.4" />
            <circle cx={cx - rr * 0.3} cy={cy - rr * 0.3} r={rr * 0.25} fill="#FBD9B8" opacity="0.55" />
          </g>
        ))}

        {/* basil */}
        <path d="M 92 96 Q 100 86 110 95 Q 102 104 92 96 Z" fill="#2D4A3D" />
        <path d="M 112 116 Q 122 106 130 116 Q 122 124 112 116 Z" fill="#3A5C4C" />
      </g>

      {/* Outline of the bite — dark inner edge that suggests depth */}
      <path
        d={`M ${sx} ${sy} L 100 100 L ${ex} ${ey}`}
        fill="none"
        stroke="#5C3A1F"
        strokeWidth="1.5"
        strokeLinejoin="round"
        opacity="0.55"
      />

      {/* Crust outline */}
      <path d={pizzaPath} fill="none" stroke="#8A5A2E" strokeWidth="0.8" opacity="0.6" />
    </svg>
  );
}

function PizzaSlice() {
  // A triangular slice + crust arc.
  return (
    <svg viewBox="0 0 200 200" className="w-full h-full">
      <defs>
        <radialGradient id="ps-sauce" cx="50%" cy="60%" r="60%">
          <stop offset="0%" stopColor="#E76A3C" />
          <stop offset="100%" stopColor="#A93A11" />
        </radialGradient>
        <linearGradient id="ps-crust" x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#D9AB78" />
          <stop offset="100%" stopColor="#8A5A2E" />
        </linearGradient>
      </defs>

      <ellipse cx="100" cy="180" rx="68" ry="6" fill="#0d1a14" opacity="0.3" />

      {/* Slice body: triangle pointing up, curved bottom (crust) */}
      <path
        d="M 100 30 L 40 160 Q 100 180 160 160 Z"
        fill="url(#ps-sauce)"
      />
      {/* Sauce inner highlight */}
      <path
        d="M 100 44 L 56 152 Q 100 168 144 152 Z"
        fill="#C44617"
        opacity="0.55"
      />

      {/* Crust arc along the bottom */}
      <path
        d="M 40 160 Q 100 180 160 160 L 160 168 Q 100 188 40 168 Z"
        fill="url(#ps-crust)"
      />

      {/* Cheese drips */}
      <path
        d="M 70 132 Q 76 144 72 156"
        stroke="#EFC34A"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 110 138 Q 116 152 108 162"
        stroke="#FBF6EA"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />

      {/* Cheese blobs */}
      <ellipse cx="92" cy="98" rx="20" ry="10" fill="#FBF6EA" opacity="0.95" />
      <ellipse cx="112" cy="120" rx="22" ry="10" fill="#EFC34A" opacity="0.95" />
      <ellipse cx="84" cy="130" rx="14" ry="8" fill="#FBF6EA" opacity="0.9" />

      {/* Pepperoni */}
      <circle cx="100" cy="84" r="9" fill="#C44617" />
      <circle cx="100" cy="84" r="9" fill="#E76A3C" opacity="0.45" />
      <circle cx="120" cy="108" r="9" fill="#C44617" />
      <circle cx="120" cy="108" r="9" fill="#E76A3C" opacity="0.45" />
      <circle cx="78" cy="118" r="8" fill="#C44617" />

      {/* Basil */}
      <path d="M 102 102 Q 110 96 116 104 Q 110 110 102 102 Z" fill="#2D4A3D" />

      {/* outline */}
      <path
        d="M 100 30 L 40 160 Q 100 180 160 160 Z"
        fill="none"
        stroke="#7A2009"
        strokeWidth="1"
        opacity="0.35"
      />
    </svg>
  );
}

function CoffeeMug() {
  return (
    <svg viewBox="0 0 200 200" className="w-full h-full">
      <defs>
        <linearGradient id="mug-body" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FBF6EA" />
          <stop offset="100%" stopColor="#E8DFC4" />
        </linearGradient>
        <radialGradient id="mug-coffee" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#8A5A2E" />
          <stop offset="100%" stopColor="#3D1F0A" />
        </radialGradient>
      </defs>

      <ellipse cx="100" cy="184" rx="56" ry="5" fill="#0d1a14" opacity="0.3" />

      {/* steam */}
      <g opacity="0.6">
        <path
          d="M 78 38 Q 84 26 78 14"
          stroke="#FBF6EA"
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M 100 38 Q 106 22 100 6"
          stroke="#FBF6EA"
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M 122 38 Q 116 26 122 14"
          stroke="#FBF6EA"
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
        />
      </g>

      {/* mug handle */}
      <path
        d="M 152 80 Q 178 80 178 110 Q 178 140 152 140"
        stroke="url(#mug-body)"
        strokeWidth="14"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 152 90 Q 168 90 168 110 Q 168 130 152 130"
        stroke="#1C3027"
        strokeWidth="2"
        fill="none"
        opacity="0.15"
      />

      {/* mug body */}
      <rect x="46" y="58" width="110" height="120" rx="14" fill="url(#mug-body)" />
      <rect x="46" y="58" width="110" height="14" rx="7" fill="#D6BE82" />

      {/* coffee surface */}
      <ellipse cx="101" cy="68" rx="48" ry="9" fill="url(#mug-coffee)" />
      <ellipse cx="101" cy="65" rx="44" ry="6" fill="#5C3A1F" opacity="0.7" />

      {/* foam dots */}
      <ellipse cx="84" cy="65" rx="6" ry="2" fill="#FBF6EA" opacity="0.6" />
      <ellipse cx="118" cy="67" rx="5" ry="1.8" fill="#FBF6EA" opacity="0.55" />

      {/* heart on the mug — handmade vibe */}
      <path
        d="M 100 130 C 92 122 78 130 100 148 C 122 130 108 122 100 130 Z"
        fill="#D9531E"
        opacity="0.85"
      />

      {/* highlight */}
      <ellipse cx="64" cy="100" rx="6" ry="40" fill="#FBF6EA" opacity="0.4" />
    </svg>
  );
}

function BasilSprig() {
  return (
    <svg viewBox="0 0 200 200" className="w-full h-full">
      {/* stem */}
      <path
        d="M 100 180 Q 96 130 102 80 Q 108 40 100 20"
        stroke="#2D4A3D"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      {/* leaves */}
      <path d="M 102 50 Q 130 32 144 56 Q 124 72 102 50 Z" fill="#3A5C4C" />
      <path d="M 100 80 Q 70 70 60 96 Q 84 108 100 80 Z" fill="#2D4A3D" />
      <path d="M 102 110 Q 130 100 140 124 Q 116 134 102 110 Z" fill="#3A5C4C" />
      <path d="M 100 138 Q 74 130 64 152 Q 88 162 100 138 Z" fill="#2D4A3D" />
      {/* leaf vein highlights */}
      <path d="M 108 56 Q 122 50 138 60" stroke="#1A2D24" strokeWidth="0.8" fill="none" opacity="0.55" />
      <path d="M 96 86 Q 80 84 70 96" stroke="#15241D" strokeWidth="0.8" fill="none" opacity="0.55" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Wrapping each in a draggable, gently-floating motion.div           */
/* ------------------------------------------------------------------ */

/**
 * Wraps an SVG in a floating, draggable container that wanders around its
 * parent on its own. While the user is dragging it, the wandering stops; on
 * release it resumes drifting from wherever it was dropped.
 *
 *   xPath / yPath  → keyframe arrays of pixel offsets the item drifts through
 *   spin           → if true, rotates 360° continuously; otherwise gently sways
 *   spinDuration   → seconds for one full rotation (only used when spin=true)
 *   xDuration / yDuration  → how long each axis takes to traverse its path
 */
/**
 * Each item:
 *  - Wanders on its own through random points (within `wanderRange` of its initial spot).
 *  - Is fully draggable.
 *  - When THROWN, follows real velocity-based momentum, bounces off the container
 *    walls (because `dragConstraints` keeps it inside, `dragElastic` adds the spring),
 *    then keeps wandering from wherever it landed.
 *  - If `spin: true`, rotates 360° continuously regardless of drag state.
 */
function FloatingDraggable({
  children,
  initial,
  size = 120,
  containerRef,
  wanderRange = { x: 140, y: 90 },
  wanderSpeed = 9,          // base seconds per drift segment
  spin = false,
  spinDuration = 28,
  swayRange = 8,
  swayDuration = 7,
  // Where this item likes to live — coordinates in motion-value space
  // (offsets relative to the CSS anchor). When the wander loop is
  // active, it springs toward this point. So even if the user yanks
  // the item far away with a drag, the next drift segment pulls it
  // back home. Default is no bias (free wandering around the anchor).
  wanderHome = { x: 0, y: 0 },
  // 0 = no pull (pure random walk).  1 = jump straight home each step.
  // We default to a soft pull so it feels organic — about half of each
  // drift step is biased toward home.
  homePull = 0.45,
  ariaLabel,
}) {
  const [dragging, setDragging] = useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useMotionValue(0);

  /* ---- Continuous rotation / sway — independent of drag ----------- */
  useEffect(() => {
    if (spin) {
      const controls = animate(rotate, rotate.get() + 360, {
        duration: spinDuration,
        ease: "linear",
        repeat: Infinity,
        repeatType: "loop",
      });
      return () => controls.stop();
    }
    const controls = animate(
      rotate,
      [-swayRange / 2, swayRange / 2, -swayRange / 2],
      {
        duration: swayDuration,
        ease: "easeInOut",
        repeat: Infinity,
        repeatType: "loop",
      }
    );
    return () => controls.stop();
  }, [spin, spinDuration, swayRange, swayDuration, rotate]);

  /* ---- Random wandering on x/y when not being dragged ------------- */
  useEffect(() => {
    if (dragging) return;
    let cancelled = false;
    let activeX, activeY;

    const wanderLoop = async () => {
      // Give the throw / momentum animation a moment to settle.
      await new Promise((r) => setTimeout(r, 1100));
      if (cancelled) return;

      while (!cancelled) {
        const cx = x.get();
        const cy = y.get();
        // Random drift around the current position.
        const dx = (Math.random() - 0.5) * wanderRange.x * 1.2;
        const dy = (Math.random() - 0.5) * wanderRange.y * 1.4;
        // Plus a pull-toward-home — the further from home the item
        // currently is, the stronger the pull. This is what makes the
        // item drift back to its preferred zone after the user throws
        // it the other way.
        const pullX = (wanderHome.x - cx) * homePull;
        const pullY = (wanderHome.y - cy) * homePull;
        const targetX = Math.max(
          -wanderRange.x,
          Math.min(wanderRange.x, cx + dx + pullX)
        );
        const targetY = Math.max(
          -wanderRange.y,
          Math.min(wanderRange.y, cy + dy + pullY)
        );
        const duration = wanderSpeed + Math.random() * 4;

        activeX = animate(x, targetX, { duration, ease: "easeInOut" });
        activeY = animate(y, targetY, { duration, ease: "easeInOut" });

        try {
          await Promise.all([activeX.finished, activeY.finished]);
        } catch {
          /* cancelled mid-flight, fine */
        }
      }
    };

    wanderLoop();
    return () => {
      cancelled = true;
      activeX?.stop?.();
      activeY?.stop?.();
    };
  }, [
    dragging,
    wanderRange.x,
    wanderRange.y,
    wanderSpeed,
    wanderHome.x,
    wanderHome.y,
    homePull,
    x,
    y,
  ]);

  // Anchor either with `left` (default) or `right` (so we can pin items
  // to the right edge of the hero regardless of viewport width). When
  // `initial.right` is set, we ignore `initial.x`.
  const anchorStyle =
    initial.right !== undefined
      ? { right: initial.right, top: initial.y ?? initial.top ?? 0 }
      : { left: initial.x ?? 0, top: initial.y ?? 0 };

  return (
    <motion.div
      style={{
        position: "absolute",
        ...anchorStyle,
        width: size,
        height: size,
        x,
        y,
        rotate,
        cursor: dragging ? "grabbing" : "grab",
        touchAction: "none",
      }}
      drag
      dragConstraints={containerRef}
      dragElastic={0.6}
      dragMomentum
      dragTransition={{
        power: 0.6,
        timeConstant: 200,
        bounceStiffness: 320,
        bounceDamping: 16,
      }}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.95 }}
      onDragStart={() => setDragging(true)}
      onDragEnd={() => setDragging(false)}
      role="img"
      aria-label={ariaLabel}
      className="select-none"
    >
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* PUBLIC component — a scene of draggable, floating food             */
/* ------------------------------------------------------------------ */

export default function PlayfulFoodScene() {
  const containerRef = useRef(null);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[500px] min-h-[440px] overflow-hidden"
    >
      {/* helper hint — items live on the right; throw them and they
          drift back home */}
      <div className="absolute top-2 left-2 inline-flex items-center gap-1.5 bg-cream-50/15 border border-cream-50/15 backdrop-blur-sm rounded-full px-3 py-1 text-[10.5px] text-cream-50/80 z-30 pointer-events-none">
        <span className="h-1.5 w-1.5 rounded-full bg-ember-400 animate-pulse" />
        drag the food — it drifts back home ↩︎
      </div>

      {/* All four items are anchored to the RIGHT edge of the hero.
          `initial.right` pins each item that many px from the right
          (scales with viewport), and `wanderHome` keeps the drift
          biased toward x = 0 (i.e., back to the right anchor). So if
          the user yanks one to the left, the next wander step pulls
          it home. The wander range is asymmetric — items can stray
          farther LEFT than RIGHT of their anchor, since going right
          would push them off-screen. */}

      {/* The hero pizza — rotates continuously, drifts gently */}
      <FloatingDraggable
        containerRef={containerRef}
        initial={{ right: 120, y: 50 }}
        size={200}
        wanderRange={{ x: 160, y: 80 }}
        wanderHome={{ x: 0, y: 0 }}
        homePull={0.4}
        wanderSpeed={11}
        spin
        spinDuration={28}
        ariaLabel="Pizza with one slice missing"
      >
        <PizzaWithMissingSlice />
      </FloatingDraggable>

      {/* Single slice — playful, larger drift, bigger sway */}
      <FloatingDraggable
        containerRef={containerRef}
        initial={{ right: 60, y: 280 }}
        size={130}
        wanderRange={{ x: 180, y: 100 }}
        wanderHome={{ x: 0, y: 0 }}
        homePull={0.5}
        wanderSpeed={7}
        swayRange={24}
        swayDuration={5}
        ariaLabel="Pizza slice"
      >
        <PizzaSlice />
      </FloatingDraggable>

      {/* Coffee mug — slow, subtle drift, slight rocking */}
      <FloatingDraggable
        containerRef={containerRef}
        initial={{ right: 240, y: 350 }}
        size={130}
        wanderRange={{ x: 160, y: 80 }}
        wanderHome={{ x: 0, y: 0 }}
        homePull={0.45}
        wanderSpeed={10}
        swayRange={10}
        swayDuration={7}
        ariaLabel="Steaming coffee mug"
      >
        <CoffeeMug />
      </FloatingDraggable>

      {/* Basil — most freedom of movement, swings wider */}
      <FloatingDraggable
        containerRef={containerRef}
        initial={{ right: 40, y: 30 }}
        size={100}
        wanderRange={{ x: 200, y: 110 }}
        wanderHome={{ x: 0, y: 0 }}
        homePull={0.45}
        wanderSpeed={6}
        swayRange={32}
        swayDuration={4.5}
        ariaLabel="Basil sprig"
      >
        <BasilSprig />
      </FloatingDraggable>
    </div>
  );
}

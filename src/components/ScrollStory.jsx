import { useRef } from "react";
import { motion, useScroll, useTransform, useSpring } from "framer-motion";
import { BasilLeaf, Tomato, ChiliPepper } from "./FoodIllustrations";

/**
 * ScrollStory — a sticky, three-chapter scroll sequence.
 *
 * The outer section is 300vh tall. Inside it a 100vh sticky stage
 * pins to the viewport while you scroll past. A single `useScroll`
 * on the outer section drives EVERY animation below, so the whole
 * sequence plays out as one continuous film: typography fades
 * between chapters, the central plate scales + rotates, ingredients
 * swirl in, and finally a circle of avatars appears around the plate.
 *
 * The chapter ranges below are tuned so the transitions line up
 * with the three heading swaps (write → cook → share).
 */

// Helper: fade a thing in during [a, b] and out during [b, c].
const fadeWindow = (a, b, c) => [a, b, c].map((x) => x);

export default function ScrollStory() {
  const sectionRef = useRef(null);

  // scrollYProgress goes 0 → 1 as the top of the section leaves the
  // top of the viewport AND the bottom reaches the top.
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  // Springed progress makes the derived transforms less jittery on
  // trackpads / smooth-scroll mice.
  const p = useSpring(scrollYProgress, { stiffness: 80, damping: 20, mass: 0.6 });

  /* ---------- Plate: scale + rotate across the whole sequence ----
     Chapter 3 shrinks the plate a touch so the avatar ring + headline
     stop fighting for the same vertical band. */
  const plateScale = useTransform(p, [0, 0.3, 0.6, 0.85, 1], [0.78, 1.0, 1.05, 0.88, 0.85]);
  const plateRot   = useTransform(p, [0, 1], [-6, 6]);
  // Keeps the plate in the upper half of the stage so the chapter
  // copy at the bottom always gets clear real estate.
  const plateY     = useTransform(p, [0, 0.3, 0.6, 1], [-50, -40, -40, -90]);

  /* ---------- Chapter text windows (0..1 scroll range) ----------- */
  // Chapter 1: 0.00 – 0.33    — "write it down"
  // Chapter 2: 0.33 – 0.66    — "cook together"
  // Chapter 3: 0.66 – 1.00    — "share the table"
  const c1Opacity = useTransform(p, fadeWindow(0.00, 0.10, 0.28), [0, 1, 0]);
  const c2Opacity = useTransform(p, fadeWindow(0.30, 0.45, 0.62), [0, 1, 0]);
  const c3Opacity = useTransform(p, fadeWindow(0.65, 0.80, 1.00), [0, 1, 1]);

  const c1Y = useTransform(p, [0.00, 0.28], [30, -30]);
  const c2Y = useTransform(p, [0.30, 0.62], [40, -40]);
  const c3Y = useTransform(p, [0.65, 1.00], [40, -20]);

  /* ---------- Ingredients (chapter 2) swirl in -------------------- */
  // Each ingredient starts off-stage, drifts to its orbit position,
  // then stays as part of the final composition.
  const ingProgress = useTransform(p, [0.28, 0.58], [0, 1]);
  const ingOpacity  = useTransform(p, [0.26, 0.42, 0.95, 1.0], [0, 1, 1, 0.8]);

  const tomatoX   = useTransform(ingProgress, [0, 1], [-220, -160]);
  const tomatoY   = useTransform(ingProgress, [0, 1], [-260,  -90]);
  const tomatoRot = useTransform(ingProgress, [0, 1], [-45,   -8]);

  const basilX    = useTransform(ingProgress, [0, 1], [ 240,  150]);
  const basilY    = useTransform(ingProgress, [0, 1], [-220,  -70]);
  const basilRot  = useTransform(ingProgress, [0, 1], [ 60,   14]);

  const chiliX    = useTransform(ingProgress, [0, 1], [ 260,  170]);
  const chiliY    = useTransform(ingProgress, [0, 1], [ 240,  110]);
  const chiliRot  = useTransform(ingProgress, [0, 1], [-30,    6]);

  const basil2X   = useTransform(ingProgress, [0, 1], [-260, -170]);
  const basil2Y   = useTransform(ingProgress, [0, 1], [ 220,   95]);
  const basil2Rot = useTransform(ingProgress, [0, 1], [ 40,  -16]);

  /* ---------- Community (chapter 3): avatar ring ----------------- */
  const avatarsP   = useTransform(p, [0.60, 0.90], [0, 1]);
  const ringScale  = useTransform(avatarsP, [0, 1], [0.6, 1]);
  const ringOpacity= useTransform(p, [0.58, 0.72], [0, 1]);

  /* ---------- Painted backdrop parallax --------------------------- */
  const bgY = useTransform(p, [0, 1], [0, -120]);

  /* ---------- Chapter progress ticker (right rail) --------------- */
  const tickerY = useTransform(p, [0, 1], [0, 1]);

  return (
    <section
      ref={sectionRef}
      className="relative bg-cream-200"
      style={{ height: "300vh" }}
      aria-label="How CookBook works"
    >
      {/* soft top wave so the handoff from Hero reads as one brushstroke */}
      <svg
        className="absolute -top-px left-0 w-full pointer-events-none z-10"
        viewBox="0 0 1440 80"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{ height: "60px" }}
      >
        <path
          d="M0,55 C200,15 380,75 620,40 C840,10 1040,70 1260,35 C1340,20 1400,45 1440,35 L1440,0 L0,0 Z"
          fill="rgb(var(--c-cream-100))"
        />
      </svg>

      {/* Mirror wave at the bottom — hands the composition back to the
          Features section below without a hard color seam. */}
      <svg
        className="absolute -bottom-px left-0 w-full pointer-events-none z-20"
        viewBox="0 0 1440 80"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{ height: "60px" }}
      >
        <path
          d="M0,25 C200,65 380,5 620,40 C840,70 1040,10 1260,45 C1340,60 1400,35 1440,45 L1440,80 L0,80 Z"
          fill="rgb(var(--c-cream-200))"
        />
      </svg>

      {/* The pinned stage — stays glued to the viewport while the outer
          section's 300vh of scroll happens. */}
      <div className="sticky top-0 h-screen overflow-hidden">
        {/* --- painted backdrop (parallax) --- */}
        <motion.div
          style={{ y: bgY }}
          className="absolute inset-x-0 top-0 h-[120%] pointer-events-none"
        >
          <PaintedStageBg />
        </motion.div>

        {/* --- chapter pill at top --- */}
        <div className="absolute top-8 left-0 right-0 z-30 flex justify-center">
          <div className="inline-flex items-center gap-2 bg-cream-50/80 backdrop-blur-sm border border-forest-500/10 rounded-full px-4 py-1.5 text-[11px] tracking-[0.18em] uppercase text-forest-700/70 shadow-soft">
            <span className="h-1.5 w-1.5 rounded-full bg-ember-500" />
            how cookbook works
          </div>
        </div>

        {/* --- right rail: 3-dot progress indicator --- */}
        <div className="absolute top-1/2 -translate-y-1/2 right-6 sm:right-10 z-30 hidden md:flex flex-col items-center gap-3">
          <ChapterDot label="write"  activeAt={[0.00, 0.28]} p={p} />
          <div className="relative h-16 w-px bg-forest-500/15 overflow-hidden">
            <motion.div
              style={{ scaleY: tickerY, transformOrigin: "top" }}
              className="absolute inset-0 bg-ember-500"
            />
          </div>
          <ChapterDot label="cook"   activeAt={[0.33, 0.62]} p={p} />
          <div className="relative h-16 w-px bg-forest-500/15 overflow-hidden">
            <motion.div
              style={{ scaleY: tickerY, transformOrigin: "top" }}
              className="absolute inset-0 bg-ember-500"
            />
          </div>
          <ChapterDot label="share"  activeAt={[0.66, 1.00]} p={p} />
        </div>

        {/* --- center stage: the plate --- */}
        <div className="relative z-20 h-full flex items-center justify-center px-4">
          <motion.div
            style={{ scale: plateScale, rotate: plateRot, y: plateY }}
            className="relative w-[320px] h-[320px] sm:w-[420px] sm:h-[420px]"
          >
            <PlateSVG />

            {/* ingredients orbit (chapter 2 → 3) */}
            <motion.div
              style={{ x: tomatoX, y: tomatoY, rotate: tomatoRot, opacity: ingOpacity }}
              className="absolute top-1/2 left-1/2 -ml-6 -mt-6 w-12 h-12"
            >
              <Tomato />
            </motion.div>
            <motion.div
              style={{ x: basilX, y: basilY, rotate: basilRot, opacity: ingOpacity }}
              className="absolute top-1/2 left-1/2 -ml-8 -mt-8 w-16 h-16"
            >
              <BasilLeaf />
            </motion.div>
            <motion.div
              style={{ x: chiliX, y: chiliY, rotate: chiliRot, opacity: ingOpacity }}
              className="absolute top-1/2 left-1/2 -ml-5 -mt-5 w-10 h-10"
            >
              <ChiliPepper />
            </motion.div>
            <motion.div
              style={{ x: basil2X, y: basil2Y, rotate: basil2Rot, opacity: ingOpacity }}
              className="absolute top-1/2 left-1/2 -ml-7 -mt-7 w-14 h-14"
            >
              <BasilLeaf flip />
            </motion.div>

            {/* community ring (chapter 3) */}
            <motion.div
              style={{ opacity: ringOpacity, scale: ringScale }}
              className="absolute inset-0 pointer-events-none"
              aria-hidden="true"
            >
              <AvatarRing />
            </motion.div>
          </motion.div>
        </div>

        {/* --- text layer: chapters cross-fade in the same spot ---- */}
        <div className="absolute inset-x-0 bottom-20 sm:bottom-24 z-30 flex justify-center px-6 pointer-events-none">
          <div className="relative w-full max-w-xl min-h-[160px] text-center">
            <Chapter
              opacity={c1Opacity}
              y={c1Y}
              eyebrow="chapter 1 — write it down"
              title={<>Start with a <span className="italic text-ember-500">memory.</span></>}
              body="Grandma's dal. The pasta your flatmate made at 2 a.m. The chai you can't stop thinking about. Jot the recipe, add a photo, tell the story."
            />
            <Chapter
              opacity={c2Opacity}
              y={c2Y}
              eyebrow="chapter 2 — cook together"
              title={<>Timers that <span className="italic text-ember-500">follow</span> you.</>}
              body="Tap any step like 'simmer 8 min' to start a timer. Switch tabs, scroll on — it keeps counting and chimes when it's ready. The kitchen keeps up."
            />
            <Chapter
              opacity={c3Opacity}
              y={c3Y}
              eyebrow="chapter 3 — share the table"
              title={<>A kitchen full of <span className="italic text-ember-500">real</span> people.</>}
              body="Follow home cooks you'd actually invite over. Rate, comment, remix. Every recipe arrives with the faces that made it."
            />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================== */
/* Sub-components                                                 */
/* ============================================================== */

function Chapter({ opacity, y, eyebrow, title, body }) {
  return (
    <motion.div
      style={{ opacity, y }}
      className="absolute inset-0 flex flex-col items-center"
    >
      {/* soft cream wash behind the text so contrast holds when the
          plate glow bleeds this far down */}
      <div className="absolute inset-x-4 inset-y-0 bg-gradient-to-t from-cream-100 via-cream-100/80 to-transparent rounded-[2rem] -z-10" />
      <p className="font-hand text-ember-500 text-lg sm:text-xl mb-2 tracking-wide relative">
        ~ {eyebrow} ~
      </p>
      <h3 className="font-serif text-3xl sm:text-5xl text-forest-700 leading-[1.05] relative">
        {title}
      </h3>
      <p className="mt-4 text-forest-500/85 text-[14px] sm:text-[15px] leading-relaxed max-w-md relative">
        {body}
      </p>
    </motion.div>
  );
}

function ChapterDot({ label, activeAt, p }) {
  const [a, b] = activeAt;
  const active = useTransform(p, [a - 0.02, a, b, b + 0.02], [0, 1, 1, 0]);
  const scale  = useTransform(active, [0, 1], [1, 1.5]);
  return (
    <div className="flex items-center gap-2 flex-row-reverse">
      <motion.span
        style={{ scale }}
        className="relative h-2.5 w-2.5 rounded-full bg-forest-500/30"
      >
        <motion.span
          style={{ opacity: active }}
          className="absolute inset-0 rounded-full bg-ember-500"
        />
      </motion.span>
      <motion.span
        style={{ opacity: active }}
        className="font-hand text-ember-500 text-sm"
      >
        {label}
      </motion.span>
    </div>
  );
}

/* A painted ceramic plate SVG — matches the hero bowl's palette. */
function PlateSVG() {
  return (
    <svg viewBox="0 0 400 400" className="w-full h-full drop-shadow-[0_30px_40px_rgba(10,20,15,0.35)]" aria-hidden="true">
      <defs>
        <radialGradient id="plateRim" cx="50%" cy="45%" r="55%">
          <stop offset="0%"  stopColor="#FAF2DF" />
          <stop offset="70%" stopColor="#F2E6CB" />
          <stop offset="100%" stopColor="#D9C8A5" />
        </radialGradient>
        <radialGradient id="plateWell" cx="50%" cy="48%" r="38%">
          <stop offset="0%"  stopColor="#F7EBD1" />
          <stop offset="100%" stopColor="#E7D4A8" />
        </radialGradient>
        <filter id="plateGrain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="4" />
          <feColorMatrix values="0 0 0 0 0.3  0 0 0 0 0.24  0 0 0 0 0.15  0 0 0 0.15 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
      </defs>
      {/* shadow pool */}
      <ellipse cx="200" cy="330" rx="150" ry="18" fill="#000" opacity="0.18" />
      {/* outer rim */}
      <circle cx="200" cy="200" r="175" fill="url(#plateRim)" />
      {/* decorative rim ring */}
      <circle cx="200" cy="200" r="168" fill="none" stroke="#C2410C" strokeOpacity="0.35" strokeWidth="1.2" strokeDasharray="2 4" />
      {/* inner well */}
      <circle cx="200" cy="200" r="130" fill="url(#plateWell)" />
      <circle cx="200" cy="200" r="130" fill="url(#plateWell)" filter="url(#plateGrain)" opacity="0.5" />
      {/* subtle hand-painted brush ring */}
      <circle cx="200" cy="200" r="125" fill="none" stroke="#2D4A3D" strokeOpacity="0.18" strokeWidth="2" />
      {/* steam curls */}
      <g opacity="0.35" stroke="#FFFFFF" strokeWidth="2" fill="none" strokeLinecap="round">
        <path d="M 170 150 C 160 130, 180 115, 170 95" />
        <path d="M 200 145 C 190 125, 210 108, 200 85" />
        <path d="M 230 150 C 220 130, 240 115, 230 95" />
      </g>
    </svg>
  );
}

/* A ring of 7 little avatar dots that materialize around the plate. */
function AvatarRing() {
  const colors = ["#D9531E", "#3A5C4C", "#EFC34A", "#A8BE93", "#C2410C", "#2D4A3D", "#F7E9D4"];
  const initials = ["M", "R", "A", "S", "K", "J", "N"];
  const n = colors.length;
  return (
    <svg viewBox="-220 -220 440 440" className="w-full h-full" aria-hidden="true">
      {colors.map((c, i) => {
        const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
        const r = 180;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <circle r="22" fill="#FAF2DF" />
            <circle r="18" fill={c} />
            <text
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily="Inter, sans-serif"
              fontSize="14"
              fontWeight="600"
              fill="#FAF2DF"
            >
              {initials[i]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* Warm linen-table backdrop — same cream palette as the sections
   around it, so ScrollStory reads as the same page rather than an
   interlude. Soft butter/sage/ember/peach washes echo the feature
   card colors; a light paper grain keeps the matte painted feel. */
function PaintedStageBg() {
  return (
    <svg
      className="w-full h-full"
      viewBox="0 0 1500 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="stageWash" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%"   stopColor="rgb(var(--c-cream-100))" stopOpacity="1" />
          <stop offset="55%"  stopColor="rgb(var(--c-cream-200))" stopOpacity="1" />
          <stop offset="100%" stopColor="rgb(var(--c-cream-200))" stopOpacity="1" />
        </linearGradient>
        {/* Tinted paper grain — warm beige, NOT green, so it blends
            with the cream sections instead of darkening them. */}
        <filter id="stageGrain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="2" seed="11" />
          <feColorMatrix values="0 0 0 0 0.70  0 0 0 0 0.55  0 0 0 0 0.32  0 0 0 0.08 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        {/* Soft halo pooled under the plate — like a tabletop spotlight. */}
        <radialGradient id="plateSpot" cx="50%" cy="52%" r="38%">
          <stop offset="0%"   stopColor="#FFFFFF" stopOpacity="0.55" />
          <stop offset="60%"  stopColor="#FAE7C6" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#F7E9D4" stopOpacity="0"    />
        </radialGradient>
      </defs>

      <rect width="1500" height="900" fill="url(#stageWash)" />

      {/* Warm atmospheric blobs matching feature-card colors. */}
      <ellipse cx="220"  cy="180" rx="360" ry="190" fill="#EFC34A" opacity="0.28" />
      <ellipse cx="1300" cy="740" rx="420" ry="220" fill="#A8BE93" opacity="0.30" />
      <ellipse cx="850"  cy="160" rx="300" ry="150" fill="#F0B88C" opacity="0.26" />
      <ellipse cx="180"  cy="780" rx="260" ry="140" fill="#D9531E" opacity="0.10" />
      <ellipse cx="1120" cy="260" rx="200" ry="110" fill="#A8BE93" opacity="0.22" />

      {/* Glow pool under the plate's resting position — kept narrow so
          the chapter text below the plate still has strong contrast. */}
      <ellipse cx="750" cy="400" rx="340" ry="180" fill="url(#plateSpot)" />

      {/* Paper grain. */}
      <rect width="1500" height="900" fill="#8A6A3A" filter="url(#stageGrain)" opacity="0.9" />

      {/* Faint painted brush streaks — hand-drawn table horizon feel. */}
      <g opacity="0.14" stroke="#B38B4F" strokeWidth="1.5" fill="none">
        <path d="M 40 220 C 260 200, 460 240, 700 210" />
        <path d="M 820 640 C 1020 620, 1220 660, 1460 630" />
      </g>
      <g opacity="0.10" stroke="#2D4A3D" strokeWidth="2" fill="none">
        <path d="M 60 420 C 320 400, 580 440, 900 410" />
      </g>
    </svg>
  );
}

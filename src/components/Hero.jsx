import { useRef } from "react";
import { motion, useScroll, useTransform, useSpring } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, Star, Heart, Clock } from "lucide-react";
import {
  PastaBowl,
  BasilLeaf,
  Tomato,
  ChiliPepper,
} from "./FoodIllustrations";

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.15 + i * 0.08, duration: 0.7, ease: "easeOut" },
  }),
};

/**
 * Organic, painted hero background.
 * One SVG that:
 *   - draws an asymmetric blob spanning the full viewport width
 *   - has uneven wavy top & bottom edges (different amplitudes)
 *   - includes a subtle painted/grain texture filter
 *   - slightly overflows left/right beyond the natural section box
 */
function PaintedBackdrop() {
  return (
    <svg
      className="absolute inset-x-[-4%] top-0 w-[108%] h-full pointer-events-none select-none"
      viewBox="0 0 1500 820"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        {/* matte dark green — very flat tonal range, no glossy highlights */}
        <linearGradient id="heroGreen" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%"   style={{ stopColor: "var(--hero-grad-from)" }} />
          <stop offset="60%"  style={{ stopColor: "var(--hero-grad-via)" }} />
          <stop offset="100%" style={{ stopColor: "var(--hero-grad-to)" }} />
        </linearGradient>

        {/* matte paper grain — slightly stronger so the surface feels textile */}
        <filter id="grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.9"
            numOctaves="2"
            seed="7"
          />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0.06
                    0 0 0 0 0.14
                    0 0 0 0 0.11
                    0 0 0 0.55 0"
          />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>

        {/* soft brush edge */}
        <filter id="brushEdge" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence baseFrequency="0.012" numOctaves="2" seed="3" />
          <feDisplacementMap in="SourceGraphic" scale="22" />
        </filter>

        {/* very subtle vignette — no bright center, only soft corner darkening */}
        <radialGradient id="heroVignette" cx="50%" cy="50%" r="70%">
          <stop offset="0%"   style={{ stopColor: "var(--hero-grad-to)" }} stopOpacity="0" />
          <stop offset="75%"  style={{ stopColor: "var(--hero-vignette-mid)" }} stopOpacity="0.15" />
          <stop offset="100%" style={{ stopColor: "var(--hero-vignette-edge)" }} stopOpacity="0.45" />
        </radialGradient>

        <clipPath id="heroClip" clipPathUnits="userSpaceOnUse">
          {/*
            Asymmetric painted blob.
            Top edge: gentle wavy ridge.
            Bottom edge: deeper undulations, off-balance.
          */}
          <path
            d="
              M 0,55
              C 130,10 270,95 410,55
              C 540,18 660,90 830,50
              C 990,15 1130,80 1280,40
              C 1380,15 1450,60 1500,30
              L 1500,720
              C 1380,790 1240,690 1080,760
              C 940,820 800,700 640,770
              C 500,820 360,690 220,760
              C 110,810 40,720 0,760
              Z
            "
          />
        </clipPath>
      </defs>

      {/* Painted base — with brush-edge distortion */}
      <g clipPath="url(#heroClip)">
        <rect width="1500" height="820" fill="url(#heroGreen)" />

        {/* very low-contrast tonal variation — keeps the surface matte */}
        <ellipse cx="220" cy="170" rx="280" ry="140" style={{ fill: "var(--hero-blob-1)" }} opacity="0.4" />
        <ellipse cx="1280" cy="640" rx="320" ry="160" style={{ fill: "var(--hero-blob-2)" }} opacity="0.5" />
        <ellipse cx="380" cy="700" rx="240" ry="100" style={{ fill: "var(--hero-blob-3)" }} opacity="0.4" />

        {/* vignette */}
        <rect width="1500" height="820" fill="url(#heroVignette)" />

        {/* grain layer — pure desaturated noise for the matte texture */}
        <rect
          width="1500"
          height="820"
          fill="#2A4439"
          filter="url(#grain)"
          opacity="0.7"
        />

        {/* faint painted brush streaks — desaturated, low opacity */}
        <g opacity="0.1" stroke="#3A5C4C" strokeWidth="2" fill="none">
          <path d="M 60 120 C 240 90, 420 140, 620 110" />
          <path d="M 900 540 C 1080 520, 1260 560, 1420 530" />
        </g>
        <g opacity="0.1" stroke="#1A2D24" strokeWidth="3" fill="none">
          <path d="M 200 360 C 420 340, 640 380, 880 350" />
          <path d="M 700 700 C 900 680, 1100 720, 1300 690" />
        </g>
      </g>

      {/* faint painted edge — barely visible, matte */}
      <g opacity="0.18" filter="url(#brushEdge)">
        <path
          d="M 0,55 C 130,10 270,95 410,55 C 540,18 660,90 830,50 C 990,15 1130,80 1280,40 C 1380,15 1450,60 1500,30"
          stroke="#3A5C4C"
          strokeWidth="2"
          fill="none"
        />
        <path
          d="M 0,760 C 110,810 220,760 360,690 C 500,820 640,770 800,700 C 940,820 1080,760 1240,690 C 1380,790 1500,720 1500,720"
          stroke="#15241D"
          strokeWidth="3"
          fill="none"
        />
      </g>
    </svg>
  );
}

export default function Hero() {
  const sectionRef = useRef(null);

  // scroll-linked parallax — the hero stays "in frame" a bit longer
  // as you scroll past, so the handoff into ScrollStory below feels
  // like one continuous camera pan.
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const pSmooth = useSpring(scrollYProgress, {
    stiffness: 80, damping: 20, mass: 0.6,
  });
  const bgY     = useTransform(pSmooth, [0, 1], [0,   -80]);
  const bowlY   = useTransform(pSmooth, [0, 1], [0,  -140]);
  const bowlRot = useTransform(pSmooth, [0, 1], [0,     8]);
  const copyY   = useTransform(pSmooth, [0, 1], [0,    40]);
  const copyOp  = useTransform(pSmooth, [0, 0.6, 1], [1, 0.6, 0.15]);
  const cardsY  = useTransform(pSmooth, [0, 1], [0,   -70]);
  const indicatorOp = useTransform(pSmooth, [0, 0.15], [1, 0]);

  return (
    <section ref={sectionRef} className="painted-hero relative pt-2 sm:pt-4 pb-24 sm:pb-28 overflow-visible">
      {/* Organic painted backdrop spans wider than content */}
      <div className="relative w-full">
        <div className="relative min-h-[610px] sm:min-h-[650px] px-4 sm:px-8">
          <motion.div style={{ y: bgY }} className="absolute inset-0 pointer-events-none">
            <PaintedBackdrop />
          </motion.div>

          {/* Tiny scattered decorative elements outside the painted shape */}
          <motion.div
            animate={{ y: [0, -8, 0], rotate: [0, 10, 0] }}
            transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
            className="absolute top-4 left-[8%] w-8 h-8 opacity-90 z-10"
          >
            <BasilLeaf flip />
          </motion.div>
          <motion.div
            animate={{ y: [0, 10, 0], rotate: [0, -8, 0] }}
            transition={{ repeat: Infinity, duration: 7, ease: "easeInOut" }}
            className="absolute -bottom-4 right-[12%] w-9 h-9 opacity-90 z-10"
          >
            <Tomato />
          </motion.div>
          <motion.div
            animate={{ y: [0, -12, 0], rotate: [0, 6, 0] }}
            transition={{ repeat: Infinity, duration: 8, ease: "easeInOut" }}
            className="absolute top-[42%] left-[3%] w-10 h-10 opacity-80 z-10 hidden md:block"
          >
            <BasilLeaf />
          </motion.div>

          {/* Content */}
          <div className="relative z-20 mx-auto max-w-7xl pt-12 sm:pt-16 pb-8">
            <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* LEFT */}
              <motion.div style={{ y: copyY, opacity: copyOp }} className="lg:col-span-6 relative">
                <motion.p
                  initial="hidden"
                  animate="show"
                  variants={fadeUp}
                  className="font-hand text-ember-400 text-2xl sm:text-3xl mb-5"
                >
                  ~ a recipe for everyone ~
                </motion.p>

                <motion.h1
                  initial="hidden"
                  animate="show"
                  custom={1}
                  variants={fadeUp}
                  className="font-serif leading-[0.95] text-5xl sm:text-6xl md:text-7xl text-cream-50"
                >
                  Cook
                  <br />
                  <span className="italic text-ember-400">together,</span>
                  <br />
                  eat <span className="italic text-ember-400">happier.</span>
                </motion.h1>

                <motion.p
                  initial="hidden"
                  animate="show"
                  custom={2}
                  variants={fadeUp}
                  className="mt-7 max-w-md text-cream-50/75 text-[15px] leading-relaxed"
                >
                  Share heirloom recipes, swap cooking tips, and discover dishes
                  from home cooks across every kitchen. No food critics. Just
                  real flavor, real stories.
                </motion.p>

                <motion.div
                  initial="hidden"
                  animate="show"
                  custom={3}
                  variants={fadeUp}
                  className="mt-9 flex flex-wrap items-center gap-4"
                >
                  <Link to="/signup" className="btn-primary">
                    Start sharing
                    <ArrowRight size={16} />
                  </Link>
                </motion.div>

                {/* tiny floating decoration near copy */}
                <motion.div
                  animate={{ y: [0, -8, 0], rotate: [0, -6, 0] }}
                  transition={{
                    repeat: Infinity,
                    duration: 6.5,
                    ease: "easeInOut",
                  }}
                  className="hidden sm:block absolute -bottom-10 left-44 w-10 h-10 opacity-90"
                >
                  <ChiliPepper />
                </motion.div>
              </motion.div>

              {/* RIGHT — pasta plate overlapping the painted shape */}
              <motion.div style={{ y: cardsY }} className="lg:col-span-6 relative min-h-[375px]">
                {/* loose scattered basil around the bowl */}
                <motion.div
                  animate={{ y: [0, -10, 0], rotate: [0, 8, 0] }}
                  transition={{
                    repeat: Infinity,
                    duration: 6,
                    ease: "easeInOut",
                  }}
                  className="absolute top-0 right-0 w-14 h-14 sm:w-16 sm:h-16 opacity-95 z-20"
                >
                  <BasilLeaf />
                </motion.div>
                <motion.div
                  animate={{ y: [0, 8, 0], rotate: [0, -10, 0] }}
                  transition={{
                    repeat: Infinity,
                    duration: 7,
                    ease: "easeInOut",
                  }}
                  className="absolute top-32 -left-2 w-12 h-12 opacity-95 z-20"
                >
                  <BasilLeaf flip />
                </motion.div>
                <motion.div
                  animate={{ y: [0, -12, 0] }}
                  transition={{
                    repeat: Infinity,
                    duration: 8,
                    ease: "easeInOut",
                  }}
                  className="absolute bottom-10 right-10 w-12 h-12 opacity-95 z-20"
                >
                  <BasilLeaf />
                </motion.div>
                <motion.div
                  animate={{ y: [0, 10, 0], rotate: [0, 12, 0] }}
                  transition={{
                    repeat: Infinity,
                    duration: 7,
                    ease: "easeInOut",
                  }}
                  className="absolute top-10 left-10 w-11 h-11 opacity-95 z-20"
                >
                  <Tomato />
                </motion.div>

                {/* The pasta bowl — SVG illustration matching the editorial,
                    painterly style of the rest of the page. Outer wrapper
                    carries the scroll-linked parallax (y + slight tilt);
                    inner wrappers carry the entrance animation and the
                    endless idle float so the three motions don't fight. */}
                <motion.div
                  style={{ y: bowlY, rotate: bowlRot }}
                  className="relative mx-auto aspect-square w-[88%] max-w-[480px] z-10"
                >
                  <motion.div
                    initial={{ opacity: 0, scale: 0.92, rotate: -3 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    transition={{ duration: 0.9, ease: "easeOut" }}
                    className="absolute inset-0"
                  >
                    <motion.div
                      animate={{ y: [0, -10, 0] }}
                      transition={{
                        repeat: Infinity,
                        duration: 6,
                        ease: "easeInOut",
                      }}
                      className="absolute inset-0 drop-shadow-[0_30px_40px_rgba(10,20,15,0.45)]"
                    >
                      <PastaBowl className="w-full h-full" />
                    </motion.div>
                  </motion.div>
                </motion.div>

                {/* Floating recipe info card — scattered, slightly tilted */}
                <motion.div
                  initial={{ opacity: 0, y: -14, rotate: -6 }}
                  animate={{ opacity: 1, y: 0, rotate: -3 }}
                  transition={{ delay: 0.7, duration: 0.7 }}
                  whileHover={{ rotate: 0, y: -4 }}
                  className="absolute top-6 left-0 sm:left-2 lg:-left-4 bg-cream-50 rounded-3xl pl-3 pr-5 py-3 shadow-float border border-forest-500/10 flex items-center gap-3 min-w-[210px] z-30"
                >
                  <div className="h-9 w-9 rounded-2xl bg-ember-500/15 grid place-items-center text-base">
                    🍝
                  </div>
                  <div className="leading-tight">
                    <div className="text-[10px] text-forest-500/60 uppercase tracking-wider">
                      @KitchenDiaries
                    </div>
                    <div className="text-forest-700 text-sm font-medium">
                      Spicy Arrabbiata Pasta
                    </div>
                    <div className="mt-1 flex items-center gap-3 text-[11px] text-forest-500/70">
                      <span className="inline-flex items-center gap-1">
                        <Heart size={11} className="text-ember-500" />
                        2.4K
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock size={11} />
                        22 mins
                      </span>
                    </div>
                  </div>
                </motion.div>

                {/* Floating popular tip card */}
                <motion.div
                  initial={{ opacity: 0, y: 18, rotate: 4 }}
                  animate={{ opacity: 1, y: 0, rotate: 2 }}
                  transition={{ delay: 0.9, duration: 0.7 }}
                  whileHover={{ rotate: 0, y: -4 }}
                  className="absolute bottom-2 right-0 sm:right-2 lg:-right-4 bg-cream-50 rounded-3xl px-4 py-3 shadow-float border border-forest-500/10 max-w-[230px] z-30"
                >
                  <div className="flex items-center gap-1.5 text-[11px] text-ember-500 mb-1.5 font-medium">
                    <Star size={11} fill="currentColor" />
                    Popular tip
                  </div>
                  <div className="text-forest-700 text-[13px] leading-snug">
                    Try adding grilled chicken or roasted veggies
                  </div>
                  <div className="mt-2.5 flex items-center gap-1.5">
                    <div className="flex -space-x-1.5">
                      {["#D9531E", "#3A5C4C", "#EFC34A", "#A8BE93"].map(
                        (c, i) => (
                          <span
                            key={i}
                            style={{ background: c }}
                            className="h-5 w-5 rounded-full border-2 border-cream-50"
                          />
                        )
                      )}
                    </div>
                    <span className="text-[11px] text-forest-500/70">+24</span>
                  </div>
                </motion.div>
              </motion.div>
            </div>
          </div>

          {/* Scroll-down indicator — fades out as soon as the reader
              scrolls. Sits just below the hero content so it doesn't
              fight the floating cards. */}
          <motion.div
            style={{ opacity: indicatorOp }}
            className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center text-cream-50/70 pointer-events-none"
          >
            <span className="font-hand text-[13px] tracking-wide text-ember-400 mb-1">
              scroll the story
            </span>
            <motion.div
              animate={{ y: [0, 6, 0], opacity: [0.6, 1, 0.6] }}
              transition={{ repeat: Infinity, duration: 1.8, ease: "easeInOut" }}
              className="h-7 w-5 rounded-full border border-cream-50/50 grid place-items-start pt-1"
            >
              <motion.span
                animate={{ y: [0, 6, 0] }}
                transition={{ repeat: Infinity, duration: 1.8, ease: "easeInOut" }}
                className="h-1.5 w-1 rounded-full bg-cream-50/80"
              />
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

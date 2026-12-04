import { motion } from "framer-motion";
import { Flame } from "lucide-react";
import { ScrollReveal, ScrollFloat } from "./scroll";
import { BasilLeaf, Tomato, ChiliPepper } from "./FoodIllustrations";

/* ------------------------------------------------------------------ */
/* Tiny illustrations centered inside each polaroid card              */
/* ------------------------------------------------------------------ */
function DalBowl({ className = "" }) {
  return (
    <svg viewBox="0 0 200 200" className={className}>
      <defs>
        <radialGradient id="dalGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#A05428" />
          <stop offset="100%" stopColor="#3A1F0A" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="155" rx="80" ry="10" fill="#1c3027" opacity="0.4" />
      <circle cx="100" cy="100" r="78" fill="#FBF6EA" />
      <circle cx="100" cy="100" r="68" fill="#1C3027" />
      <circle cx="100" cy="98" r="62" fill="url(#dalGrad)" />
      {/* lentil bits */}
      {Array.from({ length: 18 }).map((_, i) => {
        const a = (i * 47) % 360;
        const r = ((i * 13) % 50);
        const x = 100 + Math.cos((a * Math.PI) / 180) * r;
        const y = 98 + Math.sin((a * Math.PI) / 180) * r;
        return (
          <ellipse
            key={i}
            cx={x}
            cy={y}
            rx="3"
            ry="2"
            fill={i % 3 === 0 ? "#E1A040" : i % 3 === 1 ? "#D9531E" : "#FBF6EA"}
            opacity="0.9"
          />
        );
      })}
      {/* coriander */}
      <path d="M 88 92 Q 96 84 106 92 Q 96 100 88 92 Z" fill="#3A5C4C" />
      <path d="M 102 104 Q 110 96 120 104 Q 110 112 102 104 Z" fill="#2D4A3D" />
      {/* highlight */}
      <ellipse cx="80" cy="80" rx="14" ry="3" fill="#FBF6EA" opacity="0.4" />
    </svg>
  );
}

function ToasterPot({ className = "" }) {
  return (
    <svg viewBox="0 0 200 200" className={className}>
      <defs>
        <linearGradient id="potBody" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#D9531E" />
          <stop offset="100%" stopColor="#7A2009" />
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="160" rx="70" ry="8" fill="#1c3027" opacity="0.35" />
      {/* handle */}
      <path
        d="M 60 80 Q 60 50 100 50 Q 140 50 140 80"
        stroke="#FBF6EA"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
      />
      {/* body */}
      <rect x="50" y="76" width="100" height="80" rx="10" fill="url(#potBody)" />
      {/* knobs / lights */}
      <circle cx="80" cy="120" r="6" fill="#1c3027" />
      <circle cx="80" cy="120" r="2.5" fill="#EFC34A" />
      <circle cx="120" cy="120" r="6" fill="#1c3027" />
      <circle cx="120" cy="120" r="2.5" fill="#EFC34A" />
      {/* top rim */}
      <rect x="50" y="76" width="100" height="8" rx="4" fill="#A93A11" />
      {/* steam */}
      <path
        d="M 80 42 Q 82 34 84 42"
        stroke="#FBF6EA"
        strokeWidth="2"
        fill="none"
        opacity="0.7"
        strokeLinecap="round"
      />
      <path
        d="M 100 38 Q 102 30 104 38"
        stroke="#FBF6EA"
        strokeWidth="2"
        fill="none"
        opacity="0.7"
        strokeLinecap="round"
      />
      <path
        d="M 120 42 Q 122 34 124 42"
        stroke="#FBF6EA"
        strokeWidth="2"
        fill="none"
        opacity="0.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function BrunchPlate({ className = "" }) {
  return (
    <svg viewBox="0 0 200 200" className={className}>
      <ellipse cx="100" cy="160" rx="80" ry="9" fill="#1c3027" opacity="0.35" />
      <circle cx="100" cy="100" r="78" fill="#FBF6EA" />
      <circle cx="100" cy="100" r="68" fill="#F2E8CC" />
      <circle cx="100" cy="100" r="62" fill="#FBF6EA" />
      {/* egg */}
      <circle cx="82" cy="92" r="14" fill="#FBF6EA" stroke="#E8DFC4" strokeWidth="1" />
      <circle cx="82" cy="92" r="6" fill="#EFC34A" />
      {/* tomato halves */}
      <circle cx="120" cy="90" r="10" fill="#D9531E" />
      <circle cx="118" cy="88" r="3" fill="#F8C394" opacity="0.7" />
      <circle cx="118" cy="118" r="8" fill="#E76A3C" />
      {/* avocado */}
      <ellipse cx="92" cy="120" rx="11" ry="7" fill="#A8BE93" />
      <ellipse cx="92" cy="120" rx="6" ry="3.5" fill="#3A5C4C" opacity="0.7" />
      {/* parsley */}
      <path d="M 70 110 Q 76 102 84 108 Q 78 116 70 110 Z" fill="#3A5C4C" />
      {/* highlight */}
      <ellipse cx="78" cy="78" rx="16" ry="3" fill="#FBF6EA" opacity="0.5" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Polaroid card                                                       */
/* ------------------------------------------------------------------ */
function Polaroid({
  frame, // outer border color
  innerFrom,
  innerTo,
  caption,
  Illustration,
  rotate,
  delay,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40, rotate: 0 }}
      whileInView={{ opacity: 1, y: 0, rotate }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ delay, duration: 0.8, ease: "easeOut" }}
      whileHover={{ y: -10, rotate: rotate * 0.4, scale: 1.03 }}
      className="relative shrink-0 w-[180px] sm:w-[200px] md:w-[210px] rounded-[1.25rem] p-2.5 shadow-float"
      style={{ background: frame }}
    >
      <div
        className="relative aspect-square rounded-[1rem] overflow-hidden grid place-items-center"
        style={{
          background: `linear-gradient(155deg, ${innerFrom} 0%, ${innerTo} 100%)`,
        }}
      >
        {/* painted brush variation */}
        <div className="absolute inset-0 opacity-25 mix-blend-overlay pointer-events-none">
          <svg className="w-full h-full" viewBox="0 0 200 200" aria-hidden="true">
            <defs>
              <filter id={`pgrain-${caption}`}>
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.9"
                  numOctaves="2"
                  seed={caption.length}
                />
                <feColorMatrix
                  values="0 0 0 0 0.05
                          0 0 0 0 0.05
                          0 0 0 0 0.05
                          0 0 0 0.6 0"
                />
              </filter>
            </defs>
            <rect
              width="200"
              height="200"
              filter={`url(#pgrain-${caption})`}
            />
          </svg>
        </div>
        {/* soft inner glow */}
        <div
          className="absolute inset-6 rounded-full opacity-20 blur-2xl pointer-events-none"
          style={{ background: innerFrom }}
        />
        <Illustration className="relative w-[58%] h-[58%]" />
      </div>

      {/* handwritten caption strip */}
      <p
        className="font-hand text-center pt-3 pb-2 text-[18px] sm:text-[19px] leading-tight"
        style={{ color: "#FBF6EA" }}
      >
        {caption}
      </p>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* SECTION                                                             */
/* ------------------------------------------------------------------ */
export default function Community() {
  return (
    <section className="relative pt-16 sm:pt-20 pb-10 sm:pb-14 px-4 sm:px-6 bg-[#F7E9D4] overflow-hidden">
      {/* Wavy top divider — recipes (#FCF1E0) flowing into community (#F7E9D4) */}
      <svg
        className="absolute -top-px left-0 w-full pointer-events-none"
        viewBox="0 0 1440 80"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{ height: "60px" }}
      >
        <path
          d="M0,45 C180,80 360,10 580,45 C800,75 1020,15 1240,45 C1340,60 1400,40 1440,50 L1440,0 L0,0 Z"
          fill="#FCF1E0"
        />
      </svg>

      {/* Ambient floaters — same thread. */}
      <ScrollFloat range={220} rotate={14} className="pointer-events-none absolute top-16 left-4 sm:left-10 w-10 sm:w-14 opacity-75 z-0">
        <BasilLeaf />
      </ScrollFloat>
      <ScrollFloat range={180} rotate={-8} delay={0.1} className="pointer-events-none absolute top-1/2 right-4 sm:right-20 w-9 sm:w-12 opacity-75 z-0 hidden md:block">
        <ChiliPepper />
      </ScrollFloat>
      <ScrollFloat range={160} rotate={8} className="pointer-events-none absolute bottom-10 left-1/4 w-8 sm:w-10 opacity-65 z-0 hidden md:block">
        <Tomato />
      </ScrollFloat>

      <div className="mx-auto max-w-7xl grid lg:grid-cols-12 gap-10 items-center">
        {/* LEFT: copy */}
        <ScrollReveal
          className="lg:col-span-5 relative"
        >
          {/* faint decorative leaf branch */}
          <svg
            className="absolute -bottom-10 right-0 lg:right-[-30px] w-44 h-44 opacity-25 pointer-events-none"
            viewBox="0 0 200 200"
            aria-hidden="true"
          >
            <path
              d="M 30 170 Q 80 100 170 30"
              stroke="#C44617"
              strokeWidth="1.4"
              fill="none"
            />
            <g stroke="#C44617" strokeWidth="1.2" fill="none">
              <path d="M 60 140 Q 80 130 95 140" />
              <path d="M 60 140 Q 75 152 92 144" />
              <path d="M 85 110 Q 102 102 116 110" />
              <path d="M 85 110 Q 100 122 117 114" />
              <path d="M 110 80 Q 124 72 138 80" />
              <path d="M 110 80 Q 122 92 137 84" />
              <path d="M 135 55 Q 148 48 160 56" />
              <path d="M 135 55 Q 146 65 159 58" />
            </g>
          </svg>

          <p className="font-hand text-ember-500 text-2xl mb-1">
            a kitchen full of people ~
          </p>
          <h2 className="font-serif text-4xl sm:text-5xl text-forest-700 leading-[1.05]">
            Cook <span className="italic-accent">together</span> with
            friends, strangers, and chefs you love.
          </h2>
          <p className="mt-5 text-forest-500/70 text-[14.5px] leading-relaxed max-w-md">
            Share what's on your stove, vote on tonight's dinner with quick
            polls, watch 24-hour cooking stories from chefs you follow, and
            see when 18 people cook the same recipe on the same night. The
            community feed is where the kitchen lives.
          </p>
        </ScrollReveal>

        {/* RIGHT: tilted polaroids + floating chips */}
        <div className="lg:col-span-7 relative">
          <div className="relative flex items-center justify-center gap-2 sm:gap-4 lg:gap-3 py-6 px-4">
            <Polaroid
              frame="#2D4A3D"
              innerFrom="#E76A3C"
              innerTo="#A93A11"
              caption="Aunt Lila's dal"
              Illustration={DalBowl}
              rotate={-7}
              delay={0.05}
            />
            <Polaroid
              frame="#EFC34A"
              innerFrom="#7E3B17"
              innerTo="#3D1F0A"
              caption="Weeknight pasta"
              Illustration={ToasterPot}
              rotate={3}
              delay={0.18}
            />
            <Polaroid
              frame="#D9531E"
              innerFrom="#EFC34A"
              innerTo="#D9A12A"
              caption="Saturday brunch"
              Illustration={BrunchPlate}
              rotate={7}
              delay={0.32}
            />
          </div>

          {/* Floating chip: "247 cooking right now" (top-right) */}
          <motion.div
            initial={{ opacity: 0, y: -10, rotate: -4 }}
            whileInView={{ opacity: 1, y: 0, rotate: -3 }}
            viewport={{ once: true }}
            transition={{ delay: 0.5, duration: 0.6 }}
            whileHover={{ rotate: 0, y: -4 }}
            className="absolute top-2 right-0 sm:right-4 lg:right-6 bg-cream-50 rounded-full pl-2 pr-4 py-1.5 shadow-float border border-forest-500/10 flex items-center gap-2 z-30"
          >
            <div className="flex -space-x-2">
              {["#D9531E", "#3A5C4C", "#EFC34A"].map((c, i) => (
                <span
                  key={i}
                  style={{ background: c }}
                  className="h-6 w-6 rounded-full border-2 border-cream-50"
                />
              ))}
            </div>
            <span className="text-[12px] font-medium text-forest-700">
              247 cooking right now
            </span>
          </motion.div>

          {/* Floating chip: "Try this — Ravi just posted" (bottom-left) */}
          <motion.div
            initial={{ opacity: 0, y: 14, rotate: 4 }}
            whileInView={{ opacity: 1, y: 0, rotate: 2 }}
            viewport={{ once: true }}
            transition={{ delay: 0.65, duration: 0.6 }}
            whileHover={{ rotate: 0, y: -4 }}
            className="absolute bottom-2 left-0 sm:left-4 lg:left-12 bg-cream-50 rounded-full pl-3 pr-4 py-2 shadow-float border border-forest-500/10 flex items-center gap-2 z-30"
          >
            <span className="h-6 w-6 rounded-full bg-ember-500/15 grid place-items-center">
              <Flame size={12} className="text-ember-500" />
            </span>
            <span className="text-[12px] text-forest-700">
              <span className="font-medium">"Try this!"</span>
              <span className="opacity-70"> — Ravi just posted</span>
            </span>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

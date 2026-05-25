import { motion } from "framer-motion";
import {
  Sun,
  Moon,
  Sunrise,
} from "lucide-react";
import { BasilLeaf, Tomato } from "./FoodIllustrations";
import PlayfulFoodScene from "./PlayfulFoodScene";

/* Same matte painted backdrop as the landing hero — different proportions */
function PaintedBackdrop() {
  return (
    <svg
      className="absolute inset-x-[-4%] top-0 w-[108%] h-full pointer-events-none select-none"
      viewBox="0 0 1500 620"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="hhGreen" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style={{ stopColor: "var(--hero-grad-from)" }} />
          <stop offset="60%" style={{ stopColor: "var(--hero-grad-via)" }} />
          <stop offset="100%" style={{ stopColor: "var(--hero-grad-to)" }} />
        </linearGradient>
        <filter id="hhGrain" x="0" y="0" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.9"
            numOctaves="2"
            seed="13"
          />
          <feColorMatrix
            values="0 0 0 0 0.06
                    0 0 0 0 0.14
                    0 0 0 0 0.11
                    0 0 0 0.55 0"
          />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <filter id="hhBrush" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence baseFrequency="0.012" numOctaves="2" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="22" />
        </filter>
        <radialGradient id="hhVignette" cx="50%" cy="50%" r="70%">
          <stop offset="0%"   style={{ stopColor: "var(--hero-grad-to)" }} stopOpacity="0" />
          <stop offset="75%"  style={{ stopColor: "var(--hero-vignette-mid)" }} stopOpacity="0.15" />
          <stop offset="100%" style={{ stopColor: "var(--hero-vignette-edge)" }} stopOpacity="0.45" />
        </radialGradient>
        <clipPath id="hhClip" clipPathUnits="userSpaceOnUse">
          <path
            d="
              M 0,40
              C 120,8 260,80 400,40
              C 540,6 680,80 850,38
              C 1000,6 1140,72 1280,30
              C 1380,8 1450,52 1500,28
              L 1500,540
              C 1380,590 1240,510 1080,570
              C 940,610 800,520 640,580
              C 500,620 360,510 220,570
              C 110,605 40,540 0,580
              Z
            "
          />
        </clipPath>
      </defs>

      <g clipPath="url(#hhClip)">
        <rect width="1500" height="620" fill="url(#hhGreen)" />
        <ellipse cx="220" cy="160" rx="270" ry="130" style={{ fill: "var(--hero-blob-1)" }} opacity="0.4" />
        <ellipse cx="1280" cy="480" rx="320" ry="150" style={{ fill: "var(--hero-blob-2)" }} opacity="0.5" />
        <ellipse cx="380" cy="540" rx="240" ry="100" style={{ fill: "var(--hero-blob-3)" }} opacity="0.4" />
        <rect width="1500" height="620" fill="url(#hhVignette)" />
        <rect
          width="1500"
          height="620"
          fill="#2A4439"
          filter="url(#hhGrain)"
          opacity="0.7"
        />
        <g opacity="0.1" stroke="#3A5C4C" strokeWidth="2" fill="none">
          <path d="M 60 110 C 240 90, 420 130, 620 100" />
          <path d="M 900 420 C 1080 400, 1260 440, 1420 420" />
        </g>
        <g opacity="0.1" stroke="#1A2D24" strokeWidth="3" fill="none">
          <path d="M 200 340 C 420 320, 640 360, 880 330" />
        </g>
      </g>

      <g opacity="0.18" filter="url(#hhBrush)">
        <path
          d="M 0,40 C 120,8 260,80 400,40 C 540,6 680,80 850,38 C 1000,6 1140,72 1280,30 C 1380,8 1450,52 1500,28"
          stroke="#3A5C4C"
          strokeWidth="2"
          fill="none"
        />
        <path
          d="M 0,580 C 110,605 220,570 360,510 C 500,620 640,580 800,520 C 940,610 1080,570 1240,510 C 1380,590 1500,540 1500,540"
          stroke="#15241D"
          strokeWidth="3"
          fill="none"
        />
      </g>
    </svg>
  );
}

function greetingFor(hour) {
  if (hour < 6) return { word: "Late night", Icon: Moon };
  if (hour < 12) return { word: "Good morning", Icon: Sunrise };
  if (hour < 17) return { word: "Good afternoon", Icon: Sun };
  if (hour < 22) return { word: "Good evening", Icon: Moon };
  return { word: "Late night", Icon: Moon };
}

export default function HomeHero({ username = "Aarav" }) {
  const hour = new Date().getHours();
  const { word, Icon } = greetingFor(hour);

  return (
    <section className="painted-hero relative pt-2 sm:pt-4 pb-20 sm:pb-24 overflow-visible">
      <div className="relative w-full">
        <div className="relative min-h-[480px] sm:min-h-[520px] px-4 sm:px-8">
          <PaintedBackdrop />

          {/* Playful food drifts across the WHOLE hero, behind the text */}
          <div className="absolute inset-0 z-10">
            <PlayfulFoodScene />
          </div>

          <div className="relative z-20 mx-auto max-w-7xl pt-10 sm:pt-14 pointer-events-none">
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              {/* LEFT: greeting + stats + actions */}
              <div className="lg:col-span-7 relative pointer-events-auto">
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6 }}
                  className="inline-flex items-center gap-2 bg-cream-50/10 border border-cream-50/15 backdrop-blur-sm rounded-full px-4 py-1.5 text-cream-50/80 text-[12.5px]"
                >
                  <Icon size={13} className="text-ember-400" />
                  {word}, ready when you are
                </motion.div>

                <motion.h1
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: 0.1 }}
                  className="mt-4 font-serif leading-[0.95] text-5xl sm:text-6xl md:text-[4.5rem] text-cream-50"
                >
                  Hey,{" "}
                  <span className="italic text-ember-400">{username}</span>
                  <span className="text-ember-400">.</span>
                  <br />
                  What are
                  <br />
                  we{" "}
                  <span className="italic text-ember-400">cooking?</span>
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.25 }}
                  className="mt-5 text-cream-50/70 text-[14.5px] max-w-md leading-relaxed"
                >
                  Pick up where you left off, or hand me your fridge and I'll
                  suggest something good.
                </motion.p>

              </div>

            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

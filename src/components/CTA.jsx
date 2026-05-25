import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import {
  BasilLeaf,
  Tomato,
  ChiliPepper,
  GarlicBulb,
} from "./FoodIllustrations";

/* ------------------------------------------------------------------ */
/* Wooden plate with tomatoes, herbs, garlic, spices (LEFT corner)    */
/* ------------------------------------------------------------------ */
function HerbPlate({ className = "" }) {
  return (
    <svg viewBox="0 0 320 320" className={className}>
      <defs>
        <radialGradient id="plateGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#C4925A" />
          <stop offset="70%" stopColor="#8A5A2E" />
          <stop offset="100%" stopColor="#5C3A1F" />
        </radialGradient>
        <radialGradient id="plateInner" cx="50%" cy="48%" r="50%">
          <stop offset="0%" stopColor="#D9AB78" />
          <stop offset="100%" stopColor="#A47241" />
        </radialGradient>
      </defs>
      <ellipse cx="160" cy="280" rx="135" ry="14" fill="#1c3027" opacity="0.35" />
      <circle cx="160" cy="160" r="140" fill="url(#plateGrad)" />
      <circle cx="160" cy="160" r="125" fill="url(#plateInner)" />
      <circle cx="160" cy="160" r="115" fill="#9B6939" opacity="0.5" />

      <circle cx="160" cy="160" r="100" stroke="#6E4520" strokeWidth="0.7" fill="none" opacity="0.4" />
      <circle cx="160" cy="160" r="78" stroke="#6E4520" strokeWidth="0.5" fill="none" opacity="0.3" />

      <g transform="translate(70 90) rotate(-15)">
        {Array.from({ length: 9 }).map((_, i) => (
          <g key={i} transform={`translate(${i * 4 - 18} ${i * 3 - 8}) rotate(${i * 18})`}>
            <path
              d="M 0 0 Q 6 -12 16 -4 Q 8 6 0 0 Z"
              fill={i % 2 === 0 ? "#2D4A3D" : "#3A5C4C"}
            />
          </g>
        ))}
        <path d="M 6 8 L -2 32" stroke="#3A5C4C" strokeWidth="1.5" />
        <path d="M 10 10 L 4 34" stroke="#3A5C4C" strokeWidth="1.4" />
        <path d="M 14 12 L 12 36" stroke="#3A5C4C" strokeWidth="1.3" />
      </g>

      <g transform="translate(160 110)">
        <circle cx="-8" cy="0" r="34" fill="#C44617" />
        <circle cx="-14" cy="-8" r="8" fill="#F8C394" opacity="0.55" />
        <path d="M -22 -22 Q -8 -28 6 -22 Q 4 -12 -8 -14 Q -18 -12 -22 -22 Z" fill="#3A5C4C" />

        <circle cx="34" cy="14" r="28" fill="#D9531E" />
        <circle cx="28" cy="6" r="6" fill="#FBD9B8" opacity="0.6" />
        <path d="M 22 -8 Q 34 -14 46 -8 Q 42 0 34 -2 Q 26 0 22 -8 Z" fill="#3A5C4C" />

        <circle cx="0" cy="44" r="22" fill="#E76A3C" />
        <circle cx="-6" cy="38" r="4" fill="#FBD9B8" opacity="0.6" />
      </g>

      <g transform="translate(115 195)">
        <ellipse cx="0" cy="0" rx="24" ry="28" fill="#F7F0DE" stroke="#C4B89A" strokeWidth="1" />
        <path d="M 0 -22 Q -4 -28 -2 -36" stroke="#3A5C4C" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d="M -14 -8 Q -18 8 -10 24" stroke="#C4B89A" strokeWidth="0.8" fill="none" />
        <path d="M 14 -8 Q 18 8 10 24" stroke="#C4B89A" strokeWidth="0.8" fill="none" />
      </g>

      <g transform="translate(208 200) rotate(28)">
        <path d="M 0 0 Q 8 -6 22 0 Q 36 12 32 30 Q 22 36 8 28 Q -4 18 0 0 Z" fill="#C44617" />
        <path d="M 4 -2 L -2 -10" stroke="#3A5C4C" strokeWidth="2.4" strokeLinecap="round" />
      </g>

      {Array.from({ length: 40 }).map((_, i) => {
        const a = (i * 23) % 360;
        const r = 70 + ((i * 17) % 50);
        const x = 160 + Math.cos((a * Math.PI) / 180) * r;
        const y = 160 + Math.sin((a * Math.PI) / 180) * r;
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={(i % 4) * 0.5 + 0.6}
            fill={i % 3 === 0 ? "#A93A11" : i % 3 === 1 ? "#3A5C4C" : "#1c3027"}
            opacity="0.6"
          />
        );
      })}
      <ellipse cx="100" cy="100" rx="38" ry="10" fill="#FBF6EA" opacity="0.18" />
    </svg>
  );
}

function SpiceBowl({ className = "" }) {
  return (
    <svg viewBox="0 0 200 200" className={className}>
      <defs>
        <radialGradient id="bowlWood" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#A47241" />
          <stop offset="100%" stopColor="#5C3A1F" />
        </radialGradient>
        <radialGradient id="spiceGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#E76A3C" />
          <stop offset="80%" stopColor="#A93A11" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="175" rx="80" ry="10" fill="#1c3027" opacity="0.3" />
      <circle cx="100" cy="100" r="86" fill="url(#bowlWood)" />
      <circle cx="100" cy="98" r="74" fill="#7A4A28" />
      <circle cx="100" cy="98" r="66" fill="url(#spiceGrad)" />
      {Array.from({ length: 80 }).map((_, i) => {
        const a = (i * 31) % 360;
        const r = ((i * 7) % 60);
        const x = 100 + Math.cos((a * Math.PI) / 180) * r;
        const y = 98 + Math.sin((a * Math.PI) / 180) * r;
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width={(i % 3) + 1}
            height={(i % 3) + 1}
            fill={i % 4 === 0 ? "#5C1C08" : i % 4 === 1 ? "#FBD9B8" : "#A93A11"}
            transform={`rotate(${a} ${x} ${y})`}
            opacity="0.85"
          />
        );
      })}
      <ellipse cx="70" cy="78" rx="22" ry="6" fill="#FBF6EA" opacity="0.2" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Organic painted CTA backdrop — one SVG, clipped to a wavy shape    */
/* ------------------------------------------------------------------ */
function PaintedOrangeBackdrop() {
  return (
    <svg
      className="absolute inset-x-[-3%] inset-y-0 w-[106%] h-full pointer-events-none select-none"
      viewBox="0 0 1500 700"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ctaOrange" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E76A3C" />
          <stop offset="55%" stopColor="#D9531E" />
          <stop offset="100%" stopColor="#A93A11" />
        </linearGradient>

        <filter id="ctaGrain2" x="0" y="0" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.95"
            numOctaves="2"
            seed="9"
          />
          <feColorMatrix
            values="0 0 0 0 0.35
                    0 0 0 0 0.1
                    0 0 0 0 0.05
                    0 0 0 0.4 0"
          />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>

        <filter id="ctaBrush" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence baseFrequency="0.015" numOctaves="2" seed="6" />
          <feDisplacementMap in="SourceGraphic" scale="26" />
        </filter>

        <radialGradient id="ctaVignette" cx="50%" cy="45%" r="65%">
          <stop offset="0%" stopColor="#E76A3C" stopOpacity="0.4" />
          <stop offset="55%" stopColor="#D9531E" stopOpacity="0" />
          <stop offset="100%" stopColor="#5C1C08" stopOpacity="0.55" />
        </radialGradient>

        {/* Asymmetric painted blob:
            TOP edge — cream dipping in with uneven crests
            BOTTOM edge — deeper wave rising up into orange */}
        <clipPath id="ctaClip" clipPathUnits="userSpaceOnUse">
          <path
            d="
              M 0,80
              C 110,20 230,110 380,55
              C 520,5 660,95 820,45
              C 970,5 1110,90 1250,40
              C 1360,10 1430,55 1500,30
              L 1500,640
              C 1390,690 1280,620 1130,680
              C 980,700 830,610 670,680
              C 510,700 360,610 220,680
              C 110,700 50,650 0,690
              Z
            "
          />
        </clipPath>
      </defs>

      <g clipPath="url(#ctaClip)">
        {/* base */}
        <rect width="1500" height="700" fill="url(#ctaOrange)" />

        {/* deep color blobs for painted variation */}
        <ellipse cx="180" cy="170" rx="320" ry="160" fill="#F08856" opacity="0.45" />
        <ellipse cx="1280" cy="520" rx="360" ry="180" fill="#7E2509" opacity="0.55" />
        <ellipse cx="1180" cy="120" rx="220" ry="110" fill="#F0A06E" opacity="0.3" />
        <ellipse cx="350" cy="600" rx="280" ry="120" fill="#5C1C08" opacity="0.5" />

        {/* warm center glow */}
        <ellipse cx="750" cy="350" rx="500" ry="250" fill="#FBD9B8" opacity="0.18" />

        {/* vignette */}
        <rect width="1500" height="700" fill="url(#ctaVignette)" />

        {/* grain */}
        <rect
          width="1500"
          height="700"
          fill="#D9531E"
          filter="url(#ctaGrain2)"
          opacity="0.55"
        />

        {/* loose painted brush streaks */}
        <g opacity="0.18" stroke="#FBD9B8" strokeWidth="2" fill="none">
          <path d="M 80 130 C 280 110, 480 150, 700 120" />
          <path d="M 360 240 C 560 220, 780 250, 1000 230" />
          <path d="M 900 470 C 1090 450, 1280 500, 1440 470" />
        </g>
        <g opacity="0.2" stroke="#5C1C08" strokeWidth="3" fill="none">
          <path d="M 200 360 C 420 340, 640 380, 880 350" />
          <path d="M 720 560 C 920 540, 1120 580, 1320 550" />
        </g>
      </g>

      {/* Brushy painted highlight along the wavy edges (top + bottom) */}
      <g opacity="0.3" filter="url(#ctaBrush)">
        <path
          d="M 0,80 C 110,20 230,110 380,55 C 520,5 660,95 820,45 C 970,5 1110,90 1250,40 C 1360,10 1430,55 1500,30"
          stroke="#FBD9B8"
          strokeWidth="3"
          fill="none"
        />
        <path
          d="M 0,690 C 110,700 220,680 360,610 C 510,700 670,680 830,610 C 980,700 1130,680 1280,620 C 1390,690 1500,640 1500,640"
          stroke="#5C1C08"
          strokeWidth="3.5"
          fill="none"
        />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Bottom forest-green wave that bleeds up under the orange shape     */
/* This sits BEHIND the orange backdrop and is what shows through the */
/* orange's wavy bottom edge, then flows seamlessly into the footer.  */
/* ------------------------------------------------------------------ */
function ForestWaveBottom() {
  return (
    <svg
      className="absolute inset-x-0 bottom-0 w-full pointer-events-none"
      viewBox="0 0 1500 220"
      preserveAspectRatio="none"
      aria-hidden="true"
      style={{ height: "130px" }}
    >
      <defs>
        <linearGradient id="forestWaveGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1C3027" />
          <stop offset="100%" stopColor="#15241D" />
        </linearGradient>
      </defs>
      {/* deeper background wave layer */}
      <path
        d="M 0,90 C 180,30 320,130 520,80 C 720,30 920,120 1120,70 C 1280,30 1380,100 1500,60 L 1500,220 L 0,220 Z"
        fill="#1A2D24"
        opacity="0.5"
      />
      {/* main green wave */}
      <path
        d="M 0,120 C 160,60 320,150 520,110 C 720,70 920,150 1120,100 C 1280,60 1380,130 1500,90 L 1500,220 L 0,220 Z"
        fill="url(#forestWaveGrad)"
      />
      {/* highlight ridge */}
      <path
        d="M 0,120 C 160,60 320,150 520,110 C 720,70 920,150 1120,100 C 1280,60 1380,130 1500,90"
        stroke="#3A5C4C"
        strokeOpacity="0.5"
        strokeWidth="1.5"
        fill="none"
      />
    </svg>
  );
}

export default function CTA() {
  return (
    <section className="relative overflow-hidden bg-cream-200">
      {/* The painted orange shape sits on top of cream (above) and bleeds
          into the green wave (below). No rectangular container at all. */}
      <div className="relative min-h-[480px] sm:min-h-[520px]">
        {/* Orange painted backdrop — its wavy bottom dips into the cream
            section bg, which the Footer's wavy top then picks up. */}
        <PaintedOrangeBackdrop />

        {/* ---------- DECORATIVE PROPS (positioned to feel scattered) ---------- */}
        <motion.div
          initial={{ opacity: 0, x: -20, y: 10 }}
          whileInView={{ opacity: 1, x: 0, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.9 }}
          className="absolute top-10 sm:top-14 -left-6 sm:left-2 lg:left-10 w-40 sm:w-52 lg:w-64 z-10 drop-shadow-2xl"
        >
          <HerbPlate className="w-full h-full" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.9 }}
          className="hidden sm:block absolute top-10 lg:top-16 -right-4 lg:right-10 w-28 sm:w-32 lg:w-40 z-10"
        >
          <SpiceBowl className="w-full h-full drop-shadow-2xl" />
        </motion.div>

        <motion.div
          animate={{ y: [0, -10, 0], rotate: [0, 6, 0] }}
          transition={{ repeat: Infinity, duration: 7, ease: "easeInOut" }}
          className="absolute top-32 right-3 sm:right-6 lg:right-44 w-16 lg:w-24 z-10"
        >
          <BasilLeaf />
        </motion.div>
        <motion.div
          animate={{ y: [0, 8, 0], rotate: [0, -8, 0] }}
          transition={{ repeat: Infinity, duration: 8, ease: "easeInOut" }}
          className="hidden sm:block absolute top-48 right-12 lg:right-56 w-12 lg:w-16 z-10"
        >
          <BasilLeaf flip />
        </motion.div>

        <motion.div
          animate={{ y: [0, -8, 0], rotate: [0, 5, 0] }}
          transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
          className="hidden md:block absolute bottom-44 left-52 lg:left-72 w-9 lg:w-11 z-10"
        >
          <Tomato />
        </motion.div>
        <motion.div
          animate={{ y: [0, 8, 0], rotate: [0, -10, 0] }}
          transition={{ repeat: Infinity, duration: 7, ease: "easeInOut" }}
          className="hidden md:block absolute bottom-48 right-32 lg:right-72 w-9 lg:w-11 z-10"
        >
          <ChiliPepper />
        </motion.div>
        <div className="hidden lg:block absolute bottom-52 left-1/2 -translate-x-32 w-8 opacity-70 z-10">
          <GarlicBulb />
        </div>

        {/* ---------- CONTENT ---------- */}
        <div className="relative z-20 mx-auto max-w-3xl text-center px-6 pt-16 sm:pt-20 pb-20 sm:pb-24">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="font-hand text-butter-300 text-2xl sm:text-3xl mb-3"
          >
            ~ your seat is ready ~
          </motion.p>
          <motion.h2
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="font-serif text-5xl sm:text-6xl text-cream-50 leading-[1.05]"
          >
            Pull up a stool.
            <br />
            The <span className="italic text-butter-300">kitchen</span> is open.
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-5 text-cream-50/85 text-[15px] max-w-md mx-auto"
          >
            Free forever. No ads in your face. Just real recipes from real
            cooks — and a place to finally write down all those dishes only
            your mom knew how to make.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mt-8"
          >
            <Link
              to="/signup"
              className="inline-flex items-center gap-2 bg-cream-50 hover:bg-white text-ember-600 px-7 py-3.5 rounded-full font-medium shadow-float hover:-translate-y-0.5 transition-all"
            >
              Create my free account
              <ArrowRight size={16} />
            </Link>
          </motion.div>

        </div>
      </div>
    </section>
  );
}

import { motion } from "framer-motion";
import { Image as ImageIcon, Search, Users, Timer } from "lucide-react";
import { ScrollReveal, ScrollFloat } from "./scroll";
import { BasilLeaf, Tomato, ChiliPepper } from "./FoodIllustrations";

const features = [
  {
    title: "Share your\nfamily recipes",
    desc: "Upload Grandma's secret dal, aji-ki-poori, and photos, videos, and the story behind the dish.",
    icon: ImageIcon,
    bg: "bg-peach-200",
    iconColor: "text-forest-700",
  },
  {
    title: "Find by what's\nin your fridge",
    desc: "Type your ingredients, get instant recipe ideas. Save time for diet, time, and skill level.",
    icon: Search,
    bg: "bg-cream-200",
    iconColor: "text-forest-700",
  },
  {
    title: "Cook with\nreal humans",
    desc: "Follow your favorite home cooks. Comment, rate, and leave your own foodie photos.",
    icon: Users,
    bg: "bg-sage-300",
    iconColor: "text-ember-500",
  },
  {
    title: "Timers that\nfollow you",
    desc: "Tap any step like \"simmer for 8 min\" to start a timer. Switch tabs, browse — it keeps counting and chimes when ready.",
    icon: Timer,
    bg: "bg-butter-300",
    iconColor: "text-forest-700",
  },
];

export default function Features() {
  return (
    <section className="relative pt-16 sm:pt-20 pb-10 sm:pb-14 px-4 sm:px-6 bg-cream-200 overflow-hidden">
      {/* Wavy top divider — cream-100 page bg flowing into this section */}
      <svg
        className="absolute -top-px left-0 w-full pointer-events-none"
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

      {/* Ambient floating ingredients — the same visual thread that
          runs through Hero and ScrollStory. They drift slowly as the
          reader scrolls past, so the whole page feels like one film. */}
      <ScrollFloat range={180} rotate={10} className="pointer-events-none absolute -top-2 left-4 sm:left-10 w-10 sm:w-14 opacity-80 z-0">
        <BasilLeaf />
      </ScrollFloat>
      <ScrollFloat range={220} rotate={-8} delay={0.1} className="pointer-events-none absolute top-24 right-6 sm:right-16 w-9 sm:w-12 opacity-80 z-0">
        <Tomato />
      </ScrollFloat>
      <ScrollFloat range={160} rotate={14} className="pointer-events-none absolute bottom-10 left-1/3 w-8 sm:w-10 opacity-70 z-0 hidden sm:block">
        <ChiliPepper />
      </ScrollFloat>

      <div className="relative mx-auto max-w-7xl grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* LEFT: heading */}
        <ScrollReveal className="lg:col-span-4 lg:pt-6">
          <p className="font-hand text-ember-500 text-2xl mb-3">
            ~ why our kitchen ~
          </p>
          <h2 className="font-serif text-4xl sm:text-5xl text-forest-700 leading-[1.05]">
            Built for the way{" "}
            <span className="italic-accent">real people</span> cook.
          </h2>
          <p className="mt-5 text-forest-500/70 text-[15px] leading-relaxed max-w-sm">
            Forget the polished food magazines. We celebrate the messy,
            beautiful, soulful cooking that happens in every home kitchen.
          </p>
        </ScrollReveal>

        {/* RIGHT: horizontal row of tall cards */}
        <div className="lg:col-span-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
            {features.map((f, i) => {
              const Icon = f.icon;
              return (
                <ScrollReveal
                  key={f.title}
                  delay={i * 0.08}
                  y={36}
                >
                  <motion.div
                    whileHover={{ y: -8 }}
                    className={`${f.bg} rounded-[1.75rem] p-5 sm:p-6 pt-6 shadow-soft hover:shadow-card transition-shadow duration-300 cursor-pointer flex flex-col min-h-[265px] sm:min-h-[300px]`}
                  >
                    <div className="h-11 w-11 rounded-full bg-cream-50 grid place-items-center shadow-sm mb-5">
                      <Icon size={20} className={f.iconColor} />
                    </div>

                    <h3 className="font-serif text-[1.35rem] sm:text-2xl text-forest-700 leading-[1.15] whitespace-pre-line">
                      {f.title}
                    </h3>
                    <p className="mt-3 text-forest-500/75 text-[13px] leading-relaxed">
                      {f.desc}
                    </p>
                  </motion.div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

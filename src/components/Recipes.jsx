import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, Flame, Star, Heart } from "lucide-react";
import { BasilLeaf, Tomato, ChiliPepper } from "./FoodIllustrations";
import { ScrollReveal, ScrollFloat } from "./scroll";
import { api } from "../lib/api";
import { pickRecipeCover } from "../lib/recipeCover";

/* ------------------------------------------------------------------ */
/* Cuisine → fallback cover (used when a recipe has no photo upload)  */
/* ------------------------------------------------------------------ */
const COVER_FOR_CUISINE = {
  Indian:        "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=700&q=80",
  Italian:       "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=700&q=80",
  Mexican:       "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=700&q=80",
  Chinese:       "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=700&q=80",
  Japanese:      "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=700&q=80",
  Thai:          "https://images.unsplash.com/photo-1559314809-0d155014e29e?auto=format&fit=crop&w=700&q=80",
  Mediterranean: "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=700&q=80",
  American:      "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=700&q=80",
  French:        "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=700&q=80",
};
const FALLBACK_COVER =
  "https://images.unsplash.com/photo-1547308283-b941a015cd5e?auto=format&fit=crop&w=700&q=80";

/* ------------------------------------------------------------------ */
/* Card style variants — the three slots cycle through these colours  */
/* ------------------------------------------------------------------ */
const CARD_VARIANTS = [
  {
    cardBg:     "bg-forest-500",
    text:       "text-cream-50",
    plateBg:    "bg-[#3F6655]",
    badge:      "Trending",
    badgeIcon:  Flame,
    badgeStyle: "bg-forest-700/80 text-ember-400",
    avatarBg:   "bg-cream-50",
    avatarText: "text-forest-700",
    viewBtn:    "bg-cream-50/15 hover:bg-cream-50/25 text-cream-50",
  },
  {
    cardBg:     "bg-ember-500",
    text:       "text-cream-50",
    plateBg:    "bg-ember-600",
    badge:      "Recipe of the week",
    badgeIcon:  Star,
    badgeStyle: "bg-ember-700/70 text-butter-300",
    avatarBg:   "bg-cream-50",
    avatarText: "text-ember-600",
    viewBtn:    "bg-cream-50/15 hover:bg-cream-50/25 text-cream-50",
  },
  {
    cardBg:     "bg-butter-300",
    text:       "text-forest-700",
    plateBg:    "bg-butter-400",
    badge:      "Community pick",
    badgeIcon:  Heart,
    badgeStyle: "bg-butter-400/80 text-forest-700",
    avatarBg:   "bg-forest-500",
    avatarText: "text-cream-50",
    viewBtn:    "bg-forest-500/15 hover:bg-forest-500/25 text-forest-700",
  },
];

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function metaLine(r) {
  const parts = [];
  if (r.cook_time)  parts.push(r.cook_time);
  if (r.difficulty) parts.push(r.difficulty);
  if (r.cuisine)    parts.push(r.cuisine);
  return parts.join(" · ") || "—";
}

function authorName(r) {
  return r.author_username || r.author?.username || "Anonymous";
}

/**
 * Rank: this-week top liked, falling back to all-time top liked if the
 * week is too quiet. We always return exactly the top 3 so the layout
 * stays balanced next to the orange CTA card.
 */
function pickTopRecipes(all) {
  if (!Array.isArray(all) || all.length === 0) return [];

  const now = Date.now();
  const inWeek = all.filter((r) => {
    const t = r.created_at ? new Date(r.created_at).getTime() : 0;
    return t && now - t <= WEEK_MS;
  });
  const ranked = (inWeek.length >= 3 ? inWeek : all)
    .slice()
    .sort((a, b) => (b.likes_count || 0) - (a.likes_count || 0));

  return ranked.slice(0, 3);
}

export default function Recipes() {
  const [items, setItems] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    api.listRecipes()
      .then((res) => alive && setItems(Array.isArray(res?.recipes) ? res.recipes : res))
      .catch(() => alive && setItems([]))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, []);

  const top = useMemo(() => pickTopRecipes(items || []), [items]);

  return (
    <section className="relative pt-16 sm:pt-20 pb-10 sm:pb-14 px-4 sm:px-6 bg-cream-100 overflow-hidden">
      {/* Wavy top divider — features (#F7E9D4) flowing into recipes (#FCF1E0) */}
      <svg
        className="absolute -top-px left-0 w-full pointer-events-none"
        viewBox="0 0 1440 80"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{ height: "60px" }}
      >
        <path
          d="M0,40 C220,5 420,70 660,30 C880,-5 1080,65 1320,30 C1380,18 1410,32 1440,28 L1440,0 L0,0 Z"
          fill="rgb(var(--c-cream-200))"
        />
      </svg>

      {/* Ambient floaters — visual thread with the sections above. */}
      <ScrollFloat range={200} rotate={-12} className="pointer-events-none absolute top-20 right-6 sm:right-16 w-10 sm:w-14 opacity-75 z-0">
        <BasilLeaf flip />
      </ScrollFloat>
      <ScrollFloat range={260} rotate={10} delay={0.1} className="pointer-events-none absolute top-1/3 left-4 sm:left-10 w-9 sm:w-12 opacity-75 z-0 hidden md:block">
        <Tomato />
      </ScrollFloat>
      <ScrollFloat range={180} rotate={-6} className="pointer-events-none absolute bottom-20 right-1/4 w-8 sm:w-10 opacity-70 z-0 hidden md:block">
        <ChiliPepper />
      </ScrollFloat>

      <div className="mx-auto max-w-7xl relative">
        {/* HEADING */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
          <ScrollReveal>
            <p className="font-hand text-ember-500 text-2xl mb-1">
              freshly cooked ~
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl text-forest-700 leading-tight">
              This week's <span className="italic-accent">favorite</span>{" "}
              recipes.
            </h2>
            <p className="mt-3 text-forest-500/70 text-[14px] max-w-xl">
              Hand-picked from our community of home chefs.
              <br className="hidden sm:block" />
              Tested, loved, and ready for your kitchen tonight.
            </p>
          </ScrollReveal>
          <Link
            to="/signup"
            className="inline-flex items-center gap-2 text-forest-700 hover:text-ember-500 transition-colors text-[14px] font-medium whitespace-nowrap group"
          >
            View all recipes
            <ArrowRight
              size={14}
              className="group-hover:translate-x-1 transition-transform"
            />
          </Link>
        </div>

        {/* CARDS GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 relative">
          {/* loose basil decoration */}
          <div className="hidden lg:block absolute -bottom-8 -left-8 w-14 h-14 opacity-70 rotate-12 pointer-events-none">
            <BasilLeaf />
          </div>

          {loading ? (
            // Skeletons match the three card slots.
            <>
              <SkeletonCard variant={CARD_VARIANTS[0]} />
              <SkeletonCard variant={CARD_VARIANTS[1]} />
              <SkeletonCard variant={CARD_VARIANTS[2]} />
            </>
          ) : top.length === 0 ? (
            // No recipes yet — fill with a gentle empty card so the
            // layout doesn't collapse to just the CTA card.
            <EmptyCard />
          ) : (
            top.map((r, i) => {
              const v = CARD_VARIANTS[i % CARD_VARIANTS.length];
              const BadgeIcon = v.badgeIcon;
              const cover = pickRecipeCover(r, COVER_FOR_CUISINE, FALLBACK_COVER);
              const author = authorName(r);
              return (
                <motion.article
                  key={r.id || r._id || r.title}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ delay: i * 0.08, duration: 0.6 }}
                  whileHover={{ y: -6 }}
                  className={`${v.cardBg} ${v.text} rounded-[1.75rem] p-3 sm:p-3.5 shadow-soft hover:shadow-card transition-shadow duration-300 flex flex-col overflow-hidden`}
                >
                  {/* Image area with badge — Landing visitors aren't
                      signed in, so even the recipe tap funnels into
                      signup rather than a dead end. */}
                  <Link
                    to="/signup"
                    className={`relative ${v.plateBg} rounded-[1.4rem] overflow-hidden aspect-[4/3.2] group cursor-pointer`}
                  >
                    <img
                      src={cover}
                      alt={r.title}
                      loading="lazy"
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.06]"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_COVER;
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-black/15 via-black/0 to-black/25 pointer-events-none" />
                    <span
                      className={`absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-medium ${v.badgeStyle} backdrop-blur-sm shadow-sm`}
                    >
                      <BadgeIcon size={11} />
                      {v.badge}
                    </span>
                    {/* Likes tag, only when nonzero so we don't shame quiet recipes */}
                    {!!(r.likes_count > 0) && (
                      <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-medium bg-black/35 text-cream-50 backdrop-blur-sm">
                        <Heart size={10} fill="currentColor" />
                        {r.likes_count}
                      </span>
                    )}
                  </Link>

                  {/* Info */}
                  <div className="px-2 pt-4 pb-2 flex flex-col flex-1">
                    <h3 className="font-serif text-[1.55rem] leading-[1.1] line-clamp-2">
                      {r.title}
                    </h3>
                    <p className="mt-2 text-[11.5px] opacity-75">
                      {metaLine(r)}
                    </p>

                    <div className="mt-auto pt-4 flex items-center justify-between gap-2">
                      <Link
                        to="/signup"
                        className="flex items-center gap-2 min-w-0"
                      >
                        <div
                          className={`h-7 w-7 rounded-full ${v.avatarBg} ${v.avatarText} grid place-items-center text-[11px] font-semibold shrink-0`}
                        >
                          {(author?.[0] || "?").toUpperCase()}
                        </div>
                        <span className="text-[12px] opacity-85 truncate">
                          @{author}
                        </span>
                      </Link>
                      <Link
                        to="/signup"
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11.5px] font-medium ${v.viewBtn} transition-colors shrink-0`}
                      >
                        View
                        <ArrowRight size={11} />
                      </Link>
                    </div>
                  </div>
                </motion.article>
              );
            })
          )}

          {/* QUOTE CARD (always visible, fills the 4th slot) */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            whileHover={{ y: -6 }}
            className="relative rounded-[1.75rem] p-7 flex flex-col justify-between min-h-[300px] sm:min-h-[340px] overflow-hidden shadow-soft hover:shadow-card transition-shadow duration-300"
            style={{
              background:
                "linear-gradient(140deg, #D9531E 0%, #E76A3C 45%, #EFC34A 100%)",
            }}
          >
            <svg
              className="absolute -right-4 -bottom-6 w-40 h-40 opacity-30 pointer-events-none"
              viewBox="0 0 200 200"
              aria-hidden="true"
            >
              <path
                d="M 30 130 Q 40 30 130 30 Q 180 80 160 160 Q 70 180 30 130 Z"
                fill="#FBF6EA"
              />
              <path d="M 50 130 Q 70 60 130 50" stroke="#D9531E" strokeWidth="2" fill="none" opacity="0.6" />
              <path d="M 70 120 L 90 95"   stroke="#D9531E" strokeWidth="1.5" opacity="0.5" />
              <path d="M 85 135 L 105 110" stroke="#D9531E" strokeWidth="1.5" opacity="0.5" />
              <path d="M 100 150 L 120 125" stroke="#D9531E" strokeWidth="1.5" opacity="0.5" />
            </svg>

            <div className="relative z-10">
              <div className="text-cream-50 text-5xl font-serif leading-none mb-3 opacity-90">
                "
              </div>
              <p className="font-serif text-[1.7rem] sm:text-[1.85rem] text-cream-50 leading-[1.05]">
                Every recipe
                <br />
                has a story—
                <br />
                tell yours.
              </p>
            </div>
            <Link
              to="/signup"
              className="relative z-10 mt-6 inline-flex items-center gap-2 bg-cream-50 hover:bg-white text-ember-600 px-5 py-2.5 rounded-full text-sm font-medium w-fit transition-all hover:-translate-y-0.5 shadow-soft"
            >
              Share your recipe
              <ArrowRight size={14} />
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Small subcomponents                                                 */
/* ------------------------------------------------------------------ */

function SkeletonCard({ variant: v }) {
  return (
    <div
      className={`${v.cardBg} ${v.text} rounded-[1.75rem] p-3 sm:p-3.5 shadow-soft flex flex-col overflow-hidden`}
    >
      <div className={`relative ${v.plateBg} rounded-[1.4rem] aspect-[4/3.2] shimmer`} />
      <div className="px-2 pt-4 pb-2 flex flex-col flex-1">
        <div className="h-5 w-3/4 rounded-full bg-cream-50/20 shimmer" />
        <div className="mt-3 h-3 w-1/2 rounded-full bg-cream-50/15 shimmer" />
        <div className="mt-auto pt-4 flex items-center justify-between">
          <div className="h-7 w-20 rounded-full bg-cream-50/15 shimmer" />
          <div className="h-7 w-16 rounded-full bg-cream-50/15 shimmer" />
        </div>
      </div>
    </div>
  );
}

function EmptyCard() {
  return (
    <div className="sm:col-span-2 lg:col-span-3 rounded-[1.75rem] bg-cream-50 border border-forest-500/10 p-10 text-center shadow-soft">
      <p className="font-hand text-ember-500 text-2xl">~ quiet kitchen ~</p>
      <h3 className="mt-2 font-serif text-2xl text-forest-700">
        No recipes have been shared yet.
      </h3>
      <p className="mt-2 text-[13.5px] text-forest-500/70 max-w-md mx-auto">
        Once a few home cooks publish their dishes, the most-loved ones of the
        week will show up here.
      </p>
    </div>
  );
}

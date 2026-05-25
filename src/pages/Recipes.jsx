import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import {
  Search,
  Clock,
  Flame,
  Sparkles,
  ChefHat,
  Leaf,
  Globe,
  Heart,
  Star,
  Zap,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";
import Logo from "../components/Logo";
import Footer from "../components/Footer";
import ProfileMenu from "../components/ProfileMenu";
import NotificationBell from "../components/NotificationBell";
import SearchButton from "../components/SearchButton";
import ThemeToggle from "../components/ThemeToggle";
import LoadingPizza from "../components/LoadingPizza";
import FabSpeedDial from "../components/FabSpeedDial";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";

/* ------------------------------------------------------------------ */
/* Static lookup tables — share the aesthetic with Home/About         */
/* ------------------------------------------------------------------ */
const navLinks = [
  { label: "Home",       to: "/home" },
  { label: "Recipes",    to: "/recipes", active: true },
  { label: "Community",  to: "/community" },
  { label: "About",      to: "/about" },
  { label: "Contact us", to: "/contact" },
];

const COVER_FOR_CUISINE = {
  Indian:        "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=900&q=80",
  Italian:       "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=900&q=80",
  Mexican:       "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=900&q=80",
  Chinese:       "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=900&q=80",
  Japanese:      "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=900&q=80",
  Thai:          "https://images.unsplash.com/photo-1559314809-0d155014e29e?auto=format&fit=crop&w=900&q=80",
  Mediterranean: "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=900&q=80",
  American:      "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80",
  French:        "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=900&q=80",
};
const FALLBACK_COVER =
  "https://images.unsplash.com/photo-1547308283-b941a015cd5e?auto=format&fit=crop&w=900&q=80";

// Quick-filter chips along the top of the page. `match` is a predicate
// that runs against each recipe to decide which bucket it belongs in.
const QUICK_FILTERS = [
  {
    key:   "all",
    label: "All recipes",
    icon:  Sparkles,
    match: () => true,
  },
  {
    key:   "quick",
    label: "Under 30 min",
    icon:  Zap,
    match: (r) => totalMinutes(r) > 0 && totalMinutes(r) <= 30,
  },
  {
    key:   "easy",
    label: "Easy",
    icon:  ChefHat,
    match: (r) => (r.difficulty || "").toLowerCase() === "easy",
  },
  {
    key:   "vegetarian",
    label: "Vegetarian",
    icon:  Leaf,
    match: (r) => hasDietary(r, ["vegetarian", "veggie"]),
  },
  {
    key:   "vegan",
    label: "Vegan",
    icon:  Leaf,
    match: (r) => hasDietary(r, ["vegan"]),
  },
];

/* ------------------------------------------------------------------ */
/* Recipe → card-shape adapter                                         */
/* ------------------------------------------------------------------ */
function recipeCover(recipe) {
  const photos = Array.isArray(recipe.photos) ? recipe.photos : [];
  if (photos.length > 0) {
    const idx = Math.max(0, Math.min(recipe.cover_index ?? 0, photos.length - 1));
    return photos[idx];
  }
  return COVER_FOR_CUISINE[recipe.cuisine] || FALLBACK_COVER;
}

// Best-effort parse of cook_time + prep_time strings ("15 min", "1 hr 20",
// "2 hours") into integer minutes. Used by the "Under 30 min" filter and
// the recipe card's meta line.
function parseMinutes(value) {
  if (typeof value === "number") return value;
  if (!value || typeof value !== "string") return 0;
  let total = 0;
  const hourMatch = value.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hour|hours)/i);
  if (hourMatch) total += Math.round(parseFloat(hourMatch[1]) * 60);
  const minMatch = value.match(/(\d+)\s*(?:m|min|mins|minute|minutes)/i);
  if (minMatch) total += parseInt(minMatch[1], 10);
  if (total === 0) {
    // Final fallback: a bare number is treated as minutes.
    const bare = value.match(/(\d+)/);
    if (bare) total = parseInt(bare[1], 10);
  }
  return total;
}

function totalMinutes(recipe) {
  return parseMinutes(recipe.prep_time) + parseMinutes(recipe.cook_time);
}

function hasDietary(recipe, needles) {
  const tags = []
    .concat(recipe.dietary || [])
    .concat(recipe.tags || [])
    .concat(recipe.category || [])
    .map((t) => (typeof t === "string" ? t.toLowerCase() : ""))
    .filter(Boolean);
  return needles.some((n) => tags.some((t) => t.includes(n)));
}

/* ------------------------------------------------------------------ */
/* PAGE                                                                */
/* ------------------------------------------------------------------ */
export default function Recipes() {
  const { user, signOut, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [mobileNav, setMobileNav] = useState(false);

  const [recipes, setRecipes]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState("");

  // Filter state. When either is set to anything non-default, the page
  // switches into "results" mode — the curated rails hide and we show
  // one filtered grid as the primary surface.
  const [filter, setFilter]     = useState("all");
  const [query, setQuery]       = useState("");
  const isFiltering = filter !== "all" || query.trim() !== "";

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    api
      .listRecipes()
      .then((data) => {
        if (!alive) return;
        setRecipes(Array.isArray(data?.recipes) ? data.recipes : []);
      })
      .catch((err) => {
        if (alive) setError(err?.message || "Couldn't load recipes right now.");
      })
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, []);

  // Buckets for the rails ----------------------------------------------
  const trending = useMemo(
    () =>
      [...recipes]
        .sort(
          (a, b) =>
            (Number(b.likes_count) || 0) - (Number(a.likes_count) || 0)
        )
        .slice(0, 6),
    [recipes]
  );

  const quick = useMemo(
    () => recipes.filter((r) => totalMinutes(r) > 0 && totalMinutes(r) <= 30).slice(0, 8),
    [recipes]
  );

  const easy = useMemo(
    () => recipes.filter((r) => (r.difficulty || "").toLowerCase() === "easy").slice(0, 8),
    [recipes]
  );

  // The big filterable grid at the bottom honours the chip filter plus
  // a free-text search across title / cuisine / description / difficulty.
  const filteredAll = useMemo(() => {
    const f = QUICK_FILTERS.find((x) => x.key === filter) || QUICK_FILTERS[0];
    const q = query.trim().toLowerCase();
    return recipes.filter((r) => {
      if (!f.match(r)) return false;
      if (q) {
        const hay = [r.title, r.cuisine, r.description, r.difficulty]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [recipes, filter, query]);

  // -------------------------------------------------------------------

  return (
    <div className="min-h-screen bg-cream-100 text-forest-700 overflow-hidden">
      {/* ============ STICKY NAVBAR ============ */}
      <motion.header
        initial={{ y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="sticky top-4 z-50 px-4 sm:px-6"
      >
        <nav className="mx-auto max-w-7xl rounded-full bg-cream-50/90 backdrop-blur-md border border-forest-500/10 shadow-soft px-4 sm:px-6 py-3 flex items-center justify-between">
          <Link to="/home">
            <Logo />
          </Link>

          <ul className="hidden lg:flex items-center gap-7 text-[15px]">
            {navLinks.map((l) => {
              const cls = `relative transition-colors duration-300 ${
                l.active ? "text-ember-500" : "text-forest-700 hover:text-ember-500"
              }`;
              return (
                <li key={l.label}>
                  <Link to={l.to} className={cls}>
                    {l.label}
                    {l.active && (
                      <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 h-[2px] w-5 bg-ember-500 rounded-full" />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-2">
            <SearchButton className="hidden sm:flex h-10 w-10 items-center justify-center rounded-full border border-forest-500/20 text-forest-700 hover:bg-forest-500 hover:text-cream-50 transition-all duration-300" />
            <ThemeToggle className="hidden sm:grid" />
            {user && <NotificationBell />}
            {authLoading ? (
              <div className="hidden sm:block h-10 w-28 rounded-full bg-cream-200 animate-pulse" />
            ) : user ? (
              <ProfileMenu user={user} onSignOut={signOut} />
            ) : (
              <button
                onClick={() => navigate("/signup")}
                className="hidden sm:inline-flex items-center bg-ember-500 hover:bg-ember-600 text-white px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-300 shadow-soft hover:shadow-card hover:-translate-y-0.5"
              >
                Join the kitchen
              </button>
            )}
            <button
              aria-label="Menu"
              onClick={() => setMobileNav((o) => !o)}
              className="lg:hidden h-10 w-10 flex items-center justify-center rounded-full border border-forest-500/20 text-forest-700"
            >
              {mobileNav ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {mobileNav && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="lg:hidden mx-auto max-w-7xl mt-2 rounded-3xl bg-cream-50 border border-forest-500/10 shadow-soft p-2"
            >
              {navLinks.map((l) => (
                <Link
                  key={l.label}
                  to={l.to}
                  onClick={() => setMobileNav(false)}
                  className={`block px-4 py-2.5 rounded-2xl text-[14px] ${
                    l.active
                      ? "bg-ember-500/10 text-ember-600"
                      : "text-forest-700 hover:bg-cream-100"
                  }`}
                >
                  {l.label}
                </Link>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>

      {/* ============ HERO ============ */}
      <section className="relative pt-14 sm:pt-20 pb-10 px-4 sm:px-6">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-24 -left-16 w-[28rem] h-[28rem] rounded-full bg-ember-400/15 blur-3xl" />
          <div className="absolute top-12 right-0 w-[28rem] h-[28rem] rounded-full bg-sage-300/25 blur-3xl" />
          <div className="absolute bottom-0 left-1/3 w-72 h-72 rounded-full bg-butter-300/20 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-7xl text-center">
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="font-hand text-ember-500 text-2xl mb-2"
          >
            ~ what'll we cook tonight? ~
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.05 }}
            className="font-serif text-4xl sm:text-5xl md:text-6xl text-forest-700 leading-[1.05]"
          >
            Browse every recipe
            <br />
            <span className="italic text-ember-500">on the shelf</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12 }}
            className="mt-5 max-w-xl mx-auto text-[14.5px] text-forest-500/80 leading-relaxed"
          >
            Filter by mood, time, or diet — or just search for whatever's on
            your mind.
          </motion.p>

          {/* Search bar */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.18 }}
            className="mt-7 max-w-xl mx-auto"
          >
            <SmartSearch
              query={query}
              onQueryChange={setQuery}
            />
          </motion.div>
        </div>
      </section>

      {/* ============ QUICK FILTER CHIPS ============ */}
      <section className="relative px-4 sm:px-6">
        <div className="mx-auto max-w-7xl flex items-center gap-2 sm:gap-2.5 overflow-x-auto pb-1 scrollbar-hide">
          {QUICK_FILTERS.map((f) => {
            const Icon = f.icon;
            const active = filter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-[13px] font-medium shrink-0 border transition-colors ${
                  active
                    ? "bg-forest-700 border-forest-700 text-cream-50 shadow-soft"
                    : "bg-cream-50 border-forest-500/12 text-forest-700 hover:border-forest-500/30"
                }`}
              >
                <Icon size={14} className={active ? "text-butter-300" : "text-ember-500"} />
                {f.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* When the user is actively filtering or searching, hide the
          curated discovery rails and show one prominent results grid.
          Otherwise show the rails (trending / quick / easy) as discovery
          surfaces followed by the full all-recipes grid. */}
      {isFiltering ? (
        <section className="relative px-4 sm:px-6 pt-10 pb-20">
          <div className="mx-auto max-w-7xl">
            <div className="flex items-end justify-between gap-3 flex-wrap mb-5">
              <SectionHeading
                icon={Sparkles}
                eyebrow={`${filteredAll.length} match${filteredAll.length === 1 ? "" : "es"}`}
                title={
                  query.trim()
                    ? `Results for "${query.trim()}"`
                    : (QUICK_FILTERS.find((f) => f.key === filter)?.label || "Results")
                }
                subtitle={
                  query.trim() && filter !== "all"
                    ? `Filtered by "${QUICK_FILTERS.find((f) => f.key === filter)?.label}".`
                    : "Tap a chip or clear the search to browse everything again."
                }
              />
              <button
                type="button"
                onClick={() => { setFilter("all"); setQuery(""); }}
                className="inline-flex items-center gap-1.5 bg-cream-50 hover:bg-cream-200 border border-forest-500/12 text-forest-700 px-4 py-2 rounded-full text-[12.5px] font-medium transition-colors"
              >
                <X size={12} /> Clear filters
              </button>
            </div>

            {loading ? (
              <div className="mt-10 grid place-items-center py-16">
                <LoadingPizza size={56} />
              </div>
            ) : error ? (
              <p className="mt-10 text-center text-forest-500/70 text-[14px]">{error}</p>
            ) : filteredAll.length === 0 ? (
              <div className="mt-10 text-center py-12">
                <p className="text-forest-500/70 text-[14px]">
                  Nothing matches those filters. Try widening them.
                </p>
                <button
                  onClick={() => { setFilter("all"); setQuery(""); }}
                  className="mt-4 inline-flex items-center gap-1.5 bg-ember-500 hover:bg-ember-600 text-white px-4 py-2 rounded-full text-[13px] font-medium transition-colors"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {filteredAll.map((r, i) => (
                  <RecipeTile key={r.id || i} recipe={r} index={i} />
                ))}
              </div>
            )}
          </div>
        </section>
      ) : (
        <>
          {/* ============ TRENDING ============ */}
          <RecipeRail
            title="Trending in the kitchen"
            subtitle="What home cooks are firing up right now."
            eyebrow="Most liked"
            icon={Flame}
            recipes={trending}
            loading={loading}
            emptyHint="No trending recipes yet — be the first to publish one."
          />

          {/* ============ QUICK TO MAKE ============ */}
          <RecipeRail
            title="Done before dinner gets cold"
            subtitle="30 minutes or less from chopping board to plate."
            eyebrow="Quick wins"
            icon={Clock}
            recipes={quick}
            loading={loading}
            emptyHint="No short-time recipes here yet — try the All Recipes section."
          />

          {/* ============ EASY ============ */}
          <RecipeRail
            title="Easy to start with"
            subtitle="Beginner-friendly recipes — perfect for a quiet evening."
            eyebrow="No-stress cooking"
            icon={ChefHat}
            recipes={easy}
            loading={loading}
            emptyHint="No easy-tagged recipes yet — check All Recipes below."
          />

          {/* ============ ALL RECIPES GRID ============ */}
          <section className="relative px-4 sm:px-6 pt-12 pb-20">
            <div className="mx-auto max-w-7xl">
              <SectionHeading
                icon={Sparkles}
                eyebrow={`${recipes.length} recipes`}
                title="All recipes"
                subtitle="Everything on the shelf — pick a chip or search above to narrow down."
              />

              {loading ? (
                <div className="mt-10 grid place-items-center py-16">
                  <LoadingPizza size={56} />
                </div>
              ) : error ? (
                <p className="mt-10 text-center text-forest-500/70 text-[14px]">{error}</p>
              ) : recipes.length === 0 ? (
                <p className="mt-10 text-center text-forest-500/70 text-[14px]">
                  No recipes yet — be the first to publish one.
                </p>
              ) : (
                <div className="mt-7 grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                  {recipes.map((r, i) => (
                    <RecipeTile key={r.id || i} recipe={r} index={i} />
                  ))}
                </div>
              )}
            </div>
          </section>
        </>
      )}

      <Footer />
      <FabSpeedDial />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Reusable bits                                                       */
/* ------------------------------------------------------------------ */

function SectionHeading({ icon: Icon, eyebrow, title, subtitle }) {
  return (
    <div className="leading-tight">
      {eyebrow && (
        <div className="inline-flex items-center gap-1.5 mb-1">
          {Icon && <Icon size={12} className="text-ember-500" />}
          <span className="text-[10.5px] uppercase tracking-[0.14em] text-forest-500/65">
            {eyebrow}
          </span>
        </div>
      )}
      <h2 className="font-serif text-[1.6rem] sm:text-[1.95rem] text-forest-700">
        {title}
      </h2>
      {subtitle && (
        <p className="text-[12.5px] text-forest-500/65 mt-1 max-w-md">{subtitle}</p>
      )}
    </div>
  );
}

/**
 * Horizontal scroll rail showing a curated subset of recipes.
 * Used by the Trending / Quick / Easy sections.
 */
function RecipeRail({ title, subtitle, eyebrow, icon, recipes, loading, emptyHint }) {
  return (
    <section className="relative px-4 sm:px-6 pt-10 sm:pt-12">
      <div className="mx-auto max-w-7xl">
        <SectionHeading icon={icon} eyebrow={eyebrow} title={title} subtitle={subtitle} />

        <div className="mt-6">
          {loading ? (
            <div className="flex items-stretch gap-4 sm:gap-5 overflow-x-auto pb-3 scrollbar-hide">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="shrink-0 w-[260px] sm:w-[280px] aspect-[5/6] rounded-[1.5rem] bg-cream-200 animate-pulse"
                />
              ))}
            </div>
          ) : recipes.length === 0 ? (
            <p className="text-[13px] text-forest-500/65 italic py-4">{emptyHint}</p>
          ) : (
            <div className="flex items-stretch gap-4 sm:gap-5 overflow-x-auto pb-3 -mx-4 sm:-mx-6 px-4 sm:px-6 snap-x snap-mandatory scrollbar-hide">
              {recipes.map((r, i) => (
                <div
                  key={r.id || i}
                  className="shrink-0 snap-start w-[260px] sm:w-[280px]"
                >
                  <RecipeTile recipe={r} index={i} compact />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * Single recipe card — used in the rails (compact) and the all-recipes
 * grid. Clicking navigates to /recipes/:id.
 */
function RecipeTile({ recipe, index = 0, compact = false }) {
  const cover = recipeCover(recipe);
  const minutes = totalMinutes(recipe);
  const meta = [
    minutes > 0 ? `${minutes} min` : null,
    recipe.difficulty,
    recipe.cuisine,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ delay: (index % 6) * 0.04, duration: 0.45 }}
      whileHover={{ y: -4 }}
      className="group h-full"
    >
      <Link
        to={`/recipes/${recipe.id || ""}`}
        className="block h-full bg-cream-50 rounded-[1.5rem] border border-forest-500/8 shadow-soft hover:shadow-card transition-shadow overflow-hidden"
      >
        <div className="relative aspect-[5/4] overflow-hidden">
          <img
            src={cover}
            alt={recipe.title || "Recipe"}
            draggable={false}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 pointer-events-none"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/0 to-black/35 pointer-events-none" />
          {recipe.cuisine && (
            <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-medium bg-cream-50/90 backdrop-blur-sm shadow-sm text-forest-700">
              <Globe size={11} className="text-ember-500" />
              {recipe.cuisine}
            </span>
          )}
          {(Number(recipe.likes_count) || 0) > 0 && (
            <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-cream-50/90 backdrop-blur-sm shadow-sm text-ember-500">
              <Heart size={10} fill="currentColor" />
              {recipe.likes_count}
            </span>
          )}
        </div>
        <div className={`px-4 ${compact ? "py-3.5" : "py-4"}`}>
          <h3 className="font-serif text-[1.1rem] sm:text-[1.15rem] text-forest-700 leading-tight line-clamp-2">
            {recipe.title || "Untitled"}
          </h3>
          {meta && (
            <p className="mt-1.5 text-[11.5px] text-forest-500/70 inline-flex items-center gap-1">
              <Clock size={10} />
              {meta}
            </p>
          )}
          {!compact && recipe.author_username && (
            <p className="mt-2 text-[11px] text-forest-500/55">
              by <span className="text-forest-700">@{recipe.author_username}</span>
              {Number(recipe.average_rating) > 0 && (
                <span className="ml-2 inline-flex items-center gap-0.5 text-butter-500">
                  <Star size={10} fill="currentColor" />
                  {Number(recipe.average_rating).toFixed(1)}
                </span>
              )}
            </p>
          )}
        </div>
      </Link>
    </motion.article>
  );
}

/* ------------------------------------------------------------------ */
/* Smart search — typeahead dropdown backed by /api/search/suggest    */
/* ------------------------------------------------------------------ */
/**
 * Same data source as the navbar's global search, but inline. Two click
 * behaviors depending on what the user picks:
 *   - Recipe match  → navigate to /recipes/:id (leaves this page)
 *   - Tag / cuisine → fill the search input → filters the page's grid
 *
 * Debounced 180ms so we don't flood the API on every keystroke.
 */
function SmartSearch({ query, onQueryChange }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState({ recipes: [], tags: [], collections: [] });
  const [loading, setLoading] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const wrapRef = useRef(null);
  const inputRef = useRef(null);
  const debounceRef = useRef(null);
  const abortRef = useRef(null);
  const navigate = useNavigate();

  // Close dropdown when clicking anywhere outside the search area.
  useEffect(() => {
    if (!open) return;
    function onClick(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  // Debounced API call as the user types.
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const trimmed = query.trim();
    if (trimmed === "") {
      setData({ recipes: [], tags: [], collections: [] });
      setLoading(false);
      return;
    }
    setLoading(true);
    debounceRef.current = setTimeout(async () => {
      if (abortRef.current) abortRef.current.abort();
      const ctl = new AbortController();
      abortRef.current = ctl;
      try {
        const res = await api.suggest(trimmed, ctl.signal);
        if (abortRef.current !== ctl) return;
        setData({
          recipes:     res?.recipes     || [],
          tags:        res?.tags        || [],
          collections: res?.collections || [],
        });
        setActiveIdx(0);
        setLoading(false);
      } catch (err) {
        if (err?.name !== "AbortError") setLoading(false);
      }
    }, 180);
    return () => clearTimeout(debounceRef.current);
  }, [query]);

  // Flatten suggestions for keyboard navigation.
  const items = useMemo(() => {
    const list = [];
    data.recipes.forEach((r) => list.push({ kind: "recipe", data: r }));
    data.tags.forEach((t) => list.push({ kind: "tag", data: t }));
    data.collections.forEach((c) => list.push({ kind: "collection", data: c }));
    return list;
  }, [data]);

  function pick(item) {
    if (!item) return;
    if (item.kind === "recipe") {
      navigate(`/recipes/${item.data.id}`);
      setOpen(false);
      return;
    }
    // Tags & cuisines/categories just feed the search → page filters.
    const term =
      item.data.label ||
      item.data.cuisine ||
      item.data.category ||
      item.data.title ||
      "";
    if (term) {
      onQueryChange(term);
      setOpen(false);
      inputRef.current?.blur();
    }
  }

  function onKey(e) {
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!open && items.length > 0 && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      setOpen(true);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(items.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      // If a suggestion is highlighted, activate it. Otherwise let the
      // raw query stand as the filter (default form submit behaviour).
      if (items[activeIdx]) {
        e.preventDefault();
        pick(items[activeIdx]);
      }
    }
  }

  const showDropdown = open && query.trim() !== "";
  const hasResults = items.length > 0;

  return (
    <div ref={wrapRef} className="relative">
      <label className="relative block">
        <span className="absolute inset-y-0 left-4 grid place-items-center text-forest-500/55">
          <Search size={16} />
        </span>
        <input
          ref={inputRef}
          type="search"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onQueryChange(e.target.value);
            setOpen(true);
          }}
          onKeyDown={onKey}
          placeholder="Search by name, cuisine, or vibe…"
          autoComplete="off"
          spellCheck={false}
          className="w-full bg-cream-50 border border-forest-500/12 rounded-full pl-11 pr-10 py-3.5 text-[14.5px] placeholder:text-forest-500/40 outline-none focus:border-ember-500/40 transition-colors shadow-soft"
        />
        {query && (
          <button
            type="button"
            onClick={() => { onQueryChange(""); inputRef.current?.focus(); }}
            aria-label="Clear search"
            className="absolute inset-y-0 right-3 my-auto h-7 w-7 grid place-items-center rounded-full text-forest-500/55 hover:bg-forest-500/8 hover:text-forest-700 transition-colors"
          >
            <X size={14} />
          </button>
        )}
      </label>

      <AnimatePresence>
        {showDropdown && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 right-0 top-full mt-2 bg-cream-50 rounded-3xl border border-forest-500/10 shadow-float overflow-hidden z-30 text-left"
          >
            {loading ? (
              <div className="px-5 py-5">
                <ShimmerRow />
                <ShimmerRow />
                <ShimmerRow />
              </div>
            ) : !hasResults ? (
              <p className="px-5 py-6 text-[13px] text-forest-500/65 italic">
                Nothing matches "{query.trim()}". Try a different word, or hit
                Enter to search the loaded recipes anyway.
              </p>
            ) : (
              <div className="max-h-[420px] overflow-y-auto py-2">
                {data.recipes.length > 0 && (
                  <SuggestionGroup label="Recipes">
                    {data.recipes.map((r, i) => {
                      const flat = i;
                      return (
                        <SuggestionRow
                          key={`r-${r.id || i}`}
                          active={flat === activeIdx}
                          onMouseEnter={() => setActiveIdx(flat)}
                          onClick={() => pick({ kind: "recipe", data: r })}
                          icon={ChefHat}
                          title={r.title}
                          subtitle={[r.cuisine, r.difficulty, r.cook_time].filter(Boolean).join(" · ")}
                        />
                      );
                    })}
                  </SuggestionGroup>
                )}
                {data.tags.length > 0 && (
                  <SuggestionGroup label="Tags">
                    {data.tags.map((t, i) => {
                      const flat = data.recipes.length + i;
                      return (
                        <SuggestionRow
                          key={`t-${t.label || i}`}
                          active={flat === activeIdx}
                          onMouseEnter={() => setActiveIdx(flat)}
                          onClick={() => pick({ kind: "tag", data: t })}
                          icon={Sparkles}
                          title={t.label}
                          subtitle={t.count ? `${t.count} recipe${t.count === 1 ? "" : "s"}` : null}
                        />
                      );
                    })}
                  </SuggestionGroup>
                )}
                {data.collections.length > 0 && (
                  <SuggestionGroup label="Cuisines & categories">
                    {data.collections.map((c, i) => {
                      const flat =
                        data.recipes.length + data.tags.length + i;
                      return (
                        <SuggestionRow
                          key={`c-${i}`}
                          active={flat === activeIdx}
                          onMouseEnter={() => setActiveIdx(flat)}
                          onClick={() => pick({ kind: "collection", data: c })}
                          icon={Globe}
                          title={c.title}
                          subtitle={c.count ? `${c.count} recipe${c.count === 1 ? "" : "s"}` : null}
                        />
                      );
                    })}
                  </SuggestionGroup>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function SuggestionGroup({ label, children }) {
  return (
    <div className="mb-1 last:mb-0">
      <div className="px-5 pt-2 pb-1 text-[10px] uppercase tracking-[0.14em] text-forest-500/55 font-medium">
        {label}
      </div>
      <ul>{children}</ul>
    </div>
  );
}

function SuggestionRow({ icon: Icon, title, subtitle, active, onClick, onMouseEnter }) {
  return (
    <li>
      <button
        type="button"
        onMouseEnter={onMouseEnter}
        // Use onMouseDown rather than onClick — clicking blurs the input
        // before onClick fires, which closes the dropdown via the
        // outside-click handler. mousedown beats blur.
        onMouseDown={(e) => {
          e.preventDefault();
          onClick?.();
        }}
        className={`w-full flex items-center gap-3 px-5 py-2.5 text-left transition-colors ${
          active ? "bg-forest-500/8" : "hover:bg-forest-500/5"
        }`}
      >
        <span className="h-8 w-8 rounded-full bg-cream-200 grid place-items-center text-forest-700 shrink-0">
          <Icon size={14} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13.5px] text-forest-700 truncate">
            {title}
          </span>
          {subtitle && (
            <span className="block text-[11.5px] text-forest-500/60 truncate">
              {subtitle}
            </span>
          )}
        </span>
      </button>
    </li>
  );
}

function ShimmerRow() {
  return (
    <div className="flex items-center gap-3 py-2">
      <div className="h-8 w-8 rounded-full bg-cream-200 animate-pulse" />
      <div className="flex-1 space-y-1.5">
        <div className="h-3 rounded bg-cream-200 animate-pulse w-3/4" />
        <div className="h-2.5 rounded bg-cream-200 animate-pulse w-1/2" />
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import {
  Search,
  Bookmark,
  Plus,
  Clock,
  Flame,
  Heart,
  MessageCircle,
  ChevronRight,
  ChevronLeft,
  Leaf,
  Users,
  Globe,
  Menu,
  X,
  MapPin,
  ChefHat,
  Sparkles,
} from "lucide-react";
import Logo from "../components/Logo";
import Footer from "../components/Footer";
import HomeHero from "../components/HomeHero";
import SearchButton, { SearchOverlay } from "../components/SearchButton";
import FabSpeedDial from "../components/FabSpeedDial";
import StoryBar from "../components/StoryBar";
import TipOfTheDay from "../components/TipOfTheDay";
import StoryViewer from "../components/StoryViewer";
import CreateStoryModal from "../components/CreateStoryModal";
import RecipePhotoSlider from "../components/RecipePhotoSlider";
import ProfileMenu from "../components/ProfileMenu";
import RecipeActionsMenu from "../components/RecipeActionsMenu";
import NotificationBell from "../components/NotificationBell";
import ThemeToggle from "../components/ThemeToggle";
import UserAvatar from "../components/UserAvatar";
import LoadingPizza from "../components/LoadingPizza";
import { pickRecipeCover } from "../lib/recipeCover";
import { useAuth } from "../lib/auth";

/* ------------------------------------------------------------------ */
/* A curated cuisine palette — each tile uses its representative dish
   as the circular cover. Clicking a tile opens the live-search overlay
   pre-filled with that cuisine name, so recipes + chefs surface
   immediately. */
const CUISINE_TILES = [
  {
    name: "Italian",
    image:
      "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=400&q=80",
    accent: "from-ember-500/30 to-butter-300/20",
  },
  {
    name: "Indian",
    image:
      "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=400&q=80",
    accent: "from-ember-500/30 to-ember-600/20",
  },
  {
    name: "Japanese",
    image:
      "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=400&q=80",
    accent: "from-rose-300/40 to-forest-500/15",
  },
  {
    name: "Thai",
    image:
      "https://images.unsplash.com/photo-1559314809-0d155014e29e?auto=format&fit=crop&w=400&q=80",
    accent: "from-butter-300/40 to-ember-500/20",
  },
  {
    name: "Mexican",
    image:
      "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=400&q=80",
    accent: "from-ember-500/35 to-butter-300/15",
  },
  {
    name: "Mediterranean",
    image:
      "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=400&q=80",
    accent: "from-sage-300/50 to-butter-300/15",
  },
  {
    name: "French",
    image:
      "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=400&q=80",
    accent: "from-butter-300/40 to-forest-500/15",
  },
  {
    name: "Chinese",
    image:
      "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=400&q=80",
    accent: "from-ember-500/25 to-forest-500/15",
  },
];

const navLinks = [
  { label: "Home",       to: "/home", active: true },
  { label: "Recipes",    to: "/recipes" },
  { label: "Community",  to: "/community" },
  { label: "About",      to: "/about" },
  { label: "Contact us", to: "/contact" },
];

/* ------------------------------------------------------------------ */
/* PAGE                                                               */
/* ------------------------------------------------------------------ */
// Cuisine → demo cover image (we don't have real photo uploads yet, so we
// fall back to a curated Unsplash photo that matches the cuisine).
const COVER_FOR_CUISINE = {
  Indian:
    "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=900&q=80",
  Italian:
    "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=900&q=80",
  Mexican:
    "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=900&q=80",
  Chinese:
    "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=900&q=80",
  Japanese:
    "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=900&q=80",
  Thai:
    "https://images.unsplash.com/photo-1559314809-0d155014e29e?auto=format&fit=crop&w=900&q=80",
  Mediterranean:
    "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=900&q=80",
  American:
    "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80",
  French:
    "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=900&q=80",
};
const FALLBACK_COVER =
  "https://images.unsplash.com/photo-1547308283-b941a015cd5e?auto=format&fit=crop&w=900&q=80";

// Rotating palette so the card row stays visually varied.
const CARD_PALETTES = [
  { bg: "bg-ember-500",  text: "text-cream-50" },
  { bg: "bg-forest-500", text: "text-cream-50" },
  { bg: "bg-butter-300", text: "text-forest-700" },
  { bg: "bg-sage-300",   text: "text-forest-700" },
];

/**
 * Pull a usable string id out of a backend Recipe regardless of which
 * code path produced it. Different endpoints decorate documents
 * differently — this normalizes them so route links never break.
 *
 *   - decorated via getKey() → { id: "abc..." }
 *   - raw model toArray()    → { _id: "abc..." }
 *   - raw aggregation cursor → { _id: { $oid: "abc..." } }
 */
function extractRecipeId(recipe) {
  if (!recipe) return "";
  const raw = recipe.id ?? recipe._id;
  if (typeof raw === "string") return raw;
  if (raw && typeof raw === "object") return raw.$oid || "";
  return "";
}

/** Adapt a backend Recipe into the shape RecipeCard expects. */
function recipeToCard(recipe, index) {
  const palette = CARD_PALETTES[index % CARD_PALETTES.length];
  const time = [recipe.prep_time, recipe.cook_time].filter(Boolean).join(" + ");
  const meta = [time || null, recipe.difficulty, recipe.cuisine]
    .filter(Boolean)
    .join(" · ");

  // Pick the badge: difficulty for the first card, then a tag, then cuisine.
  let badge = "Featured";
  let BadgeIcon = Sparkles;
  if (index === 0) {
    badge = "Trending";
    BadgeIcon = Flame;
  } else if (recipe.tags?.length) {
    badge = recipe.tags[0];
    BadgeIcon = Heart;
  } else if (recipe.cuisine) {
    badge = recipe.cuisine;
    BadgeIcon = MapPin;
  }

  // Use uploaded photos when present (with the user's chosen cover
  // photo first), otherwise fall back to the cuisine-based stock image.
  const uploaded = Array.isArray(recipe.photos) ? recipe.photos : [];
  const orderedPhotos =
    uploaded.length > 1
      ? (() => {
          const idx = Math.max(
            0,
            Math.min(recipe.cover_index ?? 0, uploaded.length - 1)
          );
          if (idx === 0) return uploaded;
          return [uploaded[idx], ...uploaded.slice(0, idx), ...uploaded.slice(idx + 1)];
        })()
      : uploaded;

  return {
    id: extractRecipeId(recipe),
    title: recipe.title,
    meta,
    badge,
    badgeIcon: BadgeIcon,
    bg: palette.bg,
    text: palette.text,
    photos: orderedPhotos,
    image:
      orderedPhotos[0] || COVER_FOR_CUISINE[recipe.cuisine] || FALLBACK_COVER,
    fallbackImage: COVER_FOR_CUISINE[recipe.cuisine] || FALLBACK_COVER,
    author: recipe.author_username || "Anonymous",
    authorAvatarUrl: recipe.author_avatar_url || null,
    likesCount: recipe.likes_count || 0,
    averageRating: recipe.average_rating || 0,
    ratingsCount: recipe.ratings_count || 0,
    authorInitial: (recipe.author_username?.[0] || "?").toUpperCase(),
  };
}

export default function Home() {
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInitialQuery, setSearchInitialQuery] = useState("");

  function openSearch(query = "") {
    setSearchInitialQuery(query);
    setSearchOpen(true);
  }

  // -------- STORIES wiring --------
  const [storyViewerStart, setStoryViewerStart] = useState(null); // null = closed
  const [createStoryOpen, setCreateStoryOpen]   = useState(false);
  const [storyRefreshKey, setStoryRefreshKey]   = useState(0);
  const [storyBuckets, setStoryBuckets]         = useState([]);

  function handleOpenViewer(idx) {
    // Snapshot the live buckets from the global the StoryBar exposes.
    setStoryBuckets(window.__cookbookStoryBuckets || []);
    setStoryViewerStart(idx);
  }

  // Listen for the global "open story editor" event the speed-dial
  // dispatches. We claim the event with preventDefault so the dial
  // doesn't navigate away from this page.
  useEffect(() => {
    function onOpenStory(e) {
      e.preventDefault?.();
      setCreateStoryOpen(true);
    }
    window.addEventListener("cookbook:openStory", onOpenStory);
    return () => window.removeEventListener("cookbook:openStory", onOpenStory);
  }, []);
  const navigate = useNavigate();
  const { user, loading, signOut } = useAuth();

  // Real recipes from the backend
  const [realRecipes, setRealRecipes] = useState([]);
  const [recipesLoading, setRecipesLoading] = useState(true);

  // Personalized "For You" feed — backend scores recipes against the
  // user's evolving preference profile and annotates each one with a
  // `reason` line. We render this in place of the old static section.
  const [forYouRecipes, setForYouRecipes] = useState([]);
  const [forYouLoading, setForYouLoading] = useState(true);
  const [forYouPersonalized, setForYouPersonalized] = useState(false);
  const [cooksFollow, setCooksFollow] = useState([]);
  const [savedRecipes, setSavedRecipes] = useState([]);
  const [savedLoading, setSavedLoading] = useState(false);

  // "Cook from your pantry" — recipes where the signed-in user already
  // has most of the ingredients on hand.
  const [pantryRecipes, setPantryRecipes] = useState([]);
  const [pantryLoading, setPantryLoading] = useState(false);
  const [pantrySize, setPantrySize] = useState(0);

  useEffect(() => {
    if (!user) {
      setSavedRecipes([]);
      return;
    }
    let alive = true;
    setSavedLoading(true);
    api
      .savedRecipes()
      .then((data) => {
        if (alive) setSavedRecipes((data.recipes || []).slice(0, 3));
      })
      .catch(() => {
        if (alive) setSavedRecipes([]);
      })
      .finally(() => alive && setSavedLoading(false));
    return () => {
      alive = false;
    };
  }, [user?.id]);

  useEffect(() => {
    if (!user) {
      setCooksFollow([]);
      return;
    }
    let alive = true;
    api
      .followingPreview()
      .then((data) => {
        if (alive) setCooksFollow((data.items || []).slice(0, 2));
      })
      .catch(() => {
        if (alive) setCooksFollow([]);
      });
    return () => {
      alive = false;
    };
  }, [user?.id]);

  useEffect(() => {
    let alive = true;
    api
      .listRecipes()
      .then((data) => {
        if (alive) setRealRecipes(data.recipes || []);
      })
      .catch(() => {
        if (alive) setRealRecipes([]);
      })
      .finally(() => alive && setRecipesLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    setForYouLoading(true);
    api
      .forYouRecipes()
      .then((data) => {
        if (!alive) return;
        setForYouRecipes(data?.recipes || []);
        setForYouPersonalized(!!data?.personalized);
      })
      .catch(() => {
        if (alive) setForYouRecipes([]);
      })
      .finally(() => alive && setForYouLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  // Pantry-matched recipes — only fetch if there's a user signed in.
  useEffect(() => {
    if (!user) {
      setPantryRecipes([]);
      setPantrySize(0);
      return;
    }
    let alive = true;
    setPantryLoading(true);
    api
      .fromPantryRecipes()
      .then((data) => {
        if (!alive) return;
        setPantryRecipes(data?.recipes || []);
        setPantrySize(data?.pantry_size || 0);
      })
      .catch(() => {
        if (alive) setPantryRecipes([]);
      })
      .finally(() => alive && setPantryLoading(false));
    return () => {
      alive = false;
    };
  }, [user?.id]);

  const recipeCards = realRecipes.slice(0, 4).map(recipeToCard);

  // Cards for the For-You grid carry the recommendation `reason` from
  // the backend so we can show it as a small chip on each card.
  const forYouCards = forYouRecipes.map((r, i) => ({
    ...recipeToCard(r, i),
    reason: r.reason,
    exploration: !!r.exploration,
  }));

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
              const linkClass = `relative transition-colors duration-300 ${
                l.active
                  ? "text-ember-500"
                  : "text-forest-700 hover:text-ember-500"
              }`;
              const inner = (
                <>
                  {l.label}
                  {l.active && (
                    <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 h-[2px] w-5 bg-ember-500 rounded-full" />
                  )}
                </>
              );
              return (
                <li key={l.label}>
                  {l.to ? (
                    <Link to={l.to} className={linkClass}>
                      {inner}
                    </Link>
                  ) : (
                    <a href="#" className={linkClass}>
                      {inner}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-2">
            <SearchButton className="hidden sm:flex h-10 w-10 items-center justify-center rounded-full border border-forest-500/20 text-forest-700 hover:bg-forest-500 hover:text-cream-50 transition-all duration-300" />
            <ThemeToggle className="hidden sm:grid" />
            {user && <NotificationBell />}
            {loading ? (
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
              onClick={() => setOpen((o) => !o)}
              className="lg:hidden h-10 w-10 flex items-center justify-center rounded-full border border-forest-500/20 text-forest-700"
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </nav>
      </motion.header>

      {/* ============ PERSONALIZED HERO ============ */}
      <HomeHero username={user?.username || "there"} />

      {/* ============ SEARCH + FILTERS ============ */}
      <section className="relative -mt-32 sm:-mt-36 px-4 sm:px-6 z-30">
        <div className="mx-auto max-w-5xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="bg-cream-50 rounded-full shadow-float border border-forest-500/10 p-2 pl-5 sm:pl-6 flex items-center gap-3"
          >
            <Search size={18} className="text-forest-500/60 shrink-0" />
            <input
              type="text"
              readOnly
              placeholder="What's in your fridge? Try paneer, tomato, onion…"
              onMouseDown={(e) => {
                // Prevent focus on the readOnly input so the overlay's
                // own input gets the keyboard cursor cleanly.
                e.preventDefault();
                openSearch("");
              }}
              className="flex-1 bg-transparent outline-none text-forest-700 placeholder:text-forest-500/50 text-sm sm:text-[15px] py-3 cursor-pointer"
            />
            <button
              onClick={() => openSearch("")}
              className="bg-ember-500 hover:bg-ember-600 text-white px-5 sm:px-6 py-3 rounded-full text-sm font-medium transition-all duration-300 shadow-soft whitespace-nowrap"
            >
              Find recipes
            </button>
          </motion.div>

        </div>
      </section>

      {/* ============ STORIES — real story bar ============ */}
      <StoryBar
        onOpenViewer={handleOpenViewer}
        onOpenCreate={() => setCreateStoryOpen(true)}
        refreshKey={storyRefreshKey}
      />

      {/* ============ "Cook from your pantry" — only for signed-in
            users with a populated pantry that produces matches.
            Hidden when there's nothing meaningful to show. ============ */}
      {user && pantryRecipes.length > 0 && (
        <section className="relative px-4 sm:px-6 pt-10 sm:pt-12">
          <div className="mx-auto max-w-7xl">
            <div className="flex items-end justify-between gap-3 mb-2">
              <div className="leading-tight">
                <div className="inline-flex items-center gap-1.5 mb-1">
                  <span className="text-base">🥕</span>
                  <span className="text-[10.5px] uppercase tracking-[0.14em] text-forest-500/65">
                    From your pantry
                  </span>
                </div>
                <h2 className="font-serif text-[1.7rem] sm:text-[2rem] text-forest-700 leading-tight">
                  Make tonight from what you've got
                </h2>
                <p className="text-[12.5px] text-forest-500/65 mt-1 max-w-md">
                  You have {pantrySize} ingredient{pantrySize === 1 ? "" : "s"} stocked
                  — here's what you can cook right now.
                </p>
              </div>
              <Link
                to="/pantry"
                className="hidden sm:inline-flex items-center gap-1 text-[12.5px] text-ember-500 hover:text-ember-600 font-medium transition-colors"
              >
                Manage pantry →
              </Link>
            </div>
            <PantryRail
              loading={pantryLoading}
              recipes={pantryRecipes}
            />
          </div>
        </section>
      )}

      {/* When the user has no pantry yet, show a gentle nudge instead
          of the rail so they discover the feature exists. */}
      {user && pantryRecipes.length === 0 && !pantryLoading && pantrySize === 0 && (
        <section className="relative px-4 sm:px-6 pt-10 sm:pt-12">
          <div className="mx-auto max-w-7xl">
            <Link
              to="/pantry"
              className="block rounded-[1.5rem] border border-dashed border-forest-500/20 hover:border-forest-500/40 bg-cream-50/80 hover:bg-cream-50 p-5 sm:p-6 transition-colors"
            >
              <div className="flex items-center gap-4">
                <span className="h-12 w-12 rounded-full bg-sage-300/40 grid place-items-center text-2xl shrink-0">
                  🥕
                </span>
                <div className="flex-1 min-w-0 leading-tight">
                  <h3 className="font-serif text-[1.3rem] text-forest-700">
                    Cook from what you've got
                  </h3>
                  <p className="text-[12.5px] text-forest-500/65 mt-0.5">
                    Tell us what's in your pantry — we'll match recipes you
                    can make without another grocery run.
                  </p>
                </div>
                <span className="text-ember-500 text-[13px] font-medium shrink-0">
                  Set up →
                </span>
              </div>
            </Link>
          </div>
        </section>
      )}

      {/* ============ "For You" — personalized recommendation feed ============ */}
      <section className="relative px-4 sm:px-6 pt-10 sm:pt-12">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-end justify-between gap-3 mb-2">
            <div className="leading-tight">
              <div className="inline-flex items-center gap-1.5 mb-1">
                <Sparkles size={12} className="text-ember-500" />
                <span className="text-[10.5px] uppercase tracking-[0.14em] text-forest-500/65">
                  For you
                </span>
              </div>
              <h2 className="font-serif text-[1.7rem] sm:text-[2rem] text-forest-700 leading-tight">
                {forYouPersonalized
                  ? "Picked for your taste"
                  : "Trending in the kitchen"}
              </h2>
              <p className="text-[12.5px] text-forest-500/65 mt-1 max-w-md">
                {forYouPersonalized
                  ? "Cooked, saved, and searched — your feed gets smarter every time you cook."
                  : "Save a few recipes and we'll start tailoring your feed."}
              </p>
            </div>
          </div>

          <ForYouRail
            loading={forYouLoading}
            cards={forYouCards}
          />
        </div>
      </section>

      {/* ============ 3-COLUMN: Kitchen shelf / From cooks / Tip ============ */}
      <section className="relative px-4 sm:px-6 pt-10 sm:pt-12">
        <div className="mx-auto max-w-7xl grid lg:grid-cols-12 gap-5 sm:gap-6">
          <KitchenShelf
            savedRecipes={savedRecipes}
            loading={savedLoading}
            onOpenSearch={openSearch}
            onViewAllSaved={() =>
              navigate("/profile", { state: { tab: "saved" } })
            }
            onNavigate={navigate}
          />

          {/* From cooks you follow */}
          <div className="lg:col-span-6 bg-cream-50 rounded-[1.5rem] p-5 border border-forest-500/8">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-[1.15rem] text-forest-700">
                From cooks you follow
              </h3>
              <Link
                to="/community"
                className="text-[12px] text-ember-500 font-medium hover:text-ember-600 inline-flex items-center gap-1"
              >
                View all
                <ChevronRight size={12} />
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              {user && cooksFollow.length > 0 ? (
                cooksFollow.map((p) => (
                  <FollowPost key={`${p.author}-${p.id || p.time}`} p={p} />
                ))
              ) : (
                <p className="sm:col-span-2 text-[13px] text-forest-500/65 py-6 text-center">
                  {user
                    ? "Follow a few cooks and their latest posts will show up here."
                    : "Sign in and follow cooks to see what they're sharing."}
                </p>
              )}
            </div>
          </div>

          {/* Kitchen tip of the day — driven by admin-curated tip
              (set in /admin/tips). Falls back to a soft placeholder
              when no tip is currently active. */}
          <TipOfTheDay />
        </div>
      </section>

      {/* ============ CUISINES YOU CRAVE ============ */}
      <section className="relative px-4 sm:px-6 pt-12 sm:pt-14">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            icon={Globe}
            title="Cuisines you crave"
            actionLabel="See all kitchens"
          />
          <p className="text-[12.5px] text-forest-500/65 mt-1 mb-6 max-w-md">
            Tap a kitchen — we'll pull every recipe + chef who cooks it.
          </p>

          {/* Horizontal scroll row of round tiles — feels like
              flipping through a curated cookbook shelf. */}
          <div className="flex items-start gap-5 sm:gap-6 overflow-x-auto pb-2 -mx-1 px-1 scrollbar-hide">
            {CUISINE_TILES.map((tile, i) => {
              const count = realRecipes.filter(
                (r) => (r.cuisine || "").toLowerCase() === tile.name.toLowerCase()
              ).length;
              return (
                <motion.button
                  key={tile.name}
                  type="button"
                  onClick={() => openSearch(tile.name)}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.04, duration: 0.45 }}
                  className="group flex flex-col items-center gap-3 shrink-0 w-[112px] sm:w-[124px]"
                  aria-label={`Browse ${tile.name} recipes`}
                >
                  <span className="relative block">
                    {/* Subtle backing glow — colour matches the tile */}
                    <span
                      className={`absolute inset-0 rounded-full bg-gradient-to-br ${tile.accent} blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 -z-10 scale-110`}
                    />
                    <span className="block h-28 w-28 sm:h-32 sm:w-32 rounded-full overflow-hidden ring-2 ring-cream-50 shadow-soft group-hover:ring-ember-500/40 group-hover:shadow-card transition-all duration-300 group-hover:-translate-y-1">
                      <img
                        src={tile.image}
                        alt=""
                        loading="lazy"
                        draggable={false}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.06] pointer-events-none"
                      />
                    </span>
                    {/* Tiny sparkle in the corner on hover */}
                    <Sparkles
                      size={14}
                      className="absolute -top-1 -right-1 text-ember-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                    />
                  </span>
                  <div className="text-center leading-tight">
                    <div className="font-serif text-[1.05rem] text-forest-700 group-hover:text-ember-500 transition-colors">
                      {tile.name}
                    </div>
                    <div className="text-[11px] text-forest-500/65 mt-0.5">
                      {count > 0 ? `${count} recipe${count === 1 ? "" : "s"}` : "explore"}
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      </section>

      <Footer />

      {/* Floating "+" speed dial — Recipe / Post / Story */}
      <FabSpeedDial />

      {/* Live-search overlay — the same one the navbar SearchButton uses.
          The fridge bar at the top of the page opens it via setSearchOpen. */}
      <AnimatePresence>
        {searchOpen && (
          <SearchOverlay
            initialQuery={searchInitialQuery}
            onClose={() => setSearchOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Story viewer + creator */}
      <AnimatePresence>
        {storyViewerStart !== null && (
          <StoryViewer
            buckets={storyBuckets}
            startBucket={storyViewerStart}
            currentUser={user}
            onClose={() => setStoryViewerStart(null)}
            onChange={() => setStoryRefreshKey((k) => k + 1)}
          />
        )}
      </AnimatePresence>
      <CreateStoryModal
        open={createStoryOpen}
        user={user}
        onClose={() => setCreateStoryOpen(false)}
        onCreated={() => {
          setCreateStoryOpen(false);
          setStoryRefreshKey((k) => k + 1);
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* SECTION HEADING                                                    */
/* ------------------------------------------------------------------ */
function SectionHeading({ icon: Icon, title, actionLabel }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="flex items-center gap-2">
        {Icon && <Icon size={16} className="text-ember-500" />}
        <h2 className="font-serif text-[1.5rem] sm:text-[1.75rem] text-forest-700 leading-tight">
          {title}
        </h2>
      </div>
      {actionLabel && (
        <a
          href="#"
          className="text-[12.5px] text-ember-500 font-medium hover:text-ember-600 transition-colors inline-flex items-center gap-1 whitespace-nowrap"
        >
          {actionLabel}
          <ChevronRight size={13} />
        </a>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* RECIPE CARD                                                        */
/* ------------------------------------------------------------------ */
/**
 * Horizontal-scrolling rail for the For-You feed.
 *
 *   - Each card is `min-w-[280px] sm:min-w-[320px]` — three-ish visible
 *     on desktop, ~1.5 on phones (the second peeks in to telegraph
 *     scrollability without us needing a chevron arrow on touch).
 *   - `scroll-snap-x` + `snap-start` so flicking lands cleanly on a
 *     card boundary instead of mid-card.
 *   - Desktop-only prev/next buttons appear when the user is partway
 *     into the rail — they scroll by ~one card width and fade out
 *     gracefully at the edges via the `canScrollLeft/Right` state.
 *   - Soft cream-100 → transparent fade masks on the left + right
 *     edges so cards "appear out of" the hero rather than getting
 *     guillotined.
 */
function ForYouRail({ loading, cards }) {
  const railRef = useRef(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(true);

  // Recompute the prev/next button visibility whenever the rail scrolls
  // or its content changes.
  useEffect(() => {
    const el = railRef.current;
    if (!el) return;
    const recompute = () => {
      setCanLeft(el.scrollLeft > 4);
      setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    };
    recompute();
    el.addEventListener("scroll", recompute, { passive: true });
    window.addEventListener("resize", recompute);
    return () => {
      el.removeEventListener("scroll", recompute);
      window.removeEventListener("resize", recompute);
    };
  }, [cards.length, loading]);

  function nudge(direction) {
    const el = railRef.current;
    if (!el) return;
    // Step by one viewport-card width (≈320px) so the rail feels
    // paginated rather than free-flowing.
    const step = Math.max(280, el.clientWidth * 0.45);
    el.scrollBy({ left: direction * step, behavior: "smooth" });
  }

  return (
    <div className="mt-5 relative">
      {/* The scrolling track itself */}
      <div
        ref={railRef}
        className="flex items-stretch gap-4 sm:gap-5 overflow-x-auto pb-3 -mx-4 sm:-mx-6 px-4 sm:px-6 snap-x snap-mandatory scrollbar-hide"
        style={{ scrollbarWidth: "none" }}
      >
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="shrink-0 snap-start w-[280px] sm:w-[320px] aspect-[5/6] rounded-[1.75rem] bg-cream-200 animate-pulse"
            />
          ))
        ) : cards.length === 0 ? (
          <div className="w-full text-center py-12 text-forest-500/65 text-[14px]">
            No recipes yet — be the first to publish one.
          </div>
        ) : (
          cards.map((r, i) => (
            <div
              key={r.id || `fy-${i}`}
              className="shrink-0 snap-start w-[280px] sm:w-[320px]"
            >
              <ForYouCard r={r} index={i} />
            </div>
          ))
        )}
      </div>

      {/* Prev / Next — same look, both always clickable. We don't
          disable when there's nothing left to scroll: the nudge()
          handler is a harmless no-op in that case, and the button
          stays at full opacity so the visual is consistent. */}
      {!loading && cards.length > 0 && (
        <>
          <button
            type="button"
            onClick={() => nudge(-1)}
            aria-label="Previous"
            className="absolute left-1 sm:-left-2 top-[42%] -translate-y-1/2 z-20 h-10 w-10 sm:h-11 sm:w-11 grid place-items-center rounded-full bg-cream-50 border border-forest-500/10 text-forest-700 shadow-soft transition-all hover:bg-forest-500 hover:text-cream-50 hover:border-forest-500"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => nudge(1)}
            aria-label="Next"
            className="absolute right-1 sm:-right-2 top-[42%] -translate-y-1/2 z-20 h-10 w-10 sm:h-11 sm:w-11 grid place-items-center rounded-full bg-cream-50 border border-forest-500/10 text-forest-700 shadow-soft transition-all hover:bg-forest-500 hover:text-cream-50 hover:border-forest-500"
          >
            <ChevronRight size={16} />
          </button>
        </>
      )}
    </div>
  );
}

/**
 * Horizontal rail for "Cook from your pantry". Same scroll/snap
 * mechanics as ForYouRail. Each card shows a coverage chip ("5/7 on
 * hand") and the missing ingredients underneath the title so the user
 * can see at a glance what a trip to the corner shop would unlock.
 */
function PantryRail({ loading, recipes }) {
  const railRef = useRef(null);

  function nudge(dir) {
    const el = railRef.current;
    if (!el) return;
    el.scrollBy({
      left: dir * Math.max(280, el.clientWidth * 0.45),
      behavior: "smooth",
    });
  }

  return (
    <div className="mt-5 relative">
      <div
        ref={railRef}
        className="flex items-stretch gap-4 sm:gap-5 overflow-x-auto pb-3 -mx-4 sm:-mx-6 px-4 sm:px-6 snap-x snap-mandatory scrollbar-hide"
        style={{ scrollbarWidth: "none" }}
      >
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="shrink-0 snap-start w-[280px] sm:w-[320px] aspect-[5/6] rounded-[1.5rem] bg-cream-200 animate-pulse"
            />
          ))
        ) : (
          recipes.map((r) => (
            <div
              key={r.id}
              className="shrink-0 snap-start w-[280px] sm:w-[320px]"
            >
              <PantryCard r={r} />
            </div>
          ))
        )}
      </div>

      {!loading && recipes.length > 0 && (
        <>
          <button
            type="button"
            onClick={() => nudge(-1)}
            aria-label="Previous"
            className="absolute left-1 sm:-left-2 top-[42%] -translate-y-1/2 z-20 h-10 w-10 sm:h-11 sm:w-11 grid place-items-center rounded-full bg-cream-50 border border-forest-500/10 text-forest-700 shadow-soft transition-all hover:bg-forest-500 hover:text-cream-50 hover:border-forest-500"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => nudge(1)}
            aria-label="Next"
            className="absolute right-1 sm:-right-2 top-[42%] -translate-y-1/2 z-20 h-10 w-10 sm:h-11 sm:w-11 grid place-items-center rounded-full bg-cream-50 border border-forest-500/10 text-forest-700 shadow-soft transition-all hover:bg-forest-500 hover:text-cream-50 hover:border-forest-500"
          >
            <ChevronRight size={16} />
          </button>
        </>
      )}
    </div>
  );
}

function PantryCard({ r }) {
  const pct = Math.round((r.pantry_coverage || 0) * 100);
  const missing = r.pantry_missing || [];
  const cover =
    (Array.isArray(r.photos) && r.photos[r.cover_index || 0]) ||
    `https://images.unsplash.com/photo-1547308283-b941a015cd5e?auto=format&fit=crop&w=600&q=80`;
  // Normalize id once so the link works whether the backend handed us
  // `id`, `_id`, or a raw aggregation cursor's `{ _id: { $oid: ... } }`.
  const recipeId = extractRecipeId(r);
  const navigate = useNavigate();
  const target = recipeId ? `/recipes/${recipeId}` : "/recipes";
  const handleClick = (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.button !== 0) return;
    e.preventDefault();
    navigate(target);
  };
  return (
    <Link
      to={target}
      onClick={handleClick}
      aria-label={`Open ${r.title || "recipe"}`}
      className="block h-full no-underline text-inherit"
    >
    <motion.article
      whileHover={{ y: -5 }}
      className="rounded-[1.5rem] overflow-hidden bg-cream-50 border border-forest-500/8 shadow-soft hover:shadow-card transition-shadow flex flex-col h-full cursor-pointer"
    >
      <div className="relative aspect-[5/4] overflow-hidden bg-cream-200">
        <RecipePhotoSlider
          photos={r.photos}
          fallback={cover}
          alt={r.title}
          autoplayOnHover
          intervalMs={2200}
          className="absolute inset-0"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/0 to-black/30 pointer-events-none" />
        <span
          className={`absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-semibold shadow-soft z-10 ${
            pct >= 80
              ? "bg-sage-300 text-forest-700"
              : pct >= 60
              ? "bg-butter-300 text-forest-700"
              : "bg-cream-50/95 text-forest-700"
          }`}
        >
          <Sparkles size={10} className="text-ember-500" />
          {r.pantry_matched}/{r.pantry_total} on hand
        </span>
      </div>
      <div className="px-4 pt-3.5 pb-4 flex-1 flex flex-col">
        <h4 className="font-serif text-[1.15rem] text-forest-700 leading-tight">
          {r.title}
        </h4>
        {r.cuisine && (
          <p className="text-[11.5px] text-forest-500/65 mt-0.5">
            {r.cuisine}
            {r.cook_time && ` · ${r.cook_time}`}
          </p>
        )}
        {missing.length > 0 && (
          <p className="mt-2 text-[11.5px] text-forest-500/60 leading-snug">
            <span className="text-ember-500 font-medium">Missing: </span>
            {missing.slice(0, 3).join(", ")}
            {missing.length > 3 && ` +${missing.length - 3} more`}
          </p>
        )}
        <div className="mt-auto pt-3 flex items-center gap-3 text-[11.5px] text-forest-500/70">
          <span className="inline-flex items-center gap-1">
            <Heart size={11} className="text-ember-500" fill="currentColor" />
            <span className="text-forest-700 font-medium">
              {r.likes_count || 0}
            </span>
          </span>
        </div>
      </div>
    </motion.article>
    </Link>
  );
}

/**
 * Card variant for the "For You" feed — same warm visual as RecipeCard
 * but with two extra elements:
 *
 *   1. A small `reason` chip in the top-right of the cover, like
 *      "Because you love paneer" or "From @ravi…", so the user can
 *      see why this recipe is being suggested.
 *
 *   2. An exploration badge for the 15% of cards that are intentionally
 *      OUTSIDE the user's preferred tags — so they feel surprised by
 *      something new instead of getting fed the same cuisine forever.
 */
function ForYouCard({ r, index }) {
  const BadgeIcon = r.badgeIcon;
  const navigate = useNavigate();
  // Belt-and-braces: support both click-on-article (via onClick+navigate)
  // AND right-click "Open in new tab" by also wrapping in a Link.
  const target = r.id ? `/recipes/${r.id}` : "/recipes";
  // Diagnostic: warn if a card slipped through without an id. If you ever
  // see this in the browser console, hard-refresh (Ctrl+Shift+R) — almost
  // every "click goes to /recipes instead of the recipe" report is a
  // stale Vite cache, not a real data problem.
  if (typeof window !== "undefined" && !r.id) {
    // eslint-disable-next-line no-console
    console.warn("[ForYouCard] missing id — falling back to /recipes:", r);
  }
  const handleClick = (e) => {
    // Don't double-fire on middle-click / cmd-click — let the Link handle
    // those for "open in new tab" semantics. Plain left-click goes through
    // navigate() so React Router runs without a full page reload.
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.button !== 0) return;
    e.preventDefault();
    navigate(target);
  };

  return (
    <Link
      to={target}
      onClick={handleClick}
      aria-label={`Open ${(r.title || "recipe").replace(/\n/g, " ")}`}
      className="block h-full no-underline text-inherit"
    >
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ delay: (index % 8) * 0.05, duration: 0.5 }}
      whileHover={{ y: -6 }}
      className={`${r.bg} ${r.text} rounded-[1.75rem] overflow-hidden shadow-soft hover:shadow-card transition-shadow flex flex-col h-full cursor-pointer`}
    >
      <div className="relative aspect-[5/4] overflow-hidden">
        <RecipePhotoSlider
          photos={r.photos}
          fallback={r.fallbackImage || r.image}
          alt={r.title.replace(/\n/g, " ")}
          autoplayOnHover
          intervalMs={2200}
          className="absolute inset-0"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/15 via-black/0 to-black/30 pointer-events-none" />

        {/* Original badge in the top-left (e.g. Trending / Featured) */}
        <span
          className={`absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-medium bg-cream-50/90 backdrop-blur-sm shadow-sm text-forest-700 z-10`}
        >
          <BadgeIcon size={11} className="text-ember-500" />
          {r.badge}
        </span>

        {/* Exploration badge — surprises sit on the right */}
        {r.exploration && (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-medium bg-butter-300/95 text-forest-700 shadow-sm z-10 uppercase tracking-wider">
            ✨ try this
          </span>
        )}
      </div>

      <div className="px-5 pt-4 pb-5 flex flex-col flex-1">
        {/* Recommendation reason — the single "why this card is here"
            line. Italic to feel hand-written, ember to feel warm. */}
        {r.reason && (
          <p className="text-[10.5px] font-medium text-ember-500 italic mb-1.5 truncate">
            ~ {r.reason}
          </p>
        )}
        <h3 className="font-serif text-[1.4rem] leading-[1.1] whitespace-pre-line">
          {r.title}
        </h3>
        <p className="mt-2 text-[11.5px] opacity-75 inline-flex items-center gap-1">
          <Clock size={11} />
          {r.meta}
        </p>

        <div className="mt-auto pt-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {r.authorAvatarUrl ? (
              <img
                src={r.authorAvatarUrl}
                alt={r.author}
                draggable={false}
                loading="lazy"
                className="h-7 w-7 rounded-full object-cover border-2 border-cream-50/80 pointer-events-none"
              />
            ) : (
              <span className="h-7 w-7 rounded-full bg-cream-50 text-forest-700 grid place-items-center text-[11px] font-medium border-2 border-cream-50/80">
                {r.authorInitial}
              </span>
            )}
            <span className="text-[11.5px] opacity-80 truncate max-w-[100px]">
              {r.author}
            </span>
          </div>
          <div className="flex items-center gap-3 text-[11.5px] opacity-80">
            <span className="inline-flex items-center gap-1">
              <Heart size={11} fill="currentColor" />
              {r.likesCount}
            </span>
            {r.ratingsCount > 0 && (
              <span className="inline-flex items-center gap-1">
                <Sparkles size={11} />
                {Number(r.averageRating).toFixed(1)}
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.article>
    </Link>
  );
}

function RecipeCard({ r, index, onClick }) {
  const [saved, setSaved] = useState(false);
  const BadgeIcon = r.badgeIcon;
  const recipeForMenu = {
    id: r.id,
    title: r.title?.replace(/\n/g, " "),
    author_username: r.author,
    author: r.author,
    photos: r.photos,
    cuisine: r.cuisine,
    image: r.image,
  };
  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ delay: index * 0.06, duration: 0.55 }}
      whileHover={{ y: -7 }}
      onClick={onClick}
      className={`${r.bg} ${r.text} rounded-[1.75rem] overflow-hidden shadow-soft hover:shadow-card transition-shadow cursor-pointer flex flex-col`}
    >
      <div className="relative aspect-[5/4] overflow-hidden">
        <RecipePhotoSlider
          photos={r.photos}
          fallback={r.fallbackImage || r.image}
          alt={r.title.replace(/\n/g, " ")}
          autoplayOnHover
          intervalMs={2200}
          className="absolute inset-0"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/15 via-black/0 to-black/25 pointer-events-none" />
        <span
          className={`absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-medium bg-cream-50/90 backdrop-blur-sm shadow-sm z-10 ${
            r.text === "text-cream-50" ? "text-forest-700" : "text-forest-700"
          }`}
        >
          <BadgeIcon size={11} className="text-ember-500" />
          {r.badge}
        </span>
        {r.id && (
          <div className="absolute top-3 right-3 z-20">
            <RecipeActionsMenu
              recipe={recipeForMenu}
              className="[&_button]:bg-cream-50/90 [&_button]:backdrop-blur-sm [&_button]:shadow-sm"
            />
          </div>
        )}
      </div>

      <div className="px-5 pt-4 pb-5 flex flex-col flex-1">
        <h3 className="font-serif text-[1.4rem] leading-[1.1] whitespace-pre-line">
          {r.title}
        </h3>
        <p className="mt-2 text-[11.5px] opacity-75 inline-flex items-center gap-1">
          <Clock size={11} />
          {r.meta}
        </p>

        <div className="mt-auto pt-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {r.authorAvatarUrl ? (
              <img
                src={r.authorAvatarUrl}
                alt={r.author}
                draggable={false}
                loading="lazy"
                className="h-7 w-7 rounded-full object-cover border-2 border-cream-50/80 pointer-events-none"
              />
            ) : (
              <span
                className={`h-7 w-7 rounded-full grid place-items-center text-[11px] font-semibold border-2 ${
                  r.text === "text-cream-50"
                    ? "bg-cream-50/20 border-cream-50/30 text-cream-50"
                    : "bg-forest-500 border-cream-50/80 text-cream-50"
                }`}
              >
                {r.authorInitial}
              </span>
            )}
            <span className="text-[12px] opacity-85">{r.author}</span>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setSaved((s) => !s);
            }}
            aria-label="Save"
            className={`h-7 w-7 grid place-items-center rounded-full transition-colors ${
              r.text === "text-cream-50"
                ? "hover:bg-cream-50/15"
                : "hover:bg-forest-500/10"
            }`}
          >
            <Bookmark size={13} fill={saved ? "currentColor" : "none"} />
          </button>
        </div>
      </div>
    </motion.article>
  );
}

/* ------------------------------------------------------------------ */
/* KITCHEN SHELF — saved recipes + quick actions                        */
/* ------------------------------------------------------------------ */
function recipeMetaLine(recipe) {
  return [recipe.cook_time, recipe.difficulty, recipe.cuisine]
    .filter(Boolean)
    .join(" · ");
}

function KitchenShelf({
  savedRecipes,
  loading,
  onOpenSearch,
  onViewAllSaved,
  onNavigate,
}) {
  const hasSaved = savedRecipes.length > 0;

  const quickActions = [
    {
      key: "search",
      label: "Find a recipe",
      sub: "Search by ingredient or cuisine",
      icon: Search,
      onClick: () => onOpenSearch(""),
    },
    {
      key: "community",
      label: "Visit community",
      sub: "See what cooks are sharing",
      icon: Users,
      onClick: () => onNavigate("/community"),
    },
    {
      key: "publish",
      label: "Publish a recipe",
      sub: "Share your own dish",
      icon: Plus,
      onClick: () => onNavigate("/recipes/new"),
    },
  ];

  return (
    <div className="lg:col-span-3 bg-cream-50 rounded-[1.5rem] p-5 border border-forest-500/8">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-serif text-[1.15rem] text-forest-700">
          {hasSaved ? "Saved for later" : "Your kitchen"}
        </h3>
        {hasSaved && (
          <button
            type="button"
            onClick={onViewAllSaved}
            className="text-[12px] text-ember-500 font-medium hover:text-ember-600 inline-flex items-center gap-1"
          >
            See all
            <ChevronRight size={12} />
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-8 grid place-items-center">
          <LoadingPizza size={40} />
        </div>
      ) : hasSaved ? (
        <ul className="space-y-3">
          {savedRecipes.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => onNavigate(`/recipes/${r.id}`)}
                className="w-full flex items-center gap-3 group text-left"
              >
                <div className="h-14 w-14 rounded-xl overflow-hidden bg-cream-200 shrink-0">
                  <img
                    src={pickRecipeCover(r, COVER_FOR_CUISINE, FALLBACK_COVER)}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-serif text-[14px] text-forest-700 leading-tight line-clamp-2">
                    {r.title}
                  </div>
                  <div className="text-[11px] text-forest-500/65 mt-0.5 truncate">
                    {recipeMetaLine(r) || "Saved recipe"}
                  </div>
                </div>
                <span className="h-8 w-8 rounded-full border border-forest-500/15 grid place-items-center text-forest-700 group-hover:bg-ember-500 group-hover:text-cream-50 group-hover:border-ember-500 transition-colors shrink-0">
                  <Bookmark size={12} fill="currentColor" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="space-y-2.5">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <li key={action.key}>
                <button
                  type="button"
                  onClick={action.onClick}
                  className="w-full flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-cream-100 transition-colors text-left group"
                >
                  <span className="h-10 w-10 rounded-full bg-forest-500/8 grid place-items-center text-forest-600 shrink-0 group-hover:bg-forest-500 group-hover:text-cream-50 transition-colors">
                    <Icon size={16} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-medium text-forest-700">
                      {action.label}
                    </div>
                    <div className="text-[11px] text-forest-500/65 mt-0.5">
                      {action.sub}
                    </div>
                  </div>
                  <ChevronRight
                    size={14}
                    className="text-forest-500/45 group-hover:text-ember-500 shrink-0"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* FOLLOW POST                                                        */
/* ------------------------------------------------------------------ */
function FollowPost({ p }) {
  const navigate = useNavigate();
  const [liked, setLiked] = useState(false);
  const profileTo = p.author
    ? `/users/${encodeURIComponent(p.author)}`
    : null;
  return (
    <div
      role={p.link ? "button" : undefined}
      tabIndex={p.link ? 0 : undefined}
      onClick={() => p.link && navigate(p.link)}
      className="rounded-2xl border border-forest-500/8 bg-cream-50 overflow-hidden hover:shadow-soft transition-shadow cursor-pointer"
    >
      <div className="px-3 pt-3 pb-2 flex items-center gap-2.5">
        {profileTo ? (
          <Link
            to={profileTo}
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-2.5 flex-1 min-w-0 hover:opacity-90 transition-opacity"
          >
            <UserAvatar
              src={p.avatar}
              name={p.author}
              username={p.author}
              size="h-8 w-8"
              textSize="text-[12px]"
            />
            <div className="flex-1 min-w-0">
              <div className="text-[12.5px] font-medium text-forest-700">
                {p.author}
              </div>
              <div className="text-[10.5px] text-forest-500/60">{p.time}</div>
            </div>
          </Link>
        ) : (
          <>
            <UserAvatar
              src={p.avatar}
              name={p.author}
              username={p.author}
              size="h-8 w-8"
              textSize="text-[12px]"
            />
            <div className="flex-1 min-w-0">
              <div className="text-[12.5px] font-medium text-forest-700">
                {p.author}
              </div>
              <div className="text-[10.5px] text-forest-500/60">{p.time}</div>
            </div>
          </>
        )}
      </div>
      <p className="px-3 pb-3 text-[12.5px] text-forest-700 leading-snug">
        {p.text}
      </p>
      <div className="aspect-[4/3] bg-cream-200">
        <img
          src={p.image}
          alt=""
          loading="lazy"
          className="w-full h-full object-cover"
        />
      </div>
      <div className="flex items-center gap-3 px-3 py-2.5 text-[11.5px] text-forest-500/70">
        <button
          onClick={(e) => {
            e.stopPropagation();
            setLiked((l) => !l);
          }}
          className={`inline-flex items-center gap-1 transition-colors ${
            liked ? "text-ember-500" : "hover:text-ember-500"
          }`}
        >
          <Heart size={12} fill={liked ? "currentColor" : "none"} />
          {p.likes}
        </button>
        <button className="inline-flex items-center gap-1 hover:text-forest-700 transition-colors">
          <MessageCircle size={12} />
          {p.comments}
        </button>
        <button className="ml-auto inline-flex items-center hover:text-forest-700 transition-colors">
          <Bookmark size={12} />
        </button>
      </div>
    </div>
  );
}

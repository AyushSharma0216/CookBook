import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  Plus,
  X,
  Sparkles,
  Refrigerator,
  ChefHat,
  Soup,
  Clock,
  Heart,
} from "lucide-react";
import Logo from "../components/Logo";
import ProfileMenu from "../components/ProfileMenu";
import Footer from "../components/Footer";
import LoadingPizza from "../components/LoadingPizza";
import SearchButton from "../components/SearchButton";
import ThemeToggle from "../components/ThemeToggle";
import FabSpeedDial from "../components/FabSpeedDial";
import RecipePhotoSlider from "../components/RecipePhotoSlider";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { pickRecipeCover } from "../lib/recipeCover";

/* Cuisine fallback map — same one every other page uses. */
const COVER_FOR_CUISINE = {
  Indian:        "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=600&q=80",
  Italian:       "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=600&q=80",
  Mexican:       "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80",
  Chinese:       "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=600&q=80",
  Japanese:      "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=600&q=80",
  Thai:          "https://images.unsplash.com/photo-1559314809-0d155014e29e?auto=format&fit=crop&w=600&q=80",
  Mediterranean: "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80",
  American:      "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80",
  French:        "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=600&q=80",
};
const FALLBACK_COVER =
  "https://images.unsplash.com/photo-1547308283-b941a015cd5e?auto=format&fit=crop&w=600&q=80";

/* Curated suggestion groups — quick-add common staples. Grouped so the
   chip wall doesn't feel like an undifferentiated dump. */
const SUGGESTIONS = [
  {
    label: "Pantry staples",
    icon: "🌾",
    items: ["rice", "pasta", "flour", "sugar", "salt", "oil", "olive oil", "vinegar"],
  },
  {
    label: "Aromatics",
    icon: "🧄",
    items: ["onion", "garlic", "ginger", "chili", "lemon", "lime"],
  },
  {
    label: "Proteins",
    icon: "🥚",
    items: ["paneer", "chicken", "egg", "tofu", "lentils", "beans", "chickpeas"],
  },
  {
    label: "Produce",
    icon: "🍅",
    items: ["tomato", "potato", "spinach", "carrot", "cucumber", "bell pepper", "mushroom"],
  },
  {
    label: "Dairy",
    icon: "🧀",
    items: ["milk", "butter", "yogurt", "cheese", "cream"],
  },
  {
    label: "Spices",
    icon: "🌶️",
    items: ["cumin", "turmeric", "coriander", "garam masala", "paprika", "oregano", "basil"],
  },
];

export default function Pantry() {
  const navigate = useNavigate();
  const { user, signOut, loading: authLoading } = useAuth();

  const [pantry, setPantry] = useState(null); // null while loading
  const [matches, setMatches] = useState(null);
  const [matchesLoading, setMatchesLoading] = useState(false);
  const [input, setInput] = useState("");
  const [busyKey, setBusyKey] = useState(null);
  const inputRef = useRef(null);

  /* ----- initial load ---------------------------------------------- */
  useEffect(() => {
    if (!user) return;
    let alive = true;
    api
      .getPantry()
      .then((res) => alive && setPantry(res?.pantry || []))
      .catch(() => alive && setPantry([]));
    return () => {
      alive = false;
    };
  }, [user]);

  /* ----- fetch matches whenever the pantry changes ------------------ */
  useEffect(() => {
    if (!pantry || pantry.length === 0) {
      setMatches([]);
      return;
    }
    setMatchesLoading(true);
    api
      .fromPantryRecipes()
      .then((res) => setMatches(res?.recipes || []))
      .catch(() => setMatches([]))
      .finally(() => setMatchesLoading(false));
  }, [pantry]);

  /* ----- mutations ------------------------------------------------- */
  async function add(rawList) {
    const list = (Array.isArray(rawList) ? rawList : [rawList])
      .map((s) => (s || "").trim())
      .filter(Boolean);
    if (list.length === 0) return;
    const before = pantry;
    // Optimistic union with what's already in the pantry, normalized.
    const merged = Array.from(
      new Set([...(pantry || []), ...list.map((s) => s.toLowerCase())])
    );
    setPantry(merged);
    try {
      const res = await api.addToPantry(list);
      setPantry(res?.pantry || merged);
    } catch {
      setPantry(before);
    }
  }

  async function remove(name) {
    setBusyKey(name);
    const before = pantry;
    setPantry((p) => (p || []).filter((x) => x !== name));
    try {
      const res = await api.removeFromPantry(name);
      setPantry(res?.pantry || []);
    } catch {
      setPantry(before);
    } finally {
      setBusyKey(null);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!input.trim()) return;
    // Allow comma-separated bulk add: "paneer, tomato, garlic"
    const items = input.split(",").map((s) => s.trim()).filter(Boolean);
    add(items);
    setInput("");
    inputRef.current?.focus();
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-cream-100 grid place-items-center">
        <LoadingPizza size={64} />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-cream-100 grid place-items-center px-4 text-center">
        <div>
          <h1 className="font-serif text-3xl text-forest-700">Sign in to track your pantry</h1>
          <p className="mt-2 text-forest-500/65 text-[13.5px]">
            We'll suggest recipes you can make from what's already in your kitchen.
          </p>
          <Link
            to="/login"
            className="mt-5 inline-flex items-center gap-2 bg-ember-500 hover:bg-ember-600 text-white px-6 py-2.5 rounded-full text-[13px] font-medium transition-all shadow-soft hover:-translate-y-0.5"
          >
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  const inPantry = (name) =>
    Array.isArray(pantry) &&
    pantry.includes(name.toLowerCase().trim());

  return (
    <div className="min-h-screen bg-cream-100 text-forest-700">
      <PantryNavbar user={user} signOut={signOut} />

      {/* HERO BAND */}
      <section className="px-4 sm:px-6 pt-6">
        <div className="mx-auto max-w-7xl">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1 text-[13px] text-forest-500/70 hover:text-forest-700 mb-4 transition-colors"
          >
            <ChevronLeft size={15} /> Back
          </button>
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-forest-700 to-forest-500 px-6 sm:px-10 py-10 text-cream-50">
            <div className="absolute -top-10 -right-10 w-44 h-44 rounded-full border-4 border-cream-50/8" />
            <div className="absolute -bottom-12 -left-12 w-56 h-56 rounded-full border-2 border-cream-50/10" />
            <Sparkles size={18} className="absolute top-6 right-6 text-butter-300 opacity-70" />

            <p className="font-hand text-butter-300 text-xl leading-tight">
              ~ what's in your kitchen ~
            </p>
            <h1 className="font-serif text-[2.3rem] sm:text-[3rem] leading-[1.05] tracking-tight mt-1">
              Your pantry
            </h1>
            <p className="mt-2 text-cream-50/75 text-[14.5px] max-w-md">
              Tell us what you've got. We'll find recipes you can cook tonight
              without another grocery run.
            </p>
            <p className="mt-3 text-cream-50/55 text-[12px]">
              {Array.isArray(pantry) && pantry.length > 0
                ? `You have ${pantry.length} ingredient${pantry.length === 1 ? "" : "s"} stocked.`
                : "Add a few staples below to get started."}
            </p>
          </div>
        </div>
      </section>

      {/* MANAGE PANTRY */}
      <section className="px-4 sm:px-6 pt-6">
        <div className="mx-auto max-w-7xl space-y-6">
          {/* Add input */}
          <div className="bg-cream-50 rounded-[1.5rem] border border-forest-500/8 shadow-soft p-5">
            <h2 className="font-serif text-[1.2rem] text-forest-700 leading-tight mb-2">
              Add ingredients
            </h2>
            <p className="text-[12.5px] text-forest-500/65 mb-3">
              Type one or several (comma-separated). Hit enter to add.
            </p>
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <Refrigerator size={16} className="text-forest-500/55 ml-1" />
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="e.g. paneer, tomato, garlic"
                className="flex-1 bg-transparent outline-none text-[14px] text-forest-700 placeholder:text-forest-500/45 py-2"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className={`px-4 h-10 rounded-full text-[13px] font-medium transition-all inline-flex items-center gap-1.5 ${
                  input.trim()
                    ? "bg-ember-500 hover:bg-ember-600 text-white shadow-soft hover:-translate-y-0.5"
                    : "bg-cream-200 text-forest-500/40 cursor-not-allowed"
                }`}
              >
                <Plus size={13} />
                Add
              </button>
            </form>

            {/* Current pantry chips */}
            {pantry === null && (
              <div className="mt-5 flex flex-wrap gap-2">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-8 w-20 rounded-full bg-cream-200 shimmer"
                  />
                ))}
              </div>
            )}
            {pantry && pantry.length === 0 && (
              <p className="mt-5 text-[12.5px] text-forest-500/55 italic">
                Your pantry is empty — add a few items above or tap a suggestion below.
              </p>
            )}
            {pantry && pantry.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                <AnimatePresence initial={false}>
                  {pantry.map((name) => (
                    <motion.span
                      key={name}
                      layout
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={{ duration: 0.18 }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sage-300/35 border border-sage-300/55 text-forest-700 text-[12.5px] font-medium ${
                        busyKey === name ? "opacity-50" : ""
                      }`}
                    >
                      {name}
                      <button
                        type="button"
                        onClick={() => remove(name)}
                        aria-label={`Remove ${name}`}
                        className="h-4 w-4 grid place-items-center rounded-full text-forest-500/60 hover:text-ember-500 transition-colors"
                      >
                        <X size={11} />
                      </button>
                    </motion.span>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* Suggestion groups */}
          <div className="bg-cream-50 rounded-[1.5rem] border border-forest-500/8 shadow-soft p-5">
            <h2 className="font-serif text-[1.2rem] text-forest-700 leading-tight">
              Quick add
            </h2>
            <p className="text-[12.5px] text-forest-500/65 mt-1 mb-4">
              Tap to add — the most common ingredients home cooks reach for.
            </p>
            <div className="space-y-4">
              {SUGGESTIONS.map((group) => (
                <div key={group.label}>
                  <p className="text-[10.5px] uppercase tracking-[0.14em] text-forest-500/65 mb-2">
                    <span className="mr-1">{group.icon}</span>
                    {group.label}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {group.items.map((item) => {
                      const has = inPantry(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => (has ? remove(item) : add(item))}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[12px] transition-all ${
                            has
                              ? "bg-forest-700 text-cream-50 border border-forest-700"
                              : "bg-cream-50 hover:bg-cream-100 text-forest-700 border border-forest-500/15 hover:border-forest-500/35"
                          }`}
                        >
                          {has && <Sparkles size={10} className="text-butter-300" />}
                          {!has && <Plus size={10} className="text-ember-500" />}
                          {item}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* MATCHED RECIPES */}
      <section className="px-4 sm:px-6 pt-8 pb-16">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-end justify-between gap-3 mb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 mb-1">
                <ChefHat size={13} className="text-ember-500" />
                <span className="text-[10.5px] uppercase tracking-[0.14em] text-forest-500/65">
                  Make tonight
                </span>
              </div>
              <h2 className="font-serif text-[1.7rem] text-forest-700 leading-tight">
                {Array.isArray(matches) && matches.length > 0
                  ? `${matches.length} recipe${matches.length === 1 ? "" : "s"} from your pantry`
                  : "Recipes you can make right now"}
              </h2>
            </div>
          </div>

          {(!pantry || pantry.length === 0) && (
            <div className="bg-cream-50 rounded-[1.75rem] border border-forest-500/8 p-12 text-center">
              <p className="font-hand text-ember-500 text-2xl mb-2">
                ~ empty fridge ~
              </p>
              <h3 className="font-serif text-2xl text-forest-700">
                Stock your pantry first
              </h3>
              <p className="text-forest-500/65 text-[13px] mt-2 max-w-md mx-auto">
                The more ingredients you mark as on-hand, the better we can
                match recipes to what you've already got.
              </p>
            </div>
          )}

          {pantry && pantry.length > 0 && matchesLoading && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="aspect-[5/6] rounded-[1.5rem] bg-cream-200 animate-pulse"
                />
              ))}
            </div>
          )}

          {pantry && pantry.length > 0 && !matchesLoading && matches?.length === 0 && (
            <div className="bg-cream-50 rounded-[1.75rem] border border-forest-500/8 p-12 text-center">
              <p className="font-hand text-ember-500 text-2xl mb-2">
                ~ a few more ingredients ~
              </p>
              <h3 className="font-serif text-2xl text-forest-700">
                Nothing quite matches yet
              </h3>
              <p className="text-forest-500/65 text-[13px] mt-2 max-w-md mx-auto">
                We need at least half a recipe's ingredients on hand. Add a few
                more staples and we'll start finding matches.
              </p>
            </div>
          )}

          {pantry && pantry.length > 0 && !matchesLoading && matches && matches.length > 0 && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {matches.map((r) => (
                <PantryRecipeCard
                  key={r.id}
                  recipe={r}
                  onClick={() => navigate(`/recipes/${r.id}`)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <Footer />
      <FabSpeedDial />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Navbar                                                              */
/* ------------------------------------------------------------------ */
function PantryNavbar({ user, signOut }) {
  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="sticky top-4 z-40 px-4 sm:px-6"
    >
      <nav className="mx-auto max-w-7xl rounded-full bg-cream-50/90 backdrop-blur-md border border-forest-500/10 shadow-soft px-4 sm:px-6 py-3 flex items-center justify-between">
        <Link to="/home" className="shrink-0">
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          <SearchButton className="hidden sm:flex h-10 w-10 items-center justify-center rounded-full border border-forest-500/15 text-forest-700 hover:bg-forest-500/5 transition-all" />
          <ThemeToggle className="hidden sm:grid" />
          {user && <ProfileMenu user={user} onSignOut={signOut} />}
        </div>
      </nav>
    </motion.header>
  );
}

/* ------------------------------------------------------------------ */
/* Recipe card with pantry-coverage badge                              */
/* ------------------------------------------------------------------ */
function PantryRecipeCard({ recipe, onClick }) {
  const pct = Math.round((recipe.pantry_coverage || 0) * 100);
  const missing = recipe.pantry_missing || [];
  return (
    <motion.article
      whileHover={{ y: -4 }}
      onClick={onClick}
      className="rounded-[1.5rem] overflow-hidden cursor-pointer bg-cream-50 border border-forest-500/8 shadow-soft hover:shadow-card transition-shadow flex flex-col"
    >
      <div className="relative aspect-[5/4] overflow-hidden bg-cream-200">
        <RecipePhotoSlider
          photos={recipe.photos}
          fallback={pickRecipeCover(recipe, COVER_FOR_CUISINE, FALLBACK_COVER)}
          alt={recipe.title}
          autoplayOnHover
          intervalMs={2200}
          className="absolute inset-0"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/0 to-black/30 pointer-events-none" />

        {/* Coverage badge — biggest signal on the card. */}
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
          {recipe.pantry_matched}/{recipe.pantry_total} on hand
        </span>
      </div>

      <div className="px-4 pt-3.5 pb-4 flex-1 flex flex-col">
        <h4 className="font-serif text-[1.15rem] text-forest-700 leading-tight">
          {recipe.title}
        </h4>
        {recipe.author_username && (
          <p className="text-[11.5px] text-forest-500/65 mt-0.5">
            by <span className="text-forest-500/85">@{recipe.author_username}</span>
          </p>
        )}
        <div className="mt-1.5 text-[11.5px] text-forest-500/65 inline-flex items-center gap-2">
          {recipe.cuisine && (
            <span className="inline-flex items-center gap-1">
              <Soup size={10} />
              {recipe.cuisine}
            </span>
          )}
          {recipe.cook_time && (
            <>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Clock size={10} />
                {recipe.cook_time}
              </span>
            </>
          )}
        </div>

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
              {recipe.likes_count || 0}
            </span>
          </span>
        </div>
      </div>
    </motion.article>
  );
}

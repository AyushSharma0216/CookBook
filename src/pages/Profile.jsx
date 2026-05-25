import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Search,
  Bell,
  Edit3,
  Plus,
  ChefHat,
  Bookmark,
  Heart,
  User as UserIcon,
  UserPlus,
  FolderOpen,
  Calendar,
  MapPin,
  Clock,
  ArrowRight,
  Sparkles,
  Star,
} from "lucide-react";
import Logo from "../components/Logo";
import ProfileMenu from "../components/ProfileMenu";
import Footer from "../components/Footer";
import LoadingPizza from "../components/LoadingPizza";
import EditProfileModal from "../components/EditProfileModal";
import SearchButton from "../components/SearchButton";
import ThemeToggle from "../components/ThemeToggle";
import FabSpeedDial from "../components/FabSpeedDial";
import { BasilLeaf } from "../components/FoodIllustrations";
import PlayfulFoodScene from "../components/PlayfulFoodScene";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { pickRecipeCover } from "../lib/recipeCover";

/* ------------------------------------------------------------------ */
/* Cuisine → demo image fallback                                      */
/* ------------------------------------------------------------------ */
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

const KITCHEN_TOOLS = [
  { name: "Chef Knife", icon: "🔪" },
  { name: "Cast Iron Pan", icon: "🍳" },
  { name: "Espresso Maker", icon: "☕" },
];

/* ------------------------------------------------------------------ */
/* Painted dark green banner — wavy top + bottom                      */
/* ------------------------------------------------------------------ */
function PaintedBanner() {
  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
      viewBox="0 0 1500 420"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="pf-green" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%"   style={{ stopColor: "var(--hero-grad-from)" }} />
          <stop offset="100%" style={{ stopColor: "var(--hero-grad-to)" }} />
        </linearGradient>
        <filter id="pf-grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.9"
            numOctaves="2"
            seed="11"
          />
          <feColorMatrix
            values="0 0 0 0 0.06
                    0 0 0 0 0.14
                    0 0 0 0 0.11
                    0 0 0 0.55 0"
          />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <radialGradient id="pf-vignette" cx="50%" cy="50%" r="70%">
          <stop offset="0%"   style={{ stopColor: "var(--hero-grad-to)" }} stopOpacity="0" />
          <stop offset="75%"  style={{ stopColor: "var(--hero-vignette-mid)" }} stopOpacity="0.18" />
          <stop offset="100%" style={{ stopColor: "var(--hero-vignette-edge)" }} stopOpacity="0.5" />
        </radialGradient>
        <clipPath id="pf-clip" clipPathUnits="userSpaceOnUse">
          <path
            d="
              M 0,30
              C 140,8 290,68 430,30
              C 580,4 730,70 880,28
              C 1030,4 1180,60 1320,22
              C 1400,4 1450,30 1500,18
              L 1500,370
              C 1380,398 1240,348 1080,378
              C 940,398 800,348 640,388
              C 500,408 360,348 220,388
              C 110,402 50,372 0,398
              Z
            "
          />
        </clipPath>
      </defs>

      <g clipPath="url(#pf-clip)">
        <rect width="1500" height="420" fill="url(#pf-green)" />
        <ellipse cx="220" cy="160" rx="280" ry="130" style={{ fill: "var(--hero-blob-1)" }} opacity="0.4" />
        <ellipse cx="1280" cy="300" rx="320" ry="140" style={{ fill: "var(--hero-blob-2)" }} opacity="0.5" />
        <rect width="1500" height="420" fill="url(#pf-vignette)" />
        <rect
          width="1500"
          height="420"
          fill="#2A4439"
          filter="url(#pf-grain)"
          opacity="0.7"
        />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* PAGE                                                                */
/* ------------------------------------------------------------------ */
export default function Profile() {
  const navigate = useNavigate();
  const { user, signOut, refresh } = useAuth();
  const [profile, setProfile] = useState(user);
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  const [tab, setTab] = useState(
    () => location.state?.tab || "recipes"
  );

  useEffect(() => {
    if (location.state?.tab) {
      setTab(location.state.tab);
      window.history.replaceState({}, "");
    }
  }, [location.state?.tab]);
  const [savedRecipes, setSavedRecipes] = useState([]);
  const [savedLoading, setSavedLoading] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [myCollections, setMyCollections] = useState(null);  // null = loading

  // Pull this user's real collections on mount.
  useEffect(() => {
    let alive = true;
    api
      .myCollections()
      .then((res) => alive && setMyCollections(res?.collections || []))
      .catch(() => alive && setMyCollections([]));
    return () => {
      alive = false;
    };
  }, []);

  /**
   * Transform an API collection ({ id, title, recipes_count, cover_image,
   * recipe_ids, visibility }) into the shape the local CollectionCard
   * expects ({ id, title, count, thumbs, cover_image, visibility }).
   * Thumbnails are inferred from a deterministic slice of the cuisine
   * cover map when the collection has no custom cover, so empty cards
   * still look painted instead of grey.
   */
  function collectionsToCards(list) {
    const palette = Object.values(COVER_FOR_CUISINE);
    return (list || []).map((c) => {
      const seed = (c.id || c.title || "").split("").reduce(
        (s, ch) => (s * 31 + ch.charCodeAt(0)) | 0,
        0
      );
      const start = Math.abs(seed) % palette.length;
      const thumbs = [0, 1, 2, 3].map(
        (i) => palette[(start + i) % palette.length]
      );
      return {
        id: c.id,
        title: c.title,
        count: c.recipes_count || 0,
        thumbs,
        cover_image: c.cover_image,
        visibility: c.visibility,
      };
    });
  }

  const collectionCards = collectionsToCards(myCollections || []);

  // Keep local profile in sync when the auth hook refreshes
  useEffect(() => {
    if (user) setProfile(user);
  }, [user]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    api
      .myRecipes()
      .then((data) => alive && setRecipes(data.recipes || []))
      .catch(() => alive && setRecipes([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  // Lazy-load saved recipes when the user opens the Saved tab
  useEffect(() => {
    if (tab !== "saved") return;
    let alive = true;
    setSavedLoading(true);
    api
      .savedRecipes()
      .then((data) => alive && setSavedRecipes(data.recipes || []))
      .catch(() => alive && setSavedRecipes([]))
      .finally(() => alive && setSavedLoading(false));
    return () => {
      alive = false;
    };
  }, [tab]);

  const initial = (profile?.username?.[0] || "?").toUpperCase();
  const featuredRecipe = recipes[0];
  const otherRecipes = recipes.slice(1, 5);

  const userTools =
    Array.isArray(profile?.favorite_tools) && profile.favorite_tools.length > 0
      ? profile.favorite_tools
      : null;
  const userQuote = profile?.quote || "Food should feel like home.";
  const userBio =
    profile?.bio || "Comfort food enthusiast & midnight pasta specialist.";
  const userLocation = profile?.location || "Delhi, India";
  const userAbout =
    profile?.about ||
    "Engineer by degree, cook by choice. I believe great food doesn't have to be complicated. I love turning everyday ingredients into comforting meals that bring people together.";
  const userObsessed =
    profile?.obsessed_with || "Mushroom ramen & garlic butter everything";

  return (
    <div className="min-h-screen bg-cream-100 text-forest-700">
      {/* ============ NAVBAR ============ */}
      <header className="relative z-30 px-4 sm:px-6 pt-4">
        <nav className="mx-auto max-w-7xl rounded-full bg-cream-50/90 backdrop-blur-md border border-forest-500/10 shadow-soft px-4 sm:px-6 py-3 flex items-center justify-between">
          <Link to="/home">
            <Logo />
          </Link>
          <ul className="hidden lg:flex items-center gap-7 text-[15px]">
            {["Recipes", "Community", "About", "Contact us"].map(
              (l) => (
                <li key={l}>
                  <a
                    href="#"
                    className="text-forest-700 hover:text-ember-500 transition-colors"
                  >
                    {l}
                  </a>
                </li>
              )
            )}
          </ul>
          <div className="flex items-center gap-2">
            <SearchButton className="h-10 w-10 grid place-items-center rounded-full border border-forest-500/15 text-forest-700 hover:bg-forest-500/5 transition-all" />
            <ThemeToggle />
            <button
              aria-label="Notifications"
              className="relative h-10 w-10 grid place-items-center rounded-full border border-forest-500/15 text-forest-700 hover:bg-forest-500/5 transition-all"
            >
              <Bell size={16} />
              <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-ember-500 ring-2 ring-cream-50" />
            </button>
            {user && <ProfileMenu user={user} onSignOut={signOut} />}
          </div>
        </nav>
      </header>

      {/* ============ HERO BANNER ============ */}
      <section className="painted-hero relative px-0 sm:px-0 pt-6">
        <div className="relative min-h-[420px] overflow-hidden">
          <PaintedBanner />

          {/* Playful floating SVG food — same scene used in the home hero,
              spread across the whole banner as a backdrop behind the content. */}
          <div className="absolute inset-0 z-10 pointer-events-none">
            <PlayfulFoodScene />
          </div>

          <div className="relative z-20 mx-auto max-w-7xl px-6 sm:px-10 pt-12 pb-16">
            <div className="grid lg:grid-cols-[200px_1fr] gap-8 items-center">
              {/* Avatar */}
              <div className="relative w-44 h-44 sm:w-48 sm:h-48 mx-auto lg:mx-0">
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile?.username || "Profile"}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover rounded-full ring-4 ring-cream-50/30 shadow-float"
                  />
                ) : (
                  <div className="absolute inset-0 rounded-full bg-gradient-to-br from-ember-400 to-forest-500 grid place-items-center text-cream-50 font-serif text-7xl ring-4 ring-cream-50/30 shadow-float">
                    {initial}
                  </div>
                )}
                {/* chef hat badge */}
                <span className="absolute -bottom-1 right-2 h-11 w-11 rounded-full bg-cream-50 grid place-items-center text-forest-700 shadow-card border-2 border-cream-100">
                  <ChefHat size={18} />
                </span>
              </div>

              {/* Identity */}
              <div className="text-cream-50 min-w-0">
                <h1 className="font-serif text-4xl sm:text-5xl leading-tight">
                  {profile?.username || "—"}
                </h1>
                <p className="mt-3 text-cream-50/80 text-[15px] leading-relaxed max-w-md">
                  {userBio}
                </p>

                <div className="mt-3 inline-flex items-center gap-1.5 text-cream-50/70 text-[13px]">
                  <MapPin size={13} />
                  {userLocation}
                </div>

                {/* Stats inline */}
                <div className="mt-5 flex flex-wrap items-center gap-x-7 gap-y-3">
                  <Stat icon={Calendar} value={recipes.length || 0} label="Recipes" />
                  <Stat
                    icon={Heart}
                    value={profile?.followers_count ?? 0}
                    label="Followers"
                  />
                  <Stat
                    icon={UserPlus}
                    value={profile?.following_count ?? 0}
                    label="Following"
                  />
                </div>

                {/* Action buttons */}
                <div className="mt-6 flex flex-wrap gap-2.5">
                  <button
                    onClick={() => setEditOpen(true)}
                    className="inline-flex items-center gap-1.5 bg-cream-50/10 hover:bg-cream-50/20 text-cream-50 border border-cream-50/20 px-5 py-2.5 rounded-full text-[13px] font-medium transition-colors"
                  >
                    <Edit3 size={13} />
                    Edit Profile
                  </button>
                  <button
                    onClick={() => navigate("/recipes/new")}
                    className="inline-flex items-center gap-1.5 bg-ember-500 hover:bg-ember-600 text-white px-5 py-2.5 rounded-full text-[13px] font-medium transition-all shadow-soft hover:-translate-y-0.5"
                  >
                    <Plus size={13} />
                    New Recipe
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ TABS ============ */}
      <section className="px-4 sm:px-6 -mt-2">
        <div className="mx-auto max-w-7xl">
          <div className="inline-flex w-full sm:w-auto items-center gap-1.5 bg-cream-50 border border-forest-500/8 rounded-full p-1.5 shadow-soft overflow-x-auto">
            <TabButton
              active={tab === "recipes"}
              onClick={() => setTab("recipes")}
              icon={Edit3}
              label="Recipes"
            />
            <TabButton
              active={tab === "collections"}
              onClick={() => setTab("collections")}
              icon={FolderOpen}
              label="Collections"
            />
            <TabButton
              active={tab === "saved"}
              onClick={() => setTab("saved")}
              icon={Bookmark}
              label="Saved"
            />
            <TabButton
              active={tab === "about"}
              onClick={() => setTab("about")}
              icon={UserIcon}
              label="About"
            />
          </div>
        </div>
      </section>

      {/* ============ TAB CONTENT ============ */}
      <section className="px-4 sm:px-6 pt-6 pb-12">
        <div className="mx-auto max-w-7xl">
          {tab === "recipes" && (
            <>
              {loading ? (
                <div className="py-24 grid place-items-center">
                  <LoadingPizza size={64} />
                  <p className="text-forest-500/65 font-hand text-lg mt-3">
                    Fetching your kitchen…
                  </p>
                </div>
              ) : recipes.length === 0 ? (
                <EmptyRecipes onAdd={() => navigate("/recipes/new")} />
              ) : (
                <>
                  {/* Clean uniform grid — every card the same visual weight,
                      so the page reads well whether the user has 1 recipe
                      or 30. A single elegant "Create" card sits at the end
                      while the user still has room to grow (< 8 recipes). */}
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                    {recipes.slice(0, 8).map((r) => (
                      <CompactRecipeCard
                        key={r.id}
                        recipe={r}
                        onClick={() => navigate(`/recipes/${r.id}`)}
                      />
                    ))}
                    {recipes.length < 8 && (
                      <CreateRecipeCard onClick={() => navigate("/recipes/new")} />
                    )}
                  </div>

                  {recipes.length > 8 && (
                    <div className="mt-6 text-center">
                      <button className="inline-flex items-center gap-1.5 text-ember-500 hover:text-ember-600 text-[13px] font-medium transition-colors">
                        View all {recipes.length} recipes <ArrowRight size={13} />
                      </button>
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {tab === "collections" && (
            <CollectionsTab
              loading={myCollections === null}
              cards={collectionCards}
              onCreateNew={() => navigate("/collections")}
            />
          )}

          {tab === "saved" && (
            <>
              {savedLoading ? (
                <div className="py-20 grid place-items-center">
                  <LoadingPizza size={56} />
                  <p className="text-forest-500/65 font-hand text-lg mt-3">
                    Finding your bookmarks…
                  </p>
                </div>
              ) : savedRecipes.length === 0 ? (
                <EmptyState
                  icon={Bookmark}
                  title="Nothing saved yet"
                  desc="Open any recipe and tap the bookmark icon — it'll show up here."
                  cta="Browse recipes"
                  onCta={() => navigate("/home")}
                />
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {savedRecipes.map((r) => (
                    <CompactRecipeCard
                      key={r.id}
                      recipe={r}
                      onClick={() => navigate(`/recipes/${r.id}`)}
                    />
                  ))}
                </div>
              )}
            </>
          )}

          {tab === "about" && (
            <AboutTab
              user={profile}
              recipes={recipes}
              about={userAbout}
              location={userLocation}
            />
          )}
        </div>
      </section>

      {/* ============ My collections (always visible below) ============ */}
      {tab === "recipes" && (
        <section className="px-4 sm:px-6 pb-10">
          <div className="mx-auto max-w-7xl">
            <div className="flex items-end justify-between mb-4">
              <h2 className="font-serif text-[1.6rem] text-forest-700">
                My collections
              </h2>
              <Link
                to="/collections"
                className="inline-flex items-center gap-1 text-[12.5px] text-ember-500 hover:text-ember-600 font-medium transition-colors"
              >
                View all <ArrowRight size={12} />
              </Link>
            </div>
            {myCollections === null ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="bg-cream-50 rounded-2xl border border-forest-500/8 overflow-hidden"
                  >
                    <div className="aspect-[16/10] bg-cream-200 shimmer" />
                    <div className="p-3 space-y-2">
                      <div className="h-3 w-2/3 rounded-full bg-cream-200 shimmer" />
                      <div className="h-2.5 w-1/3 rounded-full bg-cream-200 shimmer" />
                    </div>
                  </div>
                ))}
              </div>
            ) : collectionCards.length === 0 ? (
              <div className="bg-cream-50 rounded-[1.5rem] border border-dashed border-forest-500/15 p-7 text-center">
                <p className="font-hand text-ember-500 text-lg">
                  ~ your shelf is empty ~
                </p>
                <p className="text-[12.5px] text-forest-500/65 mt-1 mb-3">
                  Save recipes into collections to organize them.
                </p>
                <button
                  onClick={() => navigate("/home")}
                  className="inline-flex items-center gap-1.5 bg-ember-500 hover:bg-ember-600 text-white px-4 py-2 rounded-full text-[12.5px] font-medium transition-all shadow-soft hover:-translate-y-0.5"
                >
                  Browse recipes
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {collectionCards.slice(0, 5).map((c) => (
                  <CollectionCard key={c.id} c={c} />
                ))}
                {collectionCards.length < 5 && (
                  <CreateCollectionCard
                    onClick={() => navigate("/collections")}
                  />
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ============ Bottom: Kitchen shelf + About me ============ */}
      {tab === "recipes" && (
        <section className="px-4 sm:px-6 pb-16">
          <div className="mx-auto max-w-7xl grid lg:grid-cols-2 gap-5">
            <KitchenShelfCard tools={userTools} obsessed={userObsessed} />
            <AboutMeCard
              user={profile}
              about={userAbout}
              location={userLocation}
            />
          </div>
        </section>
      )}

      <Footer />

      {/* Floating "+" speed dial — Recipe / Post / Story */}
      <FabSpeedDial />

      <EditProfileModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        user={profile}
        onSaved={(fresh) => {
          setProfile(fresh);
          refresh?.();
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Reusable bits                                                       */
/* ------------------------------------------------------------------ */

function Stat({ icon: Icon, value, label }) {
  return (
    <div className="flex items-center gap-2.5 text-cream-50">
      <span className="h-9 w-9 rounded-xl bg-cream-50/10 grid place-items-center text-ember-400">
        <Icon size={14} />
      </span>
      <div className="leading-tight">
        <div className="font-serif text-[1.4rem]">{value}</div>
        <div className="text-[11.5px] text-cream-50/65 uppercase tracking-wider">
          {label}
        </div>
      </div>
    </div>
  );
}

function TabButton({ active, onClick, icon: Icon, label }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-[13px] font-medium transition-all whitespace-nowrap ${
        active
          ? "bg-forest-500 text-cream-50 shadow-soft"
          : "text-forest-500/70 hover:text-forest-700"
      }`}
    >
      <Icon size={13} />
      {label}
    </button>
  );
}

function FeaturedRecipeCard({ recipe, onClick }) {
  const cover = pickRecipeCover(recipe, COVER_FOR_CUISINE, FALLBACK_COVER);
  return (
    <motion.article
      whileHover={{ y: -4 }}
      onClick={onClick}
      className="relative rounded-[1.5rem] overflow-hidden cursor-pointer bg-cream-50 border border-forest-500/8 shadow-soft hover:shadow-card transition-shadow h-full min-h-[440px] flex flex-col"
    >
      {/* Image */}
      <div className="relative aspect-[5/4] bg-cream-200 overflow-hidden">
        <img
          src={cover}
          alt={recipe.title}
          className="absolute inset-0 w-full h-full object-cover"
          loading="lazy"
        />
        <span className="absolute top-4 left-4 inline-flex items-center px-3 py-1.5 rounded-full text-[11.5px] font-medium bg-forest-700/90 backdrop-blur-sm text-cream-50 shadow-soft">
          Featured
        </span>
      </div>

      {/* Content */}
      <div className="px-6 pt-5 pb-6 flex-1 flex flex-col">
        <h3 className="font-serif text-[1.6rem] text-forest-700 leading-tight">
          {recipe.title}
        </h3>
        <p className="mt-1.5 text-[13px] text-forest-500/70 inline-flex items-center gap-1.5">
          <Clock size={12} />
          {recipe.cook_time || "—"} · {recipe.difficulty || "—"}
        </p>

        <div className="mt-auto pt-5 flex items-center gap-5 text-[12.5px] text-forest-500/70">
          <span className="inline-flex items-center gap-1.5">
            <Heart size={14} className="text-ember-500" fill="currentColor" />
            <span className="text-forest-700 font-medium">
              {recipe.likes_count || 0}
            </span>
          </span>
          {recipe.ratings_count > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <Sparkles size={13} className="text-butter-400" />
              <span className="text-forest-700 font-medium">
                {Number(recipe.average_rating).toFixed(1)}
              </span>
              <span className="text-[11px]">
                ({recipe.ratings_count})
              </span>
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 ml-auto">
            <Clock size={13} />
            {recipe.cook_time || "—"}
          </span>
        </div>
      </div>
    </motion.article>
  );
}

function CompactRecipeCard({ recipe, onClick }) {
  const cover = pickRecipeCover(recipe, COVER_FOR_CUISINE, FALLBACK_COVER);
  return (
    <motion.article
      whileHover={{ y: -3 }}
      onClick={onClick}
      className="rounded-2xl overflow-hidden cursor-pointer bg-cream-50 border border-forest-500/8 shadow-soft hover:shadow-card transition-shadow flex flex-col"
    >
      {/* Image */}
      <div className="relative aspect-[16/10] bg-cream-200 overflow-hidden">
        <img
          src={cover}
          alt={recipe.title}
          className="absolute inset-0 w-full h-full object-cover"
          loading="lazy"
        />
      </div>

      {/* Content */}
      <div className="px-4 pt-3.5 pb-4 flex-1 flex flex-col">
        <h4 className="font-serif text-[1.1rem] text-forest-700 leading-tight">
          {recipe.title}
        </h4>
        <p className="mt-1 text-[11.5px] text-forest-500/65 inline-flex items-center gap-1">
          <Clock size={11} />
          {recipe.cook_time || "—"} · {recipe.difficulty || "—"}
        </p>

        <div className="mt-auto pt-3.5 flex items-center gap-3 text-[11.5px] text-forest-500/70">
          <span className="inline-flex items-center gap-1">
            <Heart size={12} className="text-ember-500" fill="currentColor" />
            <span className="text-forest-700 font-medium">
              {recipe.likes_count || 0}
            </span>
          </span>
          {recipe.ratings_count > 0 && (
            <span className="inline-flex items-center gap-1">
              <Star size={11} className="text-butter-400" fill="currentColor" />
              <span className="text-forest-700 font-medium">
                {Number(recipe.average_rating).toFixed(1)}
              </span>
            </span>
          )}
          <span className="inline-flex items-center gap-1 ml-auto">
            <Clock size={11} />
            {recipe.cook_time || "—"}
          </span>
        </div>
      </div>
    </motion.article>
  );
}

/**
 * "Share a new recipe" card — same footprint as CompactRecipeCard so it
 * slots into the grid without breaking the rhythm. Warm gradient swatch
 * instead of a photo, a plus disc that nudges on hover, and a soft sparkle
 * in the corner. Designed to feel inviting, not like a placeholder.
 */
function CreateRecipeCard({ onClick }) {
  return (
    <motion.button
      type="button"
      whileHover={{ y: -3 }}
      onClick={onClick}
      className="group rounded-2xl overflow-hidden cursor-pointer bg-cream-50 border border-forest-500/8 hover:border-ember-500/30 shadow-soft hover:shadow-card transition-all flex flex-col text-left"
    >
      {/* Image-area replacement: warm cream gradient + plus disc */}
      <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-cream-100 via-cream-200/80 to-cream-300/50 grid place-items-center">
        {/* faint grid texture for some character */}
        <div className="absolute inset-0 grain opacity-50" aria-hidden="true" />

        {/* sparkle accent — top-right */}
        <Sparkles
          size={14}
          className="absolute top-3 right-3 text-butter-400/80"
        />

        {/* the plus disc */}
        <span className="relative h-14 w-14 rounded-full bg-cream-50 grid place-items-center shadow-soft group-hover:scale-110 group-hover:shadow-card transition-all duration-300">
          <Plus size={22} className="text-ember-500" strokeWidth={2.4} />
        </span>
      </div>

      {/* Body — matches CompactRecipeCard padding so heights line up */}
      <div className="px-4 pt-3.5 pb-4 flex-1 flex flex-col">
        <h4 className="font-serif text-[1.1rem] text-forest-700 leading-tight">
          Share a new recipe
        </h4>
        <p className="mt-1 text-[11.5px] text-forest-500/65">
          Add a dish from your kitchen.
        </p>

        <div className="mt-auto pt-3.5 inline-flex items-center gap-1.5 text-[12px] font-medium text-ember-500 group-hover:gap-2.5 transition-all">
          Create recipe
          <ArrowRight size={12} />
        </div>
      </div>
    </motion.button>
  );
}

function CollectionCard({ c }) {
  const Wrapper = c.id ? Link : "div";
  const wrapperProps = c.id ? { to: `/collections/${c.id}` } : {};
  return (
    <Wrapper
      {...wrapperProps}
      className="block bg-cream-50 rounded-2xl overflow-hidden border border-forest-500/8 cursor-pointer hover:shadow-card transition-shadow group"
    >
      <motion.div whileHover={{ y: -4 }}>
        {/* 2x2 thumbnail grid (or solid cover image if provided) */}
        {c.cover_image ? (
          <div className="aspect-[16/10] bg-cream-200 overflow-hidden">
            <img
              src={c.cover_image}
              alt=""
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-0.5 aspect-[16/10] bg-cream-200">
            {c.thumbs.slice(0, 4).map((t, i) => (
              <div key={i} className="overflow-hidden">
                <img
                  src={t}
                  alt=""
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        )}
        <div className="p-3">
          <h4 className="font-serif text-[1.05rem] text-forest-700 leading-tight truncate">
            {c.title}
          </h4>
          <p className="text-[11.5px] text-forest-500/65 mt-0.5">
            {c.count} recipe{c.count === 1 ? "" : "s"}
            {c.visibility === "private" && (
              <span className="ml-1.5 text-forest-500/45">· private</span>
            )}
          </p>
        </div>
      </motion.div>
    </Wrapper>
  );
}

/**
 * "Create a collection" card — same footprint as CollectionCard so it
 * slots cleanly into the collections grid. Warm cream gradient swatch
 * with a soft sparkle and a hover-scaling plus disc, matching the
 * "Share a new recipe" card on the Recipes tab for visual symmetry.
 */
function CreateCollectionCard({ onClick }) {
  return (
    <motion.button
      type="button"
      whileHover={{ y: -4 }}
      onClick={onClick}
      className="group block w-full text-left bg-cream-50 rounded-2xl overflow-hidden border border-forest-500/8 hover:border-ember-500/30 hover:shadow-card transition-all cursor-pointer"
    >
      {/* Image-area swatch — matches CollectionCard aspect & feel */}
      <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-cream-100 via-cream-200/80 to-cream-300/50 grid place-items-center">
        <div className="absolute inset-0 grain opacity-50" aria-hidden="true" />

        <Sparkles
          size={13}
          className="absolute top-2.5 right-2.5 text-butter-400/80"
        />

        <span className="relative h-12 w-12 rounded-full bg-cream-50 grid place-items-center shadow-soft group-hover:scale-110 group-hover:shadow-card transition-all duration-300">
          <Plus size={20} className="text-ember-500" strokeWidth={2.4} />
        </span>
      </div>

      {/* Body — matches CollectionCard's p-3 + truncated heading */}
      <div className="p-3">
        <h4 className="font-serif text-[1.05rem] text-forest-700 leading-tight truncate">
          New collection
        </h4>
        <p className="text-[11.5px] text-ember-500 mt-0.5 inline-flex items-center gap-1 group-hover:gap-1.5 transition-all">
          Curate a shelf <ArrowRight size={11} />
        </p>
      </div>
    </motion.button>
  );
}

function KitchenShelfCard({ tools, obsessed }) {
  // If the user provided custom tool names, show those with a generic emoji.
  // Otherwise fall back to the curated defaults.
  const displayTools =
    tools && tools.length > 0
      ? tools.slice(0, 3).map((name, i) => ({
          name,
          icon: KITCHEN_TOOLS[i]?.icon || "🍴",
        }))
      : KITCHEN_TOOLS;

  return (
    <div className="bg-cream-50 rounded-[1.5rem] p-6 sm:p-7 border border-forest-500/8 relative overflow-hidden">
      <h3 className="font-serif text-[1.4rem] text-forest-700 leading-tight">
        My kitchen shelf
      </h3>
      <div className="h-0.5 w-8 bg-ember-500 rounded-full mt-1.5 mb-5" />

      <div className="grid sm:grid-cols-2 gap-6">
        <div>
          <p className="text-[12px] text-forest-500/65 uppercase tracking-wider mb-3">
            Favorite tools
          </p>
          <div className="flex items-end gap-5">
            {displayTools.map((tool, i) => (
              <div key={`${tool.name}-${i}`} className="text-center">
                <div className="h-16 w-16 rounded-2xl bg-cream-100 grid place-items-center text-3xl mb-1.5">
                  {tool.icon}
                </div>
                <p className="text-[11px] text-forest-700">{tool.name}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="border-l-0 sm:border-l border-forest-500/8 sm:pl-6">
          <p className="text-[12px] text-forest-500/65 uppercase tracking-wider mb-3">
            Currently obsessed with
          </p>
          <p className="font-hand text-forest-700 text-[1.4rem] leading-tight">
            {obsessed}
          </p>
          <span className="inline-block text-ember-500 mt-2">♥</span>
        </div>
      </div>

      {/* basil decoration */}
      <div className="absolute -bottom-4 -left-4 w-16 opacity-25 pointer-events-none">
        <BasilLeaf />
      </div>
    </div>
  );
}

function AboutMeCard({ user, about, location }) {
  return (
    <div className="bg-cream-50 rounded-[1.5rem] border border-forest-500/8 overflow-hidden flex flex-col sm:flex-row">
      <div className="p-6 sm:p-7 flex-1">
        <h3 className="font-serif text-[1.4rem] text-forest-700 leading-tight">
          About me
        </h3>
        <div className="h-0.5 w-8 bg-ember-500 rounded-full mt-1.5 mb-4" />
        <p className="text-[13.5px] text-forest-500/80 leading-relaxed">
          {about}
        </p>
        {location && (
          <div className="mt-4 inline-flex items-center gap-1.5 text-forest-500/65 text-[12.5px]">
            <MapPin size={12} />
            {location}
          </div>
        )}
        <p className="mt-3 text-[11px] text-forest-500/45">
          Signed in as {user?.email}
        </p>
      </div>

      <div className="sm:w-64 aspect-square sm:aspect-auto bg-cream-200">
        <img
          src="https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=600&q=80"
          alt="My kitchen"
          loading="lazy"
          className="w-full h-full object-cover"
        />
      </div>
    </div>
  );
}

function CollectionsTab({ loading, cards = [], onCreateNew }) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-cream-50 rounded-2xl border border-forest-500/8 overflow-hidden"
          >
            <div className="aspect-[16/10] bg-cream-200 shimmer" />
            <div className="p-3 space-y-2">
              <div className="h-3 w-2/3 rounded-full bg-cream-200 shimmer" />
              <div className="h-2.5 w-1/3 rounded-full bg-cream-200 shimmer" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (cards.length === 0) {
    return (
      <div className="bg-cream-50 rounded-[1.75rem] border border-forest-500/8 p-12 text-center">
        <p className="font-hand text-ember-500 text-2xl mb-2">
          ~ your shelf is empty ~
        </p>
        <h3 className="font-serif text-2xl text-forest-700">
          You haven't created a collection yet.
        </h3>
        <p className="text-forest-500/65 text-[13px] mt-2 max-w-md mx-auto">
          Collections are how you organise your saved recipes — like a beautifully curated cookbook shelf.
        </p>
        <button
          onClick={onCreateNew}
          className="mt-5 inline-flex items-center gap-2 bg-ember-500 hover:bg-ember-600 text-white px-5 py-2.5 rounded-full text-[13px] font-medium transition-all shadow-soft hover:-translate-y-0.5"
        >
          Browse collections
        </button>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      {cards.map((c) => (
        <CollectionCard key={c.id} c={c} />
      ))}
      {/* "Create a collection" CTA card — matches the recipes-tab pattern.
          Hidden once the user has a packed shelf so the grid stays clean. */}
      {cards.length < 8 && <CreateCollectionCard onClick={onCreateNew} />}
    </div>
  );
}

function AboutTab({ user, recipes, about, location }) {
  const cuisineCount = recipes.reduce((acc, r) => {
    if (r.cuisine) acc[r.cuisine] = (acc[r.cuisine] || 0) + 1;
    return acc;
  }, {});
  const topCuisines = Object.entries(cuisineCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  return (
    <div className="grid lg:grid-cols-2 gap-5">
      <AboutMeCard user={user} about={about} location={location} />
      <div className="bg-cream-50 rounded-[1.5rem] p-7 border border-forest-500/8">
        <h3 className="font-serif text-[1.4rem] text-forest-700 leading-tight">
          By the numbers
        </h3>
        <div className="h-0.5 w-8 bg-ember-500 rounded-full mt-1.5 mb-5" />
        <ul className="space-y-3">
          <li className="flex items-center justify-between text-[14px]">
            <span className="text-forest-700">Total recipes published</span>
            <span className="font-semibold">{recipes.length}</span>
          </li>
          {topCuisines.map(([c, count]) => (
            <li key={c} className="flex items-center justify-between text-[14px]">
              <span className="text-forest-500/70">{c}</span>
              <span className="text-forest-700 font-medium">{count}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function EmptyRecipes({ onAdd }) {
  return (
    <div className="bg-cream-50 rounded-[1.75rem] border border-forest-500/8 p-12 sm:p-14 text-center relative overflow-hidden">
      <div className="absolute -top-6 -right-4 w-24 opacity-30">
        <BasilLeaf />
      </div>
      <p className="font-hand text-ember-500 text-2xl mb-2">
        ~ your kitchen is quiet ~
      </p>
      <h3 className="font-serif text-3xl text-forest-700">
        Cook up your <span className="italic text-ember-500">first recipe</span>
      </h3>
      <p className="text-forest-500/70 text-[14px] mt-3 max-w-md mx-auto">
        The world is waiting on grandma's chutney recipe. Or that 3-AM maggi
        you keep perfecting. Share it.
      </p>
      <button
        onClick={onAdd}
        className="mt-6 inline-flex items-center gap-2 bg-ember-500 hover:bg-ember-600 text-white px-6 py-3 rounded-full text-[14px] font-medium transition-all shadow-soft hover:-translate-y-0.5"
      >
        <Plus size={14} />
        Add my first recipe
      </button>
    </div>
  );
}

function EmptyState({ icon: Icon, title, desc, cta, onCta }) {
  return (
    <div className="bg-cream-50 rounded-[1.75rem] border border-forest-500/8 p-12 text-center">
      <div className="h-14 w-14 rounded-full bg-forest-500/8 grid place-items-center text-forest-500/55 mx-auto mb-4">
        <Icon size={22} />
      </div>
      <h3 className="font-serif text-xl text-forest-700">{title}</h3>
      <p className="text-[13.5px] text-forest-500/65 mt-1.5 max-w-sm mx-auto">
        {desc}
      </p>
      {cta && (
        <button
          onClick={onCta}
          className="mt-5 inline-flex items-center gap-1.5 bg-forest-500 hover:bg-forest-600 text-cream-50 px-5 py-2.5 rounded-full text-[13px] font-medium transition-colors"
        >
          {cta}
        </button>
      )}
    </div>
  );
}

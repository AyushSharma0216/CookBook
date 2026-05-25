import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ChevronLeft,
  Search,
  Bell,
  ChefHat,
  Heart,
  UserPlus,
  UserCheck,
  Share2,
  MapPin,
  Clock,
  Sparkles,
  Star,
  FolderOpen,
  Image as ImageIcon,
  BookOpen,
  Flame,
  Soup,
  Activity,
  Plus,
  Play,
} from "lucide-react";
import Logo from "../components/Logo";
import ProfileMenu from "../components/ProfileMenu";
import Footer from "../components/Footer";
import LoadingPizza from "../components/LoadingPizza";
import SearchButton from "../components/SearchButton";
import ThemeToggle from "../components/ThemeToggle";
import FabSpeedDial from "../components/FabSpeedDial";
import { BasilLeaf, Tomato } from "../components/FoodIllustrations";
import { useAuth } from "../lib/auth";
import { api, ApiError } from "../lib/api";
import { pickRecipeCover } from "../lib/recipeCover";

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

/* ------------------------------------------------------------------ */
/* Painted matte hero backdrop                                        */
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
        <linearGradient id="pp-green" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%"   style={{ stopColor: "var(--hero-grad-from)" }} />
          <stop offset="100%" style={{ stopColor: "var(--hero-grad-to)" }} />
        </linearGradient>
        <filter id="pp-grain" x="0" y="0" width="100%" height="100%">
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
        <radialGradient id="pp-vignette" cx="50%" cy="50%" r="70%">
          <stop offset="0%"   style={{ stopColor: "var(--hero-grad-to)" }} stopOpacity="0" />
          <stop offset="75%"  style={{ stopColor: "var(--hero-vignette-mid)" }} stopOpacity="0.15" />
          <stop offset="100%" style={{ stopColor: "var(--hero-vignette-edge)" }} stopOpacity="0.5" />
        </radialGradient>
        <clipPath id="pp-clip" clipPathUnits="userSpaceOnUse">
          <path
            d="
              M 0,40
              C 130,8 280,80 430,40
              C 580,8 720,80 880,38
              C 1030,8 1180,72 1320,30
              C 1400,8 1450,42 1500,28
              L 1500,330
              C 1380,360 1240,300 1080,340
              C 940,370 800,310 640,350
              C 500,375 360,310 220,350
              C 110,370 50,330 0,360
              Z
            "
          />
        </clipPath>
      </defs>

      <g clipPath="url(#pp-clip)">
        <rect width="1500" height="420" fill="url(#pp-green)" />
        <ellipse cx="220" cy="160" rx="280" ry="130" style={{ fill: "var(--hero-blob-1)" }} opacity="0.4" />
        <ellipse cx="1280" cy="280" rx="320" ry="140" style={{ fill: "var(--hero-blob-2)" }} opacity="0.5" />
        <rect width="1500" height="420" fill="url(#pp-vignette)" />
        <rect
          width="1500"
          height="420"
          fill="#2A4439"
          filter="url(#pp-grain)"
          opacity="0.7"
        />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* PAGE                                                                */
/* ------------------------------------------------------------------ */
export default function PublicProfile() {
  const { username } = useParams();
  const navigate = useNavigate();
  const { user: me, signOut } = useAuth();

  const [user, setUser] = useState(null);
  const [recipes, setRecipes] = useState([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isSelf, setIsSelf] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("recipes");
  const [followInFlight, setFollowInFlight] = useState(false);
  const [collections, setCollections] = useState(null); // null = loading

  // Fetch this user's public collections (or all if it's me).
  useEffect(() => {
    if (!username) return;
    let alive = true;
    setCollections(null);
    api
      .userCollections(username)
      .then((res) => alive && setCollections(res?.collections || []))
      .catch(() => alive && setCollections([]));
    return () => {
      alive = false;
    };
  }, [username]);

  // Map API collection → existing CollectionCard shape ({ id, title,
  // count, thumbs, cover_image, visibility }).
  const collectionCards = (collections || []).map((c) => {
    const palette = Object.values(COVER_FOR_CUISINE);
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

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    api
      .getUser(username)
      .then((data) => {
        if (!alive) return;
        setUser(data.user);
        setRecipes(data.recipes || []);
        setIsFollowing(!!data.is_following);
        setIsSelf(!!data.is_self);
      })
      .catch((err) => {
        if (!alive) return;
        if (err instanceof ApiError && err.status === 404) {
          setError("That chef doesn't exist (yet).");
        } else {
          setError(err.message || "Couldn't load this profile.");
        }
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [username]);

  async function handleToggleFollow() {
    if (followInFlight) return;
    if (!me) {
      navigate("/login");
      return;
    }
    setFollowInFlight(true);
    const wasFollowing = isFollowing;
    setIsFollowing(!wasFollowing);
    setUser((u) => ({
      ...u,
      followers_count: (u.followers_count || 0) + (wasFollowing ? -1 : 1),
    }));
    try {
      const res = await api.toggleFollow(username);
      setIsFollowing(res.is_following);
      setUser((u) => ({ ...u, followers_count: res.followers_count }));
    } catch (err) {
      // revert
      setIsFollowing(wasFollowing);
      setUser((u) => ({
        ...u,
        followers_count: (u.followers_count || 0) + (wasFollowing ? 1 : -1),
      }));
    } finally {
      setFollowInFlight(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-cream-100 grid place-items-center">
        <div className="flex flex-col items-center gap-3">
          <LoadingPizza size={64} />
          <p className="text-forest-500/65 font-hand text-lg">
            Bringing the chef out…
          </p>
        </div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="min-h-screen bg-cream-100 text-forest-700">
        <SimpleNavbar user={me} signOut={signOut} />
        <main className="mx-auto max-w-2xl px-6 py-24 text-center">
          <h1 className="font-serif text-4xl text-forest-700">
            Profile not found
          </h1>
          <p className="mt-3 text-forest-500/65 text-[14px]">
            {error || "We couldn't find that chef."}
          </p>
          <Link
            to="/home"
            className="mt-7 inline-flex items-center gap-2 bg-ember-500 hover:bg-ember-600 text-white px-6 py-2.5 rounded-full text-[13px] font-medium transition-all hover:-translate-y-0.5 shadow-soft"
          >
            <ChevronLeft size={14} /> Back to home
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const initial = (user.username?.[0] || "?").toUpperCase();
  const joined = user.created_at
    ? new Date(user.created_at).toLocaleDateString("en", {
        month: "long",
        year: "numeric",
      })
    : "—";
  const tools = Array.isArray(user.favorite_tools) ? user.favorite_tools : [];

  // ---- computed stats from this user's recipes -------------------------------
  const cuisineCounts = recipes.reduce((acc, r) => {
    if (r.cuisine) acc[r.cuisine] = (acc[r.cuisine] || 0) + 1;
    return acc;
  }, {});
  const topCuisine =
    Object.entries(cuisineCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

  const ratedRecipes = recipes.filter((r) => r.ratings_count > 0);
  const avgRating = ratedRecipes.length
    ? ratedRecipes.reduce((s, r) => s + Number(r.average_rating || 0), 0) /
      ratedRecipes.length
    : 0;

  const totalLikes = recipes.reduce(
    (s, r) => s + Number(r.likes_count || 0),
    0
  );

  // top 3 cuisines for the About tab
  const topCuisines = Object.entries(cuisineCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  // latest recipe — for the "currently cooking" line
  const latestRecipe = recipes[0];

  return (
    <div className="min-h-screen bg-cream-100 text-forest-700">
      <SimpleNavbar user={me} signOut={signOut} />

      {/* HERO */}
      <section className="relative px-4 sm:px-6 pt-6">
        <div className="mx-auto max-w-7xl">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1 text-[13px] text-forest-500/70 hover:text-forest-700 mb-4 transition-colors"
          >
            <ChevronLeft size={15} /> Back
          </button>

          <div className="painted-hero relative overflow-hidden rounded-[2rem]">
            <div className="relative min-h-[380px]">
              <PaintedBanner />

              <motion.div
                animate={{ y: [0, -10, 0], rotate: [0, 8, 0] }}
                transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
                className="absolute top-6 right-10 w-14 z-10 opacity-90 hidden sm:block"
              >
                <BasilLeaf />
              </motion.div>
              <motion.div
                animate={{ y: [0, 10, 0], rotate: [0, -10, 0] }}
                transition={{ repeat: Infinity, duration: 7, ease: "easeInOut" }}
                className="absolute top-32 right-32 w-12 z-10 opacity-90 hidden sm:block"
              >
                <Tomato />
              </motion.div>

              {/* Right-side quote + pasta image */}
              <div className="hidden lg:block absolute right-8 top-12 z-10 text-right">
                <p className="font-hand text-cream-50 text-2xl leading-tight">
                  "{user.quote || "Cooking is love made edible."}"
                </p>
                <svg
                  className="ml-auto mt-1"
                  width="90"
                  height="14"
                  viewBox="0 0 90 14"
                  fill="none"
                >
                  <path
                    d="M 2 8 Q 22 2 45 8 T 88 6"
                    stroke="#EFC34A"
                    strokeWidth="1.5"
                    fill="none"
                    strokeLinecap="round"
                  />
                </svg>
                <Sparkles
                  size={18}
                  className="text-butter-300 ml-auto mt-1"
                />
              </div>
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className="hidden lg:block absolute -right-6 bottom-6 w-56 h-56 rounded-full overflow-hidden shadow-float ring-4 ring-cream-50/20 z-10"
              >
                <img
                  src="https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=600&q=80"
                  alt=""
                  draggable={false}
                  className="w-full h-full object-cover pointer-events-none"
                />
              </motion.div>

              <div className="relative z-20 px-6 sm:px-10 py-10">
                <div className="flex flex-col lg:flex-row lg:items-end gap-6">
                  {/* Avatar */}
                  <div className="relative w-32 h-32 sm:w-36 sm:h-36 mx-auto lg:mx-0 shrink-0">
                    {user.avatar_url ? (
                      <img
                        src={user.avatar_url}
                        alt={user.username}
                        draggable={false}
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover rounded-full ring-4 ring-cream-50/30 shadow-float pointer-events-none"
                      />
                    ) : (
                      <div className="absolute inset-0 rounded-full bg-gradient-to-br from-ember-400 to-forest-500 grid place-items-center text-cream-50 font-serif text-5xl ring-4 ring-cream-50/30 shadow-float">
                        {initial}
                      </div>
                    )}
                    <span className="absolute -bottom-1 right-1 h-9 w-9 rounded-full bg-cream-50 grid place-items-center text-forest-700 shadow-card border-2 border-cream-100">
                      <ChefHat size={14} />
                    </span>
                  </div>

                  {/* Identity */}
                  <div className="text-cream-50 flex-1 min-w-0">
                    <p className="font-hand text-ember-400 text-xl">
                      ~ home cook ~
                    </p>
                    <h1 className="font-serif text-4xl sm:text-5xl leading-tight">
                      {user.username}
                    </h1>
                    {user.bio && (
                      <p className="mt-2 text-cream-50/80 text-[14px] leading-relaxed max-w-xl">
                        {user.bio}
                      </p>
                    )}
                    {latestRecipe && (
                      <p className="mt-3 font-hand text-butter-300 text-lg inline-flex items-center gap-2">
                        currently cooking:{" "}
                        <span className="text-ember-400">
                          {latestRecipe.title?.toLowerCase()}
                        </span>{" "}
                        <Sparkles size={13} className="text-butter-300" />
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-cream-50/70">
                      {user.location && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin size={12} />
                          {user.location}
                        </span>
                      )}
                      <span>·</span>
                      <span>Joined {joined}</span>
                    </div>
                  </div>

                  {/* Follow + share */}
                  <div className="flex items-center gap-2 shrink-0">
                    {!isSelf && (
                      <>
                        <button
                          onClick={handleToggleFollow}
                          disabled={followInFlight}
                          className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-[13px] font-medium transition-all shadow-soft hover:-translate-y-0.5 ${
                            isFollowing
                              ? "bg-cream-50 text-forest-700 hover:bg-white"
                              : "bg-ember-500 hover:bg-ember-600 text-white"
                          }`}
                        >
                          {isFollowing ? (
                            <>
                              <UserCheck size={13} />
                              Following
                            </>
                          ) : (
                            <>
                              <UserPlus size={13} />
                              Follow
                            </>
                          )}
                        </button>
                      </>
                    )}
                    {isSelf && (
                      <button
                        onClick={() => navigate("/profile")}
                        className="inline-flex items-center gap-1.5 bg-cream-50 hover:bg-white text-forest-700 px-5 py-2.5 rounded-full text-[13px] font-medium transition-all shadow-soft hover:-translate-y-0.5"
                      >
                        Edit profile
                      </button>
                    )}
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(window.location.href);
                      }}
                      className="inline-flex items-center gap-1.5 bg-cream-50/10 hover:bg-cream-50/20 text-cream-50 border border-cream-50/15 px-4 py-2.5 rounded-full text-[13px] transition-colors"
                    >
                      <Share2 size={13} />
                      Share
                    </button>
                  </div>
                </div>

                {/* Stats inline */}
                <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-3">
                  <Stat value={recipes.length} label="Recipes" icon={ChefHat} />
                  <Stat value={user.followers_count || 0} label="Followers" icon={Heart} />
                  <Stat value={user.following_count || 0} label="Following" icon={UserPlus} />
                </div>

                {user.quote && (
                  <div className="mt-5 flex items-center gap-3 text-cream-50/80">
                    <span className="font-hand text-xl">"{user.quote}"</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STAT BADGES */}
      <section className="px-4 sm:px-6 pt-5">
        <div className="mx-auto max-w-7xl grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <StatBadge
            icon={Flame}
            iconColor="bg-ember-500/15 text-ember-500"
            value={`${user.followers_count || 0}`}
            label="followers"
          />
          <StatBadge
            icon={Soup}
            iconColor="bg-sage-300/40 text-forest-700"
            value={topCuisine || "—"}
            label="top cuisine"
          />
          <StatBadge
            icon={Star}
            iconColor="bg-butter-300/40 text-butter-400"
            value={avgRating > 0 ? avgRating.toFixed(1) : "—"}
            label="average recipe rating"
          />
          <StatBadge
            icon={Heart}
            iconColor="bg-ember-500/15 text-ember-500"
            value={totalLikes}
            label="recipes loved by community"
          />
        </div>
      </section>

      {/* TABS */}
      <section className="px-4 sm:px-6 pt-5">
        <div className="mx-auto max-w-7xl">
          <div className="inline-flex w-full sm:w-auto items-center gap-1.5 bg-cream-50 border border-forest-500/8 rounded-full p-1.5 shadow-soft overflow-x-auto">
            <TabButton
              active={tab === "recipes"}
              onClick={() => setTab("recipes")}
              icon={BookOpen}
              label="Recipes"
            />
            <TabButton
              active={tab === "saved"}
              onClick={() => setTab("saved")}
              icon={ImageIcon}
              label="Saved"
            />
            <TabButton
              active={tab === "collections"}
              onClick={() => setTab("collections")}
              icon={FolderOpen}
              label="Collections"
            />
            <TabButton
              active={tab === "activity"}
              onClick={() => setTab("activity")}
              icon={Activity}
              label="Activity"
            />
            <TabButton
              active={tab === "about"}
              onClick={() => setTab("about")}
              icon={UserPlus}
              label="About"
            />
          </div>
        </div>
      </section>

      {/* CONTENT */}
      <section className="px-4 sm:px-6 pt-6 pb-16">
        <div className="mx-auto max-w-7xl">
          {tab === "recipes" && (
            <>
              {recipes.length === 0 ? (
                <div className="bg-cream-50 rounded-[1.75rem] border border-forest-500/8 p-12 text-center">
                  <p className="font-hand text-ember-500 text-2xl mb-2">
                    ~ quiet kitchen ~
                  </p>
                  <h3 className="font-serif text-2xl text-forest-700">
                    {user.username} hasn't published a recipe yet.
                  </h3>
                  <p className="text-forest-500/65 text-[13px] mt-2">
                    Check back later — or hit follow so you don't miss the first one.
                  </p>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {recipes.map((r) => (
                    <RecipeCard
                      key={r.id}
                      recipe={r}
                      onClick={() => navigate(`/recipes/${r.id}`)}
                    />
                  ))}
                </div>
              )}

              <div className="mt-7 text-center">
                <button className="inline-flex items-center gap-1.5 text-ember-500 hover:text-ember-600 text-[13px] font-medium transition-colors">
                  View all recipes
                </button>
              </div>

              {/* MY COLLECTIONS — real data from the backend */}
              {collectionCards.length > 0 && (
                <div className="mt-12">
                  <div className="flex items-end justify-between mb-5">
                    <h2 className="font-serif text-[1.6rem] text-forest-700">
                      {isSelf ? "My collections" : `${user.username}'s collections`}
                    </h2>
                    <button
                      onClick={() => setTab("collections")}
                      className="text-[12.5px] text-ember-500 hover:text-ember-600 font-medium transition-colors"
                    >
                      View all →
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                    {collectionCards.slice(0, 5).map((c) => (
                      <CollectionCard key={c.id} c={c} />
                    ))}
                  </div>
                </div>
              )}

              {/* KITCHEN MOOD + HEATMAP + RECENT ACTIVITY */}
              <div className="mt-12 grid lg:grid-cols-3 gap-5">
                <KitchenMoodCard user={user} />
                <CookingHeatmap username={user.username} />
                <RecentActivityCard user={user} />
              </div>

              {/* DETAILED ABOUT (4 rows + paragraph + kitchen photo) */}
              <div className="mt-12 bg-cream-50 rounded-[1.75rem] border border-forest-500/8 overflow-hidden grid lg:grid-cols-[1fr_360px]">
                <div className="p-6 sm:p-8">
                  <h3 className="font-serif text-[1.5rem] text-forest-700 leading-tight mb-5">
                    About {user.username}
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-x-8 gap-y-5">
                    <ul className="space-y-4 text-[13.5px]">
                      <AboutRow
                        icon={MapPin}
                        label="From"
                        value={user.location || "Somewhere delicious"}
                      />
                      <AboutRow
                        icon={Soup}
                        label="Cuisine"
                        value={
                          topCuisines.length > 0
                            ? topCuisines.map(([c]) => c).join(" · ")
                            : "Cooks everything"
                        }
                      />
                      <AboutRow
                        icon={ChefHat}
                        label="Cooking style"
                        value={
                          user.bio
                            ? user.bio.split(/[.,&]/)[0].trim()
                            : "Comforting, soulful cooking"
                        }
                      />
                      <AboutRow
                        icon={BookOpen}
                        label="Currently learning"
                        value={
                          user.obsessed_with ||
                          "Whatever's in season this week"
                        }
                      />
                    </ul>
                    <div className="text-[13.5px] text-forest-500/80 leading-relaxed">
                      {user.about ||
                        `${user.username} hasn't written a long bio yet, but every recipe they publish tells a piece of their story.`}
                      <span className="inline-block text-ember-500 ml-2">♥</span>
                    </div>
                  </div>
                </div>
                <div className="bg-cream-200 lg:min-h-full min-h-[200px]">
                  <img
                    src="https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=800&q=80"
                    alt={`${user.username}'s kitchen`}
                    draggable={false}
                    loading="lazy"
                    className="w-full h-full object-cover pointer-events-none"
                  />
                </div>
              </div>
            </>
          )}

          {tab === "saved" && (
            <div className="bg-cream-50 rounded-[1.75rem] border border-forest-500/8 p-12 text-center">
              <div className="h-14 w-14 rounded-full bg-forest-500/8 grid place-items-center text-forest-500/55 mx-auto mb-4">
                <ImageIcon size={22} />
              </div>
              <h3 className="font-serif text-xl text-forest-700">
                {user.username}'s saves are private
              </h3>
              <p className="text-[13.5px] text-forest-500/65 mt-1.5 max-w-sm mx-auto">
                Saved recipes only show up on your own profile.
              </p>
            </div>
          )}

          {tab === "collections" && (
            collections === null ? (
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
            ) : collectionCards.length === 0 ? (
              <div className="bg-cream-50 rounded-[1.75rem] border border-forest-500/8 p-12 text-center">
                <p className="font-hand text-ember-500 text-2xl mb-2">
                  ~ no collections yet ~
                </p>
                <h3 className="font-serif text-2xl text-forest-700">
                  {isSelf
                    ? "You haven't published a collection yet."
                    : `${user.username} hasn't shared any public collections.`}
                </h3>
                {isSelf && (
                  <p className="text-forest-500/65 text-[13px] mt-2">
                    Save recipes into a public collection to share it here.
                  </p>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {collectionCards.map((c) => (
                  <CollectionCard key={c.id} c={c} />
                ))}
              </div>
            )
          )}

          {tab === "activity" && (
            <div className="grid lg:grid-cols-[1fr_320px] gap-5">
              <CookingHeatmap username={user.username} wide />
              <RecentActivityCard user={user} />
            </div>
          )}

          {tab === "about" && (
            <div className="grid lg:grid-cols-2 gap-5">
              <div className="bg-cream-50 rounded-[1.5rem] p-7 border border-forest-500/8">
                <h3 className="font-serif text-[1.4rem] text-forest-700 leading-tight">
                  About {user.username}
                </h3>
                <div className="h-0.5 w-8 bg-ember-500 rounded-full mt-1.5 mb-4" />
                {user.about ? (
                  <p className="text-[13.5px] text-forest-500/80 leading-relaxed">
                    {user.about}
                  </p>
                ) : (
                  <p className="text-[13.5px] text-forest-500/55 italic">
                    {user.username} hasn't added an about section yet.
                  </p>
                )}
                {user.location && (
                  <div className="mt-4 inline-flex items-center gap-1.5 text-forest-500/65 text-[12.5px]">
                    <MapPin size={12} />
                    {user.location}
                  </div>
                )}
              </div>

              <div className="bg-cream-50 rounded-[1.5rem] p-7 border border-forest-500/8 relative overflow-hidden">
                <h3 className="font-serif text-[1.4rem] text-forest-700 leading-tight">
                  Kitchen shelf
                </h3>
                <div className="h-0.5 w-8 bg-ember-500 rounded-full mt-1.5 mb-5" />

                {tools.length === 0 && !user.obsessed_with ? (
                  <p className="text-[13.5px] text-forest-500/55 italic">
                    No favorite tools shared yet.
                  </p>
                ) : (
                  <>
                    {tools.length > 0 && (
                      <div className="mb-5">
                        <p className="text-[12px] text-forest-500/65 uppercase tracking-wider mb-3">
                          Favorite tools
                        </p>
                        <div className="flex flex-wrap items-end gap-4">
                          {tools.slice(0, 3).map((t, i) => (
                            <div key={`${t}-${i}`} className="text-center">
                              <div className="h-12 w-12 rounded-2xl bg-cream-100 grid place-items-center text-2xl mb-1.5">
                                {["🔪", "🍳", "☕"][i] || "🍴"}
                              </div>
                              <p className="text-[11px] text-forest-700 max-w-[80px]">
                                {t}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {user.obsessed_with && (
                      <div>
                        <p className="text-[12px] text-forest-500/65 uppercase tracking-wider mb-2">
                          Currently obsessed with
                        </p>
                        <p className="font-hand text-forest-700 text-[1.3rem] leading-tight">
                          {user.obsessed_with}
                        </p>
                        <span className="inline-block text-ember-500 mt-1">♥</span>
                      </div>
                    )}
                  </>
                )}

                <div className="absolute -bottom-4 -left-4 w-14 opacity-25 pointer-events-none">
                  <BasilLeaf />
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <Footer />

      {/* Floating "+" speed dial — Recipe / Post / Story */}
      <FabSpeedDial />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Reusable bits                                                       */
/* ------------------------------------------------------------------ */

function SimpleNavbar({ user, signOut }) {
  return (
    <header className="relative z-30 px-4 sm:px-6 pt-4">
      <nav className="mx-auto max-w-7xl rounded-full bg-cream-50/90 backdrop-blur-md border border-forest-500/10 shadow-soft px-4 sm:px-6 py-3 flex items-center justify-between">
        <Link to="/home">
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          <SearchButton className="hidden sm:flex h-10 w-10 items-center justify-center rounded-full border border-forest-500/15 text-forest-700 hover:bg-forest-500/5 transition-all" />
          <ThemeToggle className="hidden sm:grid" />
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
  );
}

function AboutRow({ icon: Icon, label, value }) {
  return (
    <li className="flex items-start gap-3">
      <span className="h-8 w-8 rounded-xl bg-cream-100 grid place-items-center text-forest-500/70 shrink-0">
        <Icon size={13} />
      </span>
      <div className="leading-tight">
        <div className="text-[10.5px] uppercase tracking-wider text-forest-500/65 mb-0.5">
          {label}
        </div>
        <div className="text-[13.5px] text-forest-700">{value}</div>
      </div>
    </li>
  );
}

function StatBadge({ icon: Icon, iconColor, value, label }) {
  return (
    <div className="bg-cream-50 border border-forest-500/8 rounded-2xl px-4 py-3 flex items-center gap-3 shadow-soft">
      <span
        className={`h-10 w-10 rounded-full grid place-items-center shrink-0 ${iconColor}`}
      >
        <Icon size={15} />
      </span>
      <div className="leading-tight min-w-0">
        <div className="font-serif text-[1.25rem] text-forest-700 truncate">
          {value}
        </div>
        <div className="text-[11.5px] text-forest-500/65 truncate">
          {label}
        </div>
      </div>
    </div>
  );
}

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

function RecipeCard({ recipe, onClick }) {
  const cover = pickRecipeCover(recipe, COVER_FOR_CUISINE, FALLBACK_COVER);
  return (
    <motion.article
      whileHover={{ y: -4 }}
      onClick={onClick}
      className="rounded-2xl overflow-hidden cursor-pointer bg-cream-50 border border-forest-500/8 shadow-soft hover:shadow-card transition-shadow flex flex-col"
    >
      <div className="relative aspect-[16/10] bg-cream-200 overflow-hidden">
        <img
          src={cover}
          alt={recipe.title}
          draggable={false}
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />
        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
          {recipe.cuisine && (
            <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-medium bg-cream-50/95 text-forest-700 shadow-sm">
              {recipe.cuisine}
            </span>
          )}
          {recipe.difficulty && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-forest-700/80 text-cream-50 shadow-sm">
              <ChefHat size={9} />
              {recipe.difficulty}
            </span>
          )}
        </div>
      </div>
      <div className="px-4 pt-3.5 pb-4 flex-1 flex flex-col">
        <h4 className="font-serif text-[1.1rem] text-forest-700 leading-tight">
          {recipe.title}
        </h4>
        <p className="mt-1 text-[11.5px] text-forest-500/65 inline-flex items-center gap-1">
          <Clock size={11} />
          {recipe.cook_time || "—"}
        </p>
        <div className="mt-auto pt-3 flex items-center gap-3 text-[11.5px] text-forest-500/70">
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
        </div>
      </div>
    </motion.article>
  );
}

function CollectionCard({ c }) {
  const inner = (
    <>
      {c.cover_image ? (
        <div className="aspect-[16/11] bg-cream-200 overflow-hidden">
          <img
            src={c.cover_image}
            alt=""
            draggable={false}
            loading="lazy"
            className="w-full h-full object-cover pointer-events-none"
          />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-0.5 aspect-[16/11] bg-cream-200">
          {c.thumbs.slice(0, 4).map((src, i) => (
            <div key={i} className="overflow-hidden">
              <img
                src={src}
                alt=""
                draggable={false}
                loading="lazy"
                className="w-full h-full object-cover pointer-events-none"
              />
            </div>
          ))}
        </div>
      )}
      <div className="px-3 pt-2.5 pb-3">
        <h4 className="font-serif text-[1.02rem] text-forest-700 leading-tight truncate">
          {c.title}
        </h4>
        <p className="text-[11px] text-forest-500/65 mt-0.5">
          {c.count} recipe{c.count === 1 ? "" : "s"}
          {c.visibility === "private" && (
            <span className="ml-1.5 text-forest-500/45">· private</span>
          )}
        </p>
      </div>
    </>
  );
  if (c.id) {
    return (
      <Link
        to={`/collections/${c.id}`}
        className="block bg-cream-50 rounded-2xl overflow-hidden border border-forest-500/8 shadow-soft hover:shadow-card transition-shadow group"
      >
        <motion.div whileHover={{ y: -3 }}>{inner}</motion.div>
      </Link>
    );
  }
  return (
    <motion.article
      whileHover={{ y: -3 }}
      className="bg-cream-50 rounded-2xl overflow-hidden border border-forest-500/8 shadow-soft hover:shadow-card transition-shadow"
    >
      {inner}
    </motion.article>
  );
}

/* ------------------------------------------------------------------ */
/* Kitchen mood today — dark card with vibe + "now playing" pill      */
/* ------------------------------------------------------------------ */
function KitchenMoodCard({ user }) {
  const mood =
    user.quote ||
    user.bio?.split(/[.!?]/)[0]?.trim() ||
    "Late-night comfort cooking, jazz playing soft";
  const tracks = [
    "Lofi Jazz — Coffee Shop",
    "Café del Mar — Sunset",
    "Bollywood Strings",
    "Slow Sundays Vol. 4",
  ];
  const seed = simpleHash(user.username || "x");
  const track = tracks[Math.abs(seed) % tracks.length];

  return (
    <div className="relative overflow-hidden rounded-[1.5rem] p-6 shadow-soft text-cream-50 bg-gradient-to-br from-forest-700 via-forest-500 to-[#2A4439]">
      <div className="absolute -bottom-10 -right-8 w-40 h-40 rounded-full border-4 border-cream-50/8" />
      <div className="absolute -bottom-3 -right-2 w-24 h-24 rounded-full border-2 border-cream-50/10" />
      <div className="absolute top-3 right-4 text-butter-300 opacity-60">
        <Sparkles size={18} />
      </div>

      <p className="font-hand text-butter-300 text-lg leading-tight">
        ~ kitchen mood today ~
      </p>
      <h3 className="font-serif text-[1.35rem] leading-tight mt-1">
        The vibe right now
      </h3>

      <p className="font-hand text-cream-50 text-[1.45rem] mt-5 leading-snug relative z-10">
        "{mood}"
      </p>

      <div className="mt-6 inline-flex items-center gap-2.5 bg-cream-50/12 backdrop-blur-md border border-cream-50/15 rounded-full pl-1.5 pr-4 py-1.5 relative z-10">
        <span className="h-8 w-8 rounded-full bg-ember-500 grid place-items-center text-cream-50 shrink-0">
          <Play size={11} fill="currentColor" />
        </span>
        <div className="leading-tight">
          <div className="text-[9.5px] uppercase tracking-wider text-cream-50/65">
            now playing
          </div>
          <div className="text-[12.5px] text-cream-50">{track}</div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Cooking consistency heatmap — deterministic from username          */
/* ------------------------------------------------------------------ */
function CookingHeatmap({ username, wide = false }) {
  const seed = simpleHash(username || "default");
  const rand = mulberry32(seed);

  const weeks = wide ? 26 : 16;
  const days = 7;
  const monthsAll = ["Dec", "Jan", "Feb", "Mar", "Apr", "May"];
  const months = wide ? monthsAll : monthsAll.slice(2);

  const grid = [];
  for (let d = 0; d < days; d++) {
    const row = [];
    for (let w = 0; w < weeks; w++) {
      const v = rand();
      let level = 0;
      if (v > 0.88) level = 4;
      else if (v > 0.72) level = 3;
      else if (v > 0.52) level = 2;
      else if (v > 0.3) level = 1;
      row.push(level);
    }
    grid.push(row);
  }

  const colors = [
    "bg-sage-300/25",
    "bg-forest-500/35",
    "bg-forest-500/60",
    "bg-forest-500/80",
    "bg-forest-500",
  ];

  const streak = 8 + (Math.abs(seed) % 40);

  return (
    <div className="bg-cream-50 rounded-[1.5rem] p-6 border border-forest-500/8 shadow-soft">
      <p className="font-hand text-ember-500 text-lg leading-tight">
        ~ cooking consistency ~
      </p>
      <h3 className="font-serif text-[1.25rem] text-forest-700 leading-tight">
        Last few months in the kitchen
      </h3>

      <div className="mt-5 flex justify-between text-[10px] text-forest-500/55 px-0.5">
        {months.map((m) => (
          <span key={m}>{m}</span>
        ))}
      </div>

      <div className="mt-1.5 space-y-1">
        {grid.map((row, ri) => (
          <div key={ri} className="flex gap-1">
            {row.map((level, ci) => (
              <span
                key={ci}
                className={`h-2.5 w-2.5 rounded-[3px] ${colors[level]}`}
              />
            ))}
          </div>
        ))}
      </div>

      <div className="mt-5 flex items-center justify-between text-[11px] text-forest-500/65">
        <span>less</span>
        <div className="flex gap-1">
          {colors.map((c, i) => (
            <span key={i} className={`h-2.5 w-2.5 rounded-[3px] ${c}`} />
          ))}
        </div>
        <span>more</span>
      </div>

      <p className="mt-5 font-hand text-[1.05rem] text-forest-700 inline-flex items-center gap-2">
        Longest streak:
        <span className="text-ember-500">{streak} days</span>
        <Flame size={14} className="text-ember-500" fill="currentColor" />
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Recent activity — mocked feed, deterministic per user              */
/* ------------------------------------------------------------------ */
function RecentActivityCard({ user }) {
  const name = user.username || "this chef";
  const events = [
    {
      icon: Heart,
      color: "bg-ember-500/15 text-ember-500",
      text: (
        <>
          liked <span className="text-forest-700 font-medium">Meera's garlic bread</span>
        </>
      ),
      when: "2h ago",
    },
    {
      icon: BookOpen,
      color: "bg-sage-300/40 text-forest-700",
      text: <>published a new recipe</>,
      when: "Yesterday",
    },
    {
      icon: Star,
      color: "bg-butter-300/40 text-butter-400",
      text: (
        <>
          rated <span className="text-forest-700 font-medium">Pho Bo</span> 5 stars
        </>
      ),
      when: "2 days ago",
    },
    {
      icon: UserPlus,
      color: "bg-forest-500/12 text-forest-700",
      text: (
        <>
          followed <span className="text-forest-700 font-medium">Chef Nikita</span>
        </>
      ),
      when: "3 days ago",
    },
  ];

  return (
    <div className="bg-cream-50 rounded-[1.5rem] p-6 border border-forest-500/8 shadow-soft">
      <p className="font-hand text-ember-500 text-lg leading-tight">
        ~ recent activity ~
      </p>
      <h3 className="font-serif text-[1.25rem] text-forest-700 leading-tight">
        Around the kitchen
      </h3>

      <ul className="mt-5 space-y-4">
        {events.map((e, i) => {
          const Icon = e.icon;
          return (
            <li key={i} className="flex items-start gap-3">
              <span
                className={`h-9 w-9 rounded-full grid place-items-center shrink-0 ${e.color}`}
              >
                <Icon size={13} />
              </span>
              <div className="leading-snug min-w-0 flex-1">
                <p className="text-[12.5px] text-forest-500/85">
                  <span className="font-medium text-forest-700">{name}</span>{" "}
                  {e.text}
                </p>
                <p className="text-[10.5px] text-forest-500/55 mt-0.5">
                  {e.when}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Tiny deterministic PRNG so each username gets a stable heatmap     */
/* ------------------------------------------------------------------ */
function simpleHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h | 0;
}

function mulberry32(a) {
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

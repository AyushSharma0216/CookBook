import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Bell,
  ChevronLeft,
  ChefHat,
  Clock,
  Heart,
  Globe,
  Lock,
  Share2,
  Bookmark,
  BookmarkCheck,
  Sparkles,
  Star,
  MoreHorizontal,
  Trash2,
  Edit3,
  Plus,
} from "lucide-react";
import Logo from "../components/Logo";
import ProfileMenu from "../components/ProfileMenu";
import Footer from "../components/Footer";
import SearchButton from "../components/SearchButton";
import ThemeToggle from "../components/ThemeToggle";
import LoadingPizza from "../components/LoadingPizza";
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

export default function CollectionDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  const [collection, setCollection] = useState(null);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState("");
  const [followInFlight, setFollowInFlight] = useState(false);
  const [busyRemoveId, setBusyRemoveId]     = useState(null);
  const [confirmDelete, setConfirmDelete]   = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    api
      .getCollection(id)
      .then((res) => alive && setCollection(res?.collection || null))
      .catch((err) => {
        if (!alive) return;
        if (err instanceof ApiError && err.status === 404) {
          setError("That collection doesn't exist (or it's private).");
        } else {
          setError(err.message || "Couldn't load this collection.");
        }
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [id]);

  async function handleToggleFollow() {
    if (!user) {
      navigate("/login");
      return;
    }
    if (followInFlight || !collection) return;
    const wasFollowing = !!collection.my_follow;
    setFollowInFlight(true);
    setCollection((c) =>
      c
        ? {
            ...c,
            my_follow: !wasFollowing,
            followers_count: Math.max(0, (c.followers_count || 0) + (wasFollowing ? -1 : 1)),
          }
        : c
    );
    try {
      const res = await api.toggleFollowCollection(collection.id);
      setCollection((c) =>
        c ? { ...c, my_follow: !!res.following, followers_count: res.followers_count } : c
      );
    } catch (err) {
      setCollection((c) =>
        c
          ? {
              ...c,
              my_follow: wasFollowing,
              followers_count: Math.max(0, (c.followers_count || 0) + (wasFollowing ? 1 : -1)),
            }
          : c
      );
      setError(err.message || "Couldn't update follow.");
    } finally {
      setFollowInFlight(false);
    }
  }

  async function handleRemoveRecipe(recipe) {
    if (busyRemoveId) return;
    setBusyRemoveId(recipe.id);
    const prev = collection;
    setCollection((c) =>
      c
        ? {
            ...c,
            recipes: (c.recipes || []).filter((r) => r.id !== recipe.id),
            recipes_count: Math.max(0, (c.recipes_count || 1) - 1),
          }
        : c
    );
    try {
      await api.removeRecipeFromCollection(collection.id, recipe.id);
    } catch (err) {
      setCollection(prev);
      setError(err.message || "Couldn't remove recipe.");
    } finally {
      setBusyRemoveId(null);
    }
  }

  async function handleDelete() {
    if (!collection) return;
    try {
      await api.deleteCollection(collection.id);
      navigate("/collections");
    } catch (err) {
      setError(err.message || "Couldn't delete collection.");
      setConfirmDelete(false);
    }
  }

  const [visibilityInFlight, setVisibilityInFlight] = useState(false);
  async function handleToggleVisibility() {
    if (!collection || visibilityInFlight) return;
    const wasPrivate = collection.visibility === "private";
    const next = wasPrivate ? "public" : "private";
    setVisibilityInFlight(true);
    // Optimistic update — if we're flipping public → private we also
    // strip out the my_follow / followers_count for accuracy (private
    // collections can't be followed).
    setCollection((c) => ({
      ...c,
      visibility: next,
      ...(next === "private"
        ? { my_follow: false, followers_count: 0 }
        : {}),
    }));
    try {
      const res = await api.updateCollection(collection.id, { visibility: next });
      // Server result is authoritative — merge it in.
      if (res?.collection) {
        setCollection((c) => ({
          ...c,
          ...res.collection,
          // Preserve hydrated recipes since update() doesn't return them.
          recipes: c.recipes,
        }));
      }
    } catch (err) {
      setCollection((c) => ({ ...c, visibility: wasPrivate ? "private" : "public" }));
      setError(err.message || "Couldn't change visibility.");
    } finally {
      setVisibilityInFlight(false);
    }
  }

  async function copyShareLink() {
    try {
      await navigator.clipboard?.writeText(window.location.href);
    } catch {
      // no-op
    }
  }

  /* ----- render ----- */
  if (loading) {
    return (
      <div className="min-h-screen bg-cream-100 grid place-items-center">
        <div className="flex flex-col items-center gap-3">
          <LoadingPizza size={64} />
          <p className="text-forest-500/65 font-hand text-lg">
            Pulling the shelf off the wall…
          </p>
        </div>
      </div>
    );
  }

  if (error || !collection) {
    return (
      <div className="min-h-screen bg-cream-100 text-forest-700">
        <CollectionDetailNavbar user={user} signOut={signOut} />
        <main className="mx-auto max-w-2xl px-6 py-24 text-center">
          <h1 className="font-serif text-4xl text-forest-700">
            Collection not found
          </h1>
          <p className="mt-3 text-forest-500/65 text-[14px]">
            {error || "We couldn't find that shelf."}
          </p>
          <Link
            to="/collections"
            className="mt-7 inline-flex items-center gap-2 bg-ember-500 hover:bg-ember-600 text-white px-6 py-2.5 rounded-full text-[13px] font-medium transition-all hover:-translate-y-0.5 shadow-soft"
          >
            <ChevronLeft size={14} /> Browse all collections
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const recipes = collection.recipes || [];

  return (
    <div className="min-h-screen bg-cream-100 text-forest-700">
      <CollectionDetailNavbar user={user} signOut={signOut} />

      {/* HERO */}
      <section className="px-4 sm:px-6 pt-6">
        <div className="mx-auto max-w-7xl">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1 text-[13px] text-forest-500/70 hover:text-forest-700 mb-4 transition-colors"
          >
            <ChevronLeft size={15} /> Back
          </button>

          <CollectionHero
            collection={collection}
            currentUser={user}
            onToggleFollow={handleToggleFollow}
            followInFlight={followInFlight}
            onCopyShare={copyShareLink}
            onDelete={() => setConfirmDelete(true)}
            onToggleVisibility={handleToggleVisibility}
            visibilityInFlight={visibilityInFlight}
          />
        </div>
      </section>

      {/* RECIPES */}
      <section className="px-4 sm:px-6 pt-10 pb-16">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-end justify-between gap-3 mb-5">
            <div>
              <div className="inline-flex items-center gap-1.5 mb-1">
                <ChefHat size={13} className="text-ember-500" />
                <span className="text-[10.5px] uppercase tracking-[0.14em] text-forest-500/65">
                  Recipes in this shelf
                </span>
              </div>
              <h2 className="font-serif text-[1.6rem] text-forest-700 leading-tight">
                {collection.recipes_count || 0} recipe
                {(collection.recipes_count || 0) === 1 ? "" : "s"}
              </h2>
            </div>
            {collection.is_mine && (
              <button
                onClick={() => navigate("/home")}
                className="inline-flex items-center gap-1.5 bg-cream-50 border border-forest-500/15 hover:border-forest-500/30 text-forest-700 px-4 h-9 rounded-full text-[12.5px] font-medium transition-colors"
              >
                <Plus size={13} />
                Add recipes
              </button>
            )}
          </div>

          {recipes.length === 0 ? (
            <div className="bg-cream-50 rounded-[1.75rem] border border-forest-500/8 p-12 text-center">
              <p className="font-hand text-ember-500 text-2xl mb-2">
                ~ empty shelf ~
              </p>
              <h3 className="font-serif text-2xl text-forest-700">
                No recipes here yet.
              </h3>
              <p className="text-forest-500/65 text-[13px] mt-2">
                {collection.is_mine
                  ? "Find a recipe you love and save it to this shelf."
                  : "Check back later — the chef is curating."}
              </p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {recipes.map((r) => (
                <RecipeCard
                  key={r.id}
                  recipe={r}
                  showRemove={collection.is_mine}
                  removing={busyRemoveId === r.id}
                  onRemove={() => handleRemoveRecipe(r)}
                  onOpen={() => navigate(`/recipes/${r.id}`)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <Footer />
      <FabSpeedDial />

      {/* Delete confirm modal */}
      {confirmDelete && (
        <ConfirmModal
          title="Delete this collection?"
          body="This shelf and its arrangement will be removed. The recipes inside stay untouched."
          confirmLabel="Delete"
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Navbar                                                              */
/* ------------------------------------------------------------------ */
function CollectionDetailNavbar({ user, signOut }) {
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
    </motion.header>
  );
}

/* ------------------------------------------------------------------ */
/* Hero — painted forest banner with collage cover                     */
/* ------------------------------------------------------------------ */
function CollectionHero({
  collection: c,
  currentUser,
  onToggleFollow,
  followInFlight,
  onCopyShare,
  onDelete,
  onToggleVisibility,
  visibilityInFlight,
}) {
  const coverSources = (c.recipes || [])
    .map((r) => COVER_FOR_CUISINE[r.cuisine] || FALLBACK_COVER)
    .filter(Boolean);
  while (coverSources.length < 4) coverSources.push(FALLBACK_COVER);
  const thumbs = coverSources.slice(0, 4);

  return (
    <div className="relative overflow-hidden rounded-[2rem] grid lg:grid-cols-[1.05fr_0.95fr] gap-0 bg-gradient-to-br from-forest-700 to-forest-500 text-cream-50">
      {/* Painted noise overlay */}
      <svg className="absolute inset-0 w-full h-full opacity-25 pointer-events-none">
        <filter id="cd-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" />
          <feColorMatrix values="0 0 0 0 0.06  0 0 0 0 0.14  0 0 0 0 0.11  0 0 0 0.55 0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#cd-grain)" />
      </svg>

      <motion.div
        animate={{ y: [0, -8, 0], rotate: [0, 6, 0] }}
        transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
        className="absolute top-6 right-6 w-12 opacity-80 z-10 hidden lg:block"
      >
        <BasilLeaf />
      </motion.div>
      <motion.div
        animate={{ y: [0, 8, 0], rotate: [0, -8, 0] }}
        transition={{ repeat: Infinity, duration: 7, ease: "easeInOut" }}
        className="absolute bottom-6 left-1/2 w-10 opacity-70 z-10 hidden lg:block"
      >
        <Tomato />
      </motion.div>

      {/* LEFT — title + metadata + actions */}
      <div className="relative z-20 p-7 sm:p-10 flex flex-col">
        <div className="flex items-center gap-2 mb-2">
          {c.is_mine ? (
            <VisibilityToggle
              visibility={c.visibility}
              busy={visibilityInFlight}
              onClick={onToggleVisibility}
            />
          ) : c.visibility === "private" ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-forest-700/70 text-cream-50/85 text-[10px] font-medium ring-1 ring-cream-50/20">
              <Lock size={10} />
              Private
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cream-50/12 text-cream-50/85 text-[10px] font-medium ring-1 ring-cream-50/20">
              <Globe size={10} />
              Public
            </span>
          )}
          <Sparkles size={13} className="text-butter-300" />
        </div>

        <p className="font-hand text-butter-300 text-xl leading-tight">
          ~ a curated shelf ~
        </p>
        <h1 className="font-serif text-[2.1rem] sm:text-[2.8rem] leading-[1.05] tracking-tight mt-1">
          {c.title}
        </h1>
        {c.description && (
          <p className="mt-3 text-cream-50/80 text-[14px] leading-relaxed max-w-xl">
            {c.description}
          </p>
        )}

        {/* Creator */}
        {c.creator_username && (
          <Link
            to={`/users/${c.creator_username}`}
            className="mt-5 inline-flex items-center gap-2.5 group w-fit"
          >
            <div className="h-9 w-9 rounded-full overflow-hidden ring-2 ring-cream-50/20 bg-cream-50/10 shrink-0">
              {c.creator_avatar_url ? (
                <img
                  src={c.creator_avatar_url}
                  alt=""
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover pointer-events-none"
                />
              ) : (
                <div className="w-full h-full grid place-items-center text-cream-50/85 font-serif text-sm">
                  {(c.creator_username[0] || "?").toUpperCase()}
                </div>
              )}
            </div>
            <div className="leading-tight">
              <div className="text-[10px] uppercase tracking-wider text-cream-50/60">
                curated by
              </div>
              <div className="text-[13.5px] text-cream-50 group-hover:text-butter-300 transition-colors">
                @{c.creator_username}
              </div>
            </div>
          </Link>
        )}

        {/* Stats */}
        <div className="mt-5 flex items-center gap-x-5 gap-y-2 flex-wrap text-cream-50/85">
          <Stat
            icon={ChefHat}
            value={c.recipes_count || 0}
            label="recipes"
          />
          <Stat
            icon={Heart}
            value={c.followers_count || 0}
            label="followers"
          />
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {c.is_mine ? (
            <>
              <button
                onClick={onDelete}
                className="inline-flex items-center gap-1.5 bg-cream-50/10 hover:bg-ember-500/30 text-cream-50 border border-cream-50/15 px-4 h-10 rounded-full text-[13px] transition-colors"
              >
                <Trash2 size={13} />
                Delete
              </button>
              <button
                onClick={onCopyShare}
                className="inline-flex items-center gap-1.5 bg-cream-50 hover:bg-white text-forest-700 px-4 h-10 rounded-full text-[13px] font-medium transition-all shadow-soft hover:-translate-y-0.5"
              >
                <Share2 size={13} />
                Share
              </button>
            </>
          ) : (
            <>
              {currentUser && (
                <button
                  onClick={onToggleFollow}
                  disabled={followInFlight}
                  className={`inline-flex items-center gap-1.5 px-5 h-10 rounded-full text-[13px] font-medium transition-all shadow-soft hover:-translate-y-0.5 ${
                    c.my_follow
                      ? "bg-cream-50 text-forest-700 hover:bg-white"
                      : "bg-ember-500 hover:bg-ember-600 text-white"
                  }`}
                >
                  {c.my_follow ? (
                    <>
                      <BookmarkCheck size={13} />
                      Following
                    </>
                  ) : (
                    <>
                      <Bookmark size={13} />
                      Follow shelf
                    </>
                  )}
                </button>
              )}
              <button
                onClick={onCopyShare}
                className="inline-flex items-center gap-1.5 bg-cream-50/10 hover:bg-cream-50/20 text-cream-50 border border-cream-50/15 px-4 h-10 rounded-full text-[13px] transition-colors"
              >
                <Share2 size={13} />
                Share
              </button>
            </>
          )}
        </div>
      </div>

      {/* RIGHT — cover collage */}
      <div className="relative min-h-[260px] lg:min-h-[420px] bg-cream-200">
        {c.cover_image ? (
          <img
            src={c.cover_image}
            alt=""
            draggable={false}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />
        ) : (
          <div className="absolute inset-0 grid grid-cols-2 gap-0.5">
            {thumbs.map((src, i) => (
              <div key={i} className="overflow-hidden">
                <img
                  src={src}
                  alt=""
                  draggable={false}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-forest-700/65 via-forest-700/15 to-transparent lg:bg-gradient-to-b lg:from-transparent lg:via-transparent lg:to-forest-700/15 pointer-events-none" />
      </div>
    </div>
  );
}

/**
 * Owner-only pill that doubles as a visibility toggle.
 * Click → flips public/private via api.updateCollection().
 */
function VisibilityToggle({ visibility, busy, onClick }) {
  const isPrivate = visibility === "private";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      title={isPrivate ? "Click to make public" : "Click to make private"}
      className={`group inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-medium ring-1 transition-all hover:-translate-y-0.5 ${
        isPrivate
          ? "bg-forest-700/70 text-cream-50/90 ring-cream-50/20 hover:bg-forest-700/90"
          : "bg-cream-50/12 text-cream-50/90 ring-cream-50/20 hover:bg-cream-50/20"
      } ${busy ? "opacity-60 cursor-wait" : ""}`}
    >
      {isPrivate ? <Lock size={10} /> : <Globe size={10} />}
      <span>{isPrivate ? "Private" : "Public"}</span>
      <span className="ml-0.5 text-cream-50/55 group-hover:text-cream-50/85 transition-colors">
        ·
      </span>
      <span className="text-cream-50/55 group-hover:text-butter-300 transition-colors normal-case tracking-normal">
        {busy
          ? "saving…"
          : isPrivate
          ? "make public"
          : "make private"}
      </span>
    </button>
  );
}

function Stat({ icon: Icon, value, label }) {
  return (
    <div className="flex items-center gap-2 leading-tight">
      <span className="h-8 w-8 rounded-xl bg-cream-50/10 grid place-items-center text-butter-300">
        <Icon size={13} />
      </span>
      <div>
        <div className="font-serif text-[1.25rem] text-cream-50">{value}</div>
        <div className="text-[10.5px] text-cream-50/60 uppercase tracking-wider">
          {label}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Recipe card                                                         */
/* ------------------------------------------------------------------ */
function RecipeCard({ recipe, showRemove, removing, onRemove, onOpen }) {
  const cover = pickRecipeCover(recipe, COVER_FOR_CUISINE, FALLBACK_COVER);
  const rating =
    recipe.ratings_count > 0
      ? Number(recipe.average_rating || 0).toFixed(1)
      : null;
  return (
    <motion.article
      whileHover={{ y: -4 }}
      className="rounded-2xl overflow-hidden bg-cream-50 border border-forest-500/8 shadow-soft hover:shadow-card transition-shadow flex flex-col group cursor-pointer"
      onClick={onOpen}
    >
      <div className="relative aspect-[16/10] bg-cream-200 overflow-hidden">
        <img
          src={cover}
          alt={recipe.title}
          draggable={false}
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none transition-transform duration-500 group-hover:scale-[1.03]"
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
        {showRemove && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
            disabled={removing}
            aria-label="Remove from collection"
            className="absolute top-2.5 right-2.5 h-8 w-8 grid place-items-center rounded-full bg-cream-50/95 hover:bg-ember-500 text-forest-700 hover:text-cream-50 transition-colors shadow-soft disabled:opacity-60"
          >
            <Trash2 size={13} />
          </button>
        )}
      </div>
      <div className="px-4 pt-3.5 pb-4 flex-1 flex flex-col">
        <h4 className="font-serif text-[1.1rem] text-forest-700 leading-tight">
          {recipe.title}
        </h4>
        {recipe.author_username && (
          <p className="text-[11.5px] text-forest-500/65 mt-0.5">
            by{" "}
            <span className="text-forest-500/85">@{recipe.author_username}</span>
          </p>
        )}
        <div className="mt-1.5 text-[11.5px] text-forest-500/65 inline-flex items-center gap-2">
          {recipe.cook_time && (
            <span className="inline-flex items-center gap-1">
              <Clock size={11} />
              {recipe.cook_time}
            </span>
          )}
        </div>
        <div className="mt-auto pt-3 flex items-center gap-3 text-[11.5px] text-forest-500/70">
          <span className="inline-flex items-center gap-1">
            <Heart size={12} className="text-ember-500" fill="currentColor" />
            <span className="text-forest-700 font-medium">
              {recipe.likes_count || 0}
            </span>
          </span>
          {rating && (
            <span className="inline-flex items-center gap-1">
              <Star
                size={11}
                className="text-butter-400"
                fill="currentColor"
              />
              <span className="text-forest-700 font-medium">{rating}</span>
            </span>
          )}
        </div>
      </div>
    </motion.article>
  );
}

/* ------------------------------------------------------------------ */
/* Confirm modal — delete                                              */
/* ------------------------------------------------------------------ */
function ConfirmModal({ title, body, confirmLabel, onConfirm, onCancel }) {
  return (
    <div
      className="fixed inset-0 z-[90] bg-forest-700/45 backdrop-blur-[6px] grid place-items-center px-4"
      onClick={onCancel}
    >
      <motion.div
        initial={{ opacity: 0, y: -12, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="w-full max-w-sm bg-cream-50 rounded-[1.5rem] border border-forest-500/10 shadow-float p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-serif text-[1.3rem] text-forest-700 leading-tight">
          {title}
        </h3>
        <p className="text-[13px] text-forest-500/75 mt-2 leading-relaxed">
          {body}
        </p>
        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            onClick={onCancel}
            className="px-4 h-10 rounded-full text-[13px] text-forest-500/75 hover:bg-cream-100 hover:text-forest-700 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="px-5 h-10 rounded-full text-[13px] font-medium bg-ember-500 hover:bg-ember-600 text-white shadow-soft transition-all hover:-translate-y-0.5"
          >
            {confirmLabel}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

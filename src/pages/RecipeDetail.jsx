import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ChevronLeft,
  Users,
  Clock,
  ChefHat,
  Heart,
  Bookmark,
  Share2,
  Flag,
  Edit3,
  Play,
  Leaf,
  AlertTriangle,
  Sparkles,
  Search,
  Bell,
  Star,
  MessageCircle,
  Image as ImageIcon,
  X,
} from "lucide-react";
import UserAvatar from "../components/UserAvatar";
import Logo from "../components/Logo";
import ProfileMenu from "../components/ProfileMenu";
import Footer from "../components/Footer";
import SearchButton from "../components/SearchButton";
import ThemeToggle from "../components/ThemeToggle";
import FabSpeedDial from "../components/FabSpeedDial";
import SaveToCollectionModal from "../components/SaveToCollectionModal";
import ReportRecipeModal from "../components/ReportRecipeModal";
import RecipePhotoSlider from "../components/RecipePhotoSlider";
import { BasilLeaf, Tomato } from "../components/FoodIllustrations";
import LoadingPizza from "../components/LoadingPizza";
import { useAuth } from "../lib/auth";
import { api, ApiError } from "../lib/api";
import { parseStepForTimes, startTimer } from "../lib/timerUtils";
import { Timer as TimerIcon } from "lucide-react";

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

const cuisineFallback = {
  Indian:
    "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=1200&q=80",
  Italian:
    "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=1200&q=80",
  Mexican:
    "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=1200&q=80",
  Chinese:
    "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=1200&q=80",
  Japanese:
    "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=1200&q=80",
  Thai:
    "https://images.unsplash.com/photo-1559314809-0d155014e29e?auto=format&fit=crop&w=1200&q=80",
  Mediterranean:
    "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=1200&q=80",
  American:
    "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1200&q=80",
  French:
    "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=1200&q=80",
};

const heroFor = (recipe) =>
  cuisineFallback[recipe?.cuisine] ||
  "https://images.unsplash.com/photo-1547308283-b941a015cd5e?auto=format&fit=crop&w=1200&q=80";

/**
 * Reorder a photo array so the user's selected cover comes first.
 * Falls back to the original array if `coverIdx` is out of bounds.
 */
function orderByCover(photos, coverIdx) {
  if (!Array.isArray(photos) || photos.length <= 1) return photos || [];
  const idx = Math.max(0, Math.min(coverIdx ?? 0, photos.length - 1));
  if (idx === 0) return photos;
  return [photos[idx], ...photos.slice(0, idx), ...photos.slice(idx + 1)];
}

function getYouTubeEmbed(url) {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) {
      return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    }
    if (u.hostname.includes("youtube.com")) {
      const id = u.searchParams.get("v");
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
  } catch {
    /* ignore */
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* PAGE                                                                */
/* ------------------------------------------------------------------ */

export default function RecipeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  const [recipe, setRecipe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [saved, setSaved] = useState(false);
  const [savingInFlight, setSavingInFlight] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [likingInFlight, setLikingInFlight] = useState(false);
  const [servings, setServings] = useState(2);
  const [checked, setChecked] = useState({});
  const [stepDone, setStepDone] = useState({});
  // Steps that should briefly shake red because the user tried to
  // skip ahead. Keyed by step id; values are timestamps so we can
  // detect overlap (re-triggering during an in-flight shake).
  const [shakeSteps, setShakeSteps] = useState({});
  const [myRating, setMyRating] = useState(null);
  const [averageRating, setAverageRating] = useState(0);
  const [ratingsCount, setRatingsCount] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [ratingInFlight, setRatingInFlight] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    api
      .getRecipe(id)
      .then((data) => {
        if (!alive) return;
        const r = data.recipe;
        setRecipe(r);
        setServings(r?.servings || 2);
        setLiked(!!r?.my_like);
        setLikesCount(Number(r?.likes_count) || 0);
        setMyRating(r?.my_rating || null);
        setAverageRating(Number(r?.average_rating) || 0);
        setRatingsCount(Number(r?.ratings_count) || 0);
      })
      .catch((err) => {
        if (!alive) return;
        if (err instanceof ApiError && err.status === 404) {
          setError("That recipe doesn't exist (anymore).");
        } else {
          setError(err.message || "Couldn't load the recipe.");
        }
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [id]);

  // Hydrate the "saved" state from /api/auth/me when the user is signed in
  useEffect(() => {
    let alive = true;
    api
      .me()
      .then((data) => {
        if (!alive) return;
        const ids = data.saved_recipe_ids || [];
        setSaved(ids.includes(id));
      })
      .catch(() => {
        /* not signed in — saving is disabled by the click handler below */
      });
    return () => {
      alive = false;
    };
  }, [id]);

  const handleToggleSave = async () => {
    if (savingInFlight) return;
    setSavingInFlight(true);
    setSaved((s) => !s);
    try {
      const res = await api.toggleSave(id);
      setSaved(res.saved);
    } catch (err) {
      setSaved((s) => !s);
      if (err instanceof ApiError && err.status === 401) {
        navigate("/login");
      }
    } finally {
      setSavingInFlight(false);
    }
  };

  /**
   * Sequential step completion. The user can:
   *   1. Tick the next expected step (frontier)
   *   2. Un-tick the last completed step (walking backward)
   * Anything else — like tapping step 5 when steps 2 and 3 are still
   * unticked — is rejected. The skipped steps shake-and-flash red for
   * ~600ms and (on supported devices) the phone vibrates briefly.
   */
  function handleStepClick(i, stepsLength) {
    const id = `step-${i}`;
    const isDone = !!stepDone[id];

    // Find the frontier = the first uncompleted step's index.
    let frontier = 0;
    while (frontier < stepsLength && stepDone[`step-${frontier}`]) {
      frontier += 1;
    }

    // Allowed: ticking the next expected step, or un-ticking the most
    // recently completed step (going backward to undo).
    if (i === frontier) {
      setStepDone((s) => ({ ...s, [id]: true }));
      return;
    }
    if (isDone && i === frontier - 1) {
      setStepDone((s) => ({ ...s, [id]: false }));
      return;
    }

    // Rejected — shake the missed steps + haptic feedback.
    const missed = {};
    const stamp = Date.now();
    // If user tapped a future step → shake every uncompleted step
    // between the frontier and the clicked one (inclusive of frontier,
    // exclusive of the clicked one).
    // If user tapped a past completed step that ISN'T the most recent
    // one → shake the steps between it and the frontier so they know
    // they have to undo in order.
    const lo = Math.min(i, frontier);
    const hi = Math.max(i, frontier - 1);
    for (let k = lo; k <= hi; k += 1) {
      const mid = `step-${k}`;
      if (mid !== id && !stepDone[mid]) missed[mid] = stamp;
      else if (mid !== id && stepDone[mid] && k >= i) missed[mid] = stamp;
    }
    if (Object.keys(missed).length === 0) {
      // Fallback: at least shake the clicked target so the user gets
      // some feedback even if the math above came up empty.
      missed[id] = stamp;
    }
    setShakeSteps((prev) => ({ ...prev, ...missed }));

    // Haptic on mobile.
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate([35, 30, 35]);
    }

    // Clear the shake state after the animation finishes.
    setTimeout(() => {
      setShakeSteps((prev) => {
        const next = { ...prev };
        for (const k in missed) {
          if (next[k] === missed[k]) delete next[k];
        }
        return next;
      });
    }, 650);
  }

  const handleToggleLike = async () => {
    if (likingInFlight) return;
    setLikingInFlight(true);
    // optimistic
    setLiked((l) => !l);
    setLikesCount((c) => c + (liked ? -1 : 1));
    try {
      const res = await api.toggleLike(id);
      setLiked(res.liked);
      setLikesCount(res.likes_count);
    } catch (err) {
      // revert
      setLiked((l) => !l);
      setLikesCount((c) => c + (liked ? 1 : -1));
      if (err instanceof ApiError && err.status === 401) {
        navigate("/login");
      }
    } finally {
      setLikingInFlight(false);
    }
  };

  const handleRate = async (score) => {
    if (ratingInFlight) return;
    setRatingInFlight(true);
    const previous = myRating;
    setMyRating(score);
    try {
      const res = await api.rateRecipe(id, score);
      setMyRating(res.my_rating);
      setAverageRating(res.average_rating);
      setRatingsCount(res.ratings_count);
    } catch (err) {
      setMyRating(previous);
      if (err instanceof ApiError && err.status === 401) {
        navigate("/login");
      }
    } finally {
      setRatingInFlight(false);
    }
  };

  // Loading + error states
  if (loading) {
    return (
      <div className="min-h-screen bg-cream-100 grid place-items-center">
        <div className="flex flex-col items-center gap-4">
          <LoadingPizza size={72} />
          <p className="text-forest-500/65 text-lg font-hand">
            Plating up the recipe…
          </p>
        </div>
      </div>
    );
  }

  if (error || !recipe) {
    return (
      <div className="min-h-screen bg-cream-100 text-forest-700">
        <SimpleNavbar user={user} signOut={signOut} />
        <main className="mx-auto max-w-2xl px-6 py-24 text-center">
          <h1 className="font-serif text-4xl text-forest-700">
            Nothing on this plate.
          </h1>
          <p className="mt-3 text-forest-500/65 text-[14px]">
            {error || "We couldn't find that recipe."}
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

  // Derived values
  const totalTime = recipe.cook_time || "—";
  const ingredients = Array.isArray(recipe.ingredients) ? recipe.ingredients : [];
  const steps = Array.isArray(recipe.steps) ? recipe.steps : [];
  const videoUrls = Array.isArray(recipe.video_urls) ? recipe.video_urls : [];
  const uploadedVideos = Array.isArray(recipe.videos) ? recipe.videos : [];
  const hasAnyVideo = uploadedVideos.length > 0 || videoUrls.length > 0;
  const tags = Array.isArray(recipe.tags) ? recipe.tags : [];
  const dietary = Array.isArray(recipe.dietary) ? recipe.dietary : [];
  const allergens = Array.isArray(recipe.allergens) ? recipe.allergens : [];

  // Scale ingredients with the servings stepper
  const baseServings = recipe.servings || 1;
  const scale = servings / baseServings;
  const scaleQty = (qty) => {
    const n = parseFloat(qty);
    if (Number.isNaN(n)) return qty;
    const v = +(n * scale).toFixed(2);
    return Number.isInteger(v) ? v : v.toFixed(2).replace(/\.?0+$/, "");
  };

  const authorInitial = (recipe.author_username?.[0] || "?").toUpperCase();

  return (
    <div className="min-h-screen bg-cream-100 text-forest-700">
      <SimpleNavbar user={user} signOut={signOut} />

      {/* HERO */}
      <section className="relative px-4 sm:px-6 pt-6">
        <div className="mx-auto max-w-7xl">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1 text-[13px] text-forest-500/70 hover:text-forest-700 mb-4 transition-colors"
          >
            <ChevronLeft size={15} /> Back
          </button>

          <div className="relative bg-cream-50 rounded-[2rem] border border-forest-500/8 shadow-soft overflow-hidden">
            {/* Cover slider — auto-fades through every uploaded photo
                so the user gets a cinematic walk-through, or falls back
                to the cuisine cover for recipes without uploads. */}
            <div className="relative aspect-[16/8] sm:aspect-[16/7] bg-cream-200 overflow-hidden">
              <RecipePhotoSlider
                photos={
                  Array.isArray(recipe.photos) && recipe.photos.length > 0
                    ? // Honor the user's cover index by starting from it.
                      orderByCover(recipe.photos, recipe.cover_index)
                    : []
                }
                fallback={heroFor(recipe)}
                alt={recipe.title}
                autoplay
                intervalMs={3000}
                className="absolute inset-0"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/0 to-black/15 pointer-events-none" />

              {/* tag chips top-left */}
              <div className="absolute top-4 left-4 flex flex-wrap gap-1.5">
                {recipe.cuisine && (
                  <span className="inline-flex px-2.5 py-1 rounded-full text-[11px] font-medium bg-cream-50/95 text-forest-700 shadow-soft backdrop-blur-sm">
                    {recipe.cuisine}
                  </span>
                )}
                {recipe.category && (
                  <span className="inline-flex px-2.5 py-1 rounded-full text-[11px] font-medium bg-forest-700/80 text-cream-50 shadow-soft backdrop-blur-sm">
                    {recipe.category}
                  </span>
                )}
                {recipe.difficulty && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-cream-50/95 text-forest-700 shadow-soft backdrop-blur-sm">
                    <ChefHat size={11} /> {recipe.difficulty}
                  </span>
                )}
              </div>

              {/* floating basil/tomato decorations */}
              <motion.div
                animate={{ y: [0, -6, 0], rotate: [0, 8, 0] }}
                transition={{ repeat: Infinity, duration: 7, ease: "easeInOut" }}
                className="absolute bottom-6 right-10 w-12 sm:w-14 opacity-90 hidden sm:block"
              >
                <BasilLeaf />
              </motion.div>
              <motion.div
                animate={{ y: [0, 8, 0], rotate: [0, -10, 0] }}
                transition={{ repeat: Infinity, duration: 8, ease: "easeInOut" }}
                className="absolute bottom-10 right-28 w-10 sm:w-12 opacity-90 hidden sm:block"
              >
                <Tomato />
              </motion.div>
            </div>

            {/* Title + meta strip */}
            <div className="px-6 sm:px-10 py-7 sm:py-9 border-b border-forest-500/8">
              <div className="flex flex-col lg:flex-row lg:items-end gap-5 justify-between">
                <div className="min-w-0 flex-1">
                  <h1 className="font-serif text-3xl sm:text-[2.6rem] text-forest-700 leading-tight">
                    {recipe.title}
                  </h1>
                  {recipe.description && (
                    <p className="mt-3 text-forest-500/75 text-[14px] leading-relaxed max-w-2xl">
                      {recipe.description}
                    </p>
                  )}

                  {/* Author + meta */}
                  <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 text-[13px] text-forest-500/75">
                    {recipe.author_username ? (
                      <Link
                        to={`/users/${encodeURIComponent(recipe.author_username)}`}
                        className="flex items-center gap-2 group"
                      >
                        <div className="h-8 w-8 rounded-full overflow-hidden shrink-0 ring-2 ring-cream-100 group-hover:ring-ember-400 transition-all">
                          {recipe.author_avatar_url ? (
                            <img
                              src={recipe.author_avatar_url}
                              alt={recipe.author_username}
                              draggable={false}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover pointer-events-none"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-ember-400 to-forest-500 grid place-items-center text-cream-50 text-[12px] font-semibold">
                              {authorInitial}
                            </div>
                          )}
                        </div>
                        <span className="text-forest-700 group-hover:text-ember-500 transition-colors">
                          by{" "}
                          <span className="font-medium underline-offset-2 group-hover:underline">
                            {recipe.author_username}
                          </span>
                        </span>
                      </Link>
                    ) : (
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-full bg-gradient-to-br from-ember-400 to-forest-500 grid place-items-center text-cream-50 text-[12px] font-semibold ring-2 ring-cream-100">
                          ?
                        </div>
                        <span className="text-forest-700">by Anonymous</span>
                      </div>
                    )}
                    <span className="inline-flex items-center gap-1.5">
                      <Clock size={13} /> {totalTime}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users size={13} /> {recipe.servings || 1} servings
                    </span>
                    {recipe.difficulty && (
                      <span className="inline-flex items-center gap-1.5">
                        <ChefHat size={13} /> {recipe.difficulty}
                      </span>
                    )}
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={handleToggleLike}
                    aria-label={liked ? "Unlike" : "Like"}
                    title={liked ? "Unlike" : "Like"}
                    className={`inline-flex items-center gap-1.5 h-10 px-3.5 rounded-full border transition-all ${
                      liked
                        ? "bg-ember-500 border-ember-500 text-cream-50 shadow-soft"
                        : "bg-cream-50 border-forest-500/15 text-forest-700 hover:border-forest-500/30 hover:-translate-y-0.5"
                    }`}
                  >
                    <Heart
                      size={15}
                      fill={liked ? "currentColor" : "none"}
                    />
                    <span className="text-[12.5px] font-medium tabular-nums">
                      {likesCount}
                    </span>
                  </button>
                  <IconAction
                    label={saved ? "Saved" : "Save"}
                    icon={Bookmark}
                    active={saved}
                    onClick={() => {
                      if (!user) {
                        navigate("/login");
                        return;
                      }
                      setSaveModalOpen(true);
                    }}
                  />
                  {/* Owner-only Edit button. Comparing by username
                      sidesteps the ObjectId/_id serialisation quirks
                      between MongoDB and the auth /me payload. */}
                  {user?.username &&
                    recipe?.author_username &&
                    user.username === recipe.author_username && (
                      <IconAction
                        label="Edit"
                        icon={Edit3}
                        onClick={() => navigate(`/recipes/${id}/edit`)}
                      />
                    )}
                  <IconAction
                    label={copied ? "Copied!" : "Share"}
                    icon={Share2}
                    onClick={() => {
                      const url = window.location.href;
                      navigator.clipboard.writeText(url).then(() => {
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      });
                    }}
                  />
                  <button
                    onClick={() => {
                      if (!user) {
                        navigate("/login");
                        return;
                      }
                      setReportOpen(true);
                    }}
                    aria-label="Report"
                    title="Report"
                    className="relative h-10 w-10 rounded-full grid place-items-center transition-all border bg-cream-50 border-forest-500/15 text-forest-700 hover:border-red-400/50 hover:text-red-500 hover:-translate-y-0.5"
                  >
                    <Flag size={15} />
                  </button>
                </div>
              </div>

              {/* tag + dietary + allergen pills */}
              {(tags.length || dietary.length || allergens.length) > 0 && (
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex px-2.5 py-1 rounded-full text-[11px] bg-forest-500 text-cream-50"
                    >
                      #{t}
                    </span>
                  ))}
                  {dietary.map((d) => (
                    <span
                      key={d}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] bg-sage-200 text-forest-700"
                    >
                      <Leaf size={10} className="text-forest-600" /> {d}
                    </span>
                  ))}
                  {allergens.length > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] bg-ember-500/12 border border-ember-500/30 text-ember-600">
                      <AlertTriangle size={10} /> Contains {allergens.join(", ")}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* BODY: ingredients (left) + steps (right) */}
            <div className="grid lg:grid-cols-[360px_1fr] gap-8 px-6 sm:px-10 py-8">
              {/* INGREDIENTS */}
              <aside className="lg:sticky lg:top-24 lg:self-start">
                <div className="bg-cream-100 rounded-[1.5rem] p-6 border border-forest-500/8">
                  <div className="flex items-end justify-between mb-4">
                    <h2 className="font-serif text-[1.45rem] text-forest-700">
                      Ingredients
                    </h2>
                    <Stepper
                      value={servings}
                      onChange={(v) => setServings(Math.max(1, v))}
                    />
                  </div>

                  {scale !== 1 && (
                    <p className="text-[11.5px] text-forest-500/60 mb-3">
                      Scaled from {baseServings} →{" "}
                      <span className="text-ember-500 font-medium">
                        {servings} servings
                      </span>
                    </p>
                  )}

                  {ingredients.length === 0 ? (
                    <p className="text-[13px] text-forest-500/60 italic">
                      No ingredients listed yet.
                    </p>
                  ) : (
                    <ul className="space-y-1">
                      {ingredients.map((row, i) => {
                        const id = `ing-${i}`;
                        const isChecked = !!checked[id];
                        return (
                          <li key={i}>
                            <label
                              className={`flex items-start gap-3 py-2 px-1 cursor-pointer text-[14px] transition-colors ${
                                isChecked
                                  ? "text-forest-500/50 line-through"
                                  : "text-forest-700"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() =>
                                  setChecked((c) => ({ ...c, [id]: !c[id] }))
                                }
                                className="sr-only"
                              />
                              <span
                                className={`mt-0.5 h-4 w-4 rounded-md grid place-items-center border-2 transition-all shrink-0 ${
                                  isChecked
                                    ? "bg-ember-500 border-ember-500"
                                    : "border-forest-500/25"
                                }`}
                              >
                                {isChecked && (
                                  <svg
                                    width="10"
                                    height="10"
                                    viewBox="0 0 12 12"
                                    fill="none"
                                  >
                                    <path
                                      d="M2 6.5L4.5 9L10 3.5"
                                      stroke="white"
                                      strokeWidth="2"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                    />
                                  </svg>
                                )}
                              </span>
                              <span className="flex-1">
                                <span className="font-medium text-forest-700">
                                  {scaleQty(row.qty)}
                                </span>{" "}
                                {row.unit && (
                                  <span className="text-forest-500/70">
                                    {row.unit}
                                  </span>
                                )}{" "}
                                {row.name}
                              </span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  <button className="mt-5 w-full inline-flex items-center justify-center gap-2 bg-ember-500 hover:bg-ember-600 text-white py-2.5 rounded-full text-[13px] font-medium transition-all hover:-translate-y-0.5 shadow-soft">
                    <Sparkles size={13} /> Add to grocery list
                  </button>
                </div>

                {/* video block (sticky alongside) — uploaded clips first,
                    then external/YouTube URLs */}
                {hasAnyVideo && (
                  <div className="mt-5 bg-cream-100 rounded-[1.5rem] p-5 border border-forest-500/8">
                    <h3 className="font-serif text-[1.15rem] text-forest-700 mb-3 inline-flex items-center gap-2">
                      <Play size={14} className="text-ember-500" /> Watch the cook
                    </h3>
                    <div className="space-y-3">
                      {/* User-uploaded clips render with the native HTML5
                          player so they have controls + scrubbing + a
                          poster (the recipe's cover photo if available). */}
                      {uploadedVideos.map((src, i) => (
                        <div
                          key={`v-${i}`}
                          className="relative aspect-video rounded-2xl overflow-hidden bg-forest-700"
                        >
                          <video
                            src={src}
                            controls
                            playsInline
                            preload="metadata"
                            poster={
                              Array.isArray(recipe.photos) &&
                              recipe.photos.length > 0
                                ? recipe.photos[
                                    Math.max(
                                      0,
                                      Math.min(
                                        recipe.cover_index ?? 0,
                                        recipe.photos.length - 1
                                      )
                                    )
                                  ]
                                : undefined
                            }
                            className="absolute inset-0 w-full h-full object-cover bg-forest-700"
                          />
                        </div>
                      ))}

                      {videoUrls.map((url, i) => {
                        const embed = getYouTubeEmbed(url);
                        return embed ? (
                          <div
                            key={`u-${i}`}
                            className="relative aspect-video rounded-2xl overflow-hidden bg-forest-700"
                          >
                            <iframe
                              src={embed}
                              title={`Recipe video ${i + 1}`}
                              allow="accelerometer; clipboard-write; encrypted-media; picture-in-picture"
                              allowFullScreen
                              className="absolute inset-0 w-full h-full"
                            />
                          </div>
                        ) : (
                          <a
                            key={`u-${i}`}
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-3 bg-cream-50 hover:bg-white rounded-2xl px-4 py-3 border border-forest-500/10 hover:border-forest-500/25 transition-all"
                          >
                            <span className="h-9 w-9 rounded-full bg-ember-500 text-cream-50 grid place-items-center shrink-0">
                              <Play size={13} className="ml-0.5" fill="currentColor" />
                            </span>
                            <span className="text-[12.5px] text-forest-700 truncate">
                              {url}
                            </span>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}
              </aside>

              {/* STEPS + EXTRAS */}
              <div className="min-w-0 space-y-8">
                {/* cook time pill */}
                <div className="flex flex-wrap gap-3">
                  <TimePill
                    icon={Clock}
                    label="Cook time"
                    value={recipe.cook_time || "—"}
                    accent
                  />
                  {recipe.servings && (
                    <TimePill
                      icon={Users}
                      label="Serves"
                      value={`${recipe.servings} ${recipe.servings === 1 ? "person" : "people"}`}
                    />
                  )}
                  {recipe.difficulty && (
                    <TimePill
                      icon={ChefHat}
                      label="Difficulty"
                      value={recipe.difficulty}
                    />
                  )}
                </div>

                {/* Rate this recipe */}
                <div className="bg-cream-100 rounded-2xl px-5 py-4 border border-forest-500/8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <p className="text-[12px] uppercase tracking-wider text-forest-500/65">
                      Tried it?
                    </p>
                    <p className="font-serif text-[1.15rem] text-forest-700 leading-tight mt-0.5">
                      {myRating
                        ? "Your rating"
                        : "Rate this recipe"}
                    </p>
                    {ratingsCount > 0 && (
                      <p className="text-[11.5px] text-forest-500/65 mt-1">
                        <span className="font-semibold text-forest-700">
                          {averageRating.toFixed(1)}
                        </span>{" "}
                        ★ average · {ratingsCount}{" "}
                        {ratingsCount === 1 ? "vote" : "votes"}
                      </p>
                    )}
                  </div>

                  <div
                    className="flex items-center gap-1"
                    onMouseLeave={() => setHoverRating(0)}
                  >
                    {[1, 2, 3, 4, 5].map((n) => {
                      const filled = (hoverRating || myRating || 0) >= n;
                      return (
                        <button
                          key={n}
                          type="button"
                          onMouseEnter={() => setHoverRating(n)}
                          onClick={() => handleRate(n)}
                          disabled={ratingInFlight}
                          aria-label={`Rate ${n} star${n === 1 ? "" : "s"}`}
                          className="p-1 transition-transform hover:scale-110 disabled:cursor-not-allowed"
                        >
                          <Star
                            size={22}
                            className={
                              filled
                                ? "text-butter-400"
                                : "text-forest-500/25"
                            }
                            fill={filled ? "currentColor" : "none"}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Steps */}
                <section>
                  <h2 className="font-serif text-2xl sm:text-[1.7rem] text-forest-700 mb-5">
                    Let's <span className="italic text-ember-500">cook</span> it
                  </h2>

                  {steps.length === 0 ? (
                    <p className="text-[13px] text-forest-500/60 italic">
                      No steps listed yet.
                    </p>
                  ) : (
                    <ol className="space-y-4">
                      {steps.map((step, i) => {
                        const id = `step-${i}`;
                        const done = !!stepDone[id];
                        const shaking = !!shakeSteps[id];
                        return (
                          <li key={i}>
                            <button
                              onClick={() => handleStepClick(i, steps.length)}
                              className={`w-full text-left flex items-start gap-4 border rounded-2xl p-4 sm:p-5 transition-colors ${
                                shaking
                                  ? "bg-ember-500/15 border-ember-500/55 step-shake"
                                  : done
                                  ? "bg-cream-100 hover:bg-cream-50 border-forest-500/30 opacity-70"
                                  : "bg-cream-100 hover:bg-cream-50 border-forest-500/8 hover:border-forest-500/20"
                              }`}
                            >
                              <span
                                className={`h-9 w-9 rounded-full grid place-items-center text-[14px] font-semibold shrink-0 transition-colors ${
                                  shaking
                                    ? "bg-ember-500 text-cream-50"
                                    : done
                                    ? "bg-forest-500 text-cream-50"
                                    : "bg-ember-500/15 text-ember-500"
                                }`}
                              >
                                {done && !shaking ? (
                                  <svg
                                    width="14"
                                    height="14"
                                    viewBox="0 0 12 12"
                                    fill="none"
                                  >
                                    <path
                                      d="M2 6.5L4.5 9L10 3.5"
                                      stroke="currentColor"
                                      strokeWidth="2"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                    />
                                  </svg>
                                ) : (
                                  i + 1
                                )}
                              </span>
                              <p
                                className={`text-[14.5px] leading-relaxed flex-1 transition-colors ${
                                  shaking
                                    ? "text-ember-600 font-medium"
                                    : done
                                    ? "text-forest-500/60 line-through"
                                    : "text-forest-700"
                                }`}
                              >
                                <StepText
                                  text={step}
                                  recipeTitle={recipe.title}
                                  recipeId={id}
                                  stepNumber={i + 1}
                                />
                              </p>
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </section>

                {/* Comments — text + optional photo, persisted per-recipe in localStorage */}
                <RecipeComments recipeId={id} user={user} />

              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="h-16" />
      <Footer />

      {/* Floating "+" speed dial — Recipe / Post / Story */}
      <FabSpeedDial />

      {/* Save-to-collection sheet — opens from the bookmark button */}
      <SaveToCollectionModal
        open={saveModalOpen}
        recipe={recipe ? { id, title: recipe.title } : null}
        initiallySaved={saved}
        onClose={() => setSaveModalOpen(false)}
        onChange={(evt) => {
          if (evt.kind === "quick-save") setSaved(evt.saved);
        }}
      />

      {/* Report recipe modal */}
      <ReportRecipeModal
        open={reportOpen}
        recipe={recipe ? {
          id: recipe.id || id,
          title: recipe.title || "Recipe",
          author_username: recipe.author_username || recipe.author,
          author: recipe.author,
          photos: recipe.photos,
          cover_index: recipe.cover_index,
          cuisine: recipe.cuisine,
          image: recipe.image,
        } : null}
        onClose={() => setReportOpen(false)}
      />

      {/* Copied toast */}
      {copied && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-forest-700 text-cream-50 px-5 py-2.5 rounded-full text-[13px] font-medium shadow-lg"
        >
          Link copied to clipboard ✓
        </motion.div>
      )}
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

function IconAction({ icon: Icon, label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`relative h-10 w-10 rounded-full grid place-items-center transition-all border ${
        active
          ? "bg-ember-500 border-ember-500 text-cream-50 shadow-soft"
          : "bg-cream-50 border-forest-500/15 text-forest-700 hover:border-forest-500/30 hover:-translate-y-0.5"
      }`}
    >
      <Icon
        size={15}
        fill={active && Icon === Heart ? "currentColor" : "none"}
      />
    </button>
  );
}

function Stepper({ value, onChange }) {
  return (
    <div className="inline-flex items-center bg-cream-50 border border-forest-500/10 rounded-full overflow-hidden">
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        className="h-7 w-7 grid place-items-center text-forest-700 hover:bg-forest-500/8 transition-colors"
      >
        <span className="text-[15px] leading-none">−</span>
      </button>
      <span className="w-6 text-center text-[12.5px] font-medium text-forest-700">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        className="h-7 w-7 grid place-items-center text-forest-700 hover:bg-forest-500/8 transition-colors"
      >
        <span className="text-[15px] leading-none">+</span>
      </button>
    </div>
  );
}

function TimePill({ icon: Icon, label, value, accent }) {
  return (
    <div
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl ${
        accent
          ? "bg-forest-500 text-cream-50"
          : "bg-cream-100 text-forest-700 border border-forest-500/10"
      }`}
    >
      <Icon
        size={13}
        className={accent ? "text-ember-400" : "text-forest-500/65"}
      />
      <span className="text-[11px] uppercase tracking-wider opacity-70">
        {label}
      </span>
      <span className="text-[13px] font-medium">{value}</span>
    </div>
  );
}

/**
 * RecipeComments — text + optional photo, persisted on the recipe
 * document so every viewer sees the same thread.
 *
 * Live-ish: we re-fetch every 12 seconds while the tab is visible so
 * new comments from other cooks show up without a manual refresh.
 * Submits are optimistic (with a `tmp-…` id) and reconciled against
 * the server's canonical comment when the POST resolves.
 */
function RecipeComments({ recipeId, user }) {
  const [comments, setComments] = useState([]);
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  // Initial load + polling. Pauses when the tab is hidden so we don't
  // hammer the API in the background. The merge keeps any in-flight
  // optimistic comments (id starts with `tmp-`) that the server hasn't
  // acknowledged yet so they don't blink away mid-submit.
  useEffect(() => {
    if (!recipeId) return;
    let alive = true;
    let timer = null;

    async function tick() {
      try {
        const data = await api.listRecipeComments(recipeId);
        if (!alive) return;
        const serverList = data?.comments || [];
        setComments((prev) => {
          const serverIds = new Set(
            serverList.map((c) => c.id).filter(Boolean)
          );
          const pending = prev.filter(
            (c) =>
              typeof c.id === "string" &&
              c.id.startsWith("tmp-") &&
              !serverIds.has(c.id)
          );
          return [...serverList, ...pending];
        });
      } catch {
        /* network blip — try again next tick */
      }
    }

    tick();
    function start() {
      if (timer) return;
      timer = setInterval(tick, 12_000);
    }
    function stop() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }
    function onVisibility() {
      if (document.visibilityState === "visible") {
        tick();
        start();
      } else {
        stop();
      }
    }
    start();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      alive = false;
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [recipeId]);

  async function handlePhotoSelect(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await resizeImage(file, 1200, 0.82);
      setPhoto(dataUrl);
    } catch {
      // ignore — the user can pick a different file
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed && !photo) return;
    if (!user) return;

    const tempId = `tmp-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const optimistic = {
      id: tempId,
      author: user?.username || "you",
      handle: user?.username || "you",
      avatar: user?.avatar_url || null,
      text: trimmed,
      image: photo || null,
      created_at: new Date().toISOString(),
      mine: true,
    };
    setComments((prev) => [...prev, optimistic]);
    setText("");
    const sentPhoto = photo;
    setPhoto(null);
    setSubmitting(true);

    try {
      const res = await api.addRecipeComment(recipeId, {
        text: trimmed,
        image: sentPhoto || null,
      });
      if (res?.comment) {
        const serverComment = { ...res.comment, mine: true };
        setComments((prev) => {
          const alreadyHasServer = prev.some(
            (c) => c.id && c.id === serverComment.id
          );
          return alreadyHasServer
            ? prev.filter((c) => c.id !== tempId)
            : prev.map((c) => (c.id === tempId ? serverComment : c));
        });
      }
    } catch {
      // Drop the optimistic comment so we don't pretend it persisted.
      setComments((prev) => prev.filter((c) => c.id !== tempId));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="bg-cream-50 border border-forest-500/8 rounded-[1.5rem] p-5 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-serif text-[1.4rem] text-forest-700 inline-flex items-center gap-2">
          <MessageCircle size={18} className="text-ember-500" />
          Comments
          <span className="text-[12px] text-forest-500/55 font-sans">
            ({comments.length})
          </span>
        </h3>
      </div>

      {/* List */}
      {comments.length === 0 ? (
        <p className="text-[13px] text-forest-500/55 italic mb-4">
          No comments yet — be the first to share how it went.
        </p>
      ) : (
        <ul className="space-y-4 mb-5 max-h-[420px] overflow-y-auto pr-1">
          <AnimatePresence initial={false}>
            {comments.map((c) => (
              <motion.li
                key={c.id || c.when}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="flex items-start gap-2.5"
              >
                <UserAvatar
                  src={c.avatar}
                  name={c.author}
                  username={c.author}
                  size="h-9 w-9"
                  textSize="text-[12px]"
                />
                <div className="flex-1 min-w-0">
                  <div className="bg-cream-100 rounded-2xl px-3.5 py-2.5 border border-forest-500/6">
                    <div className="text-[12.5px] text-forest-700 font-medium">
                      {c.author}
                      {c.mine && (
                        <span className="ml-1.5 text-[10px] text-ember-500 font-normal">
                          you
                        </span>
                      )}
                    </div>
                    {c.text && (
                      <p className="text-[13.5px] text-forest-700 leading-snug mt-1 whitespace-pre-wrap break-words">
                        {c.text}
                      </p>
                    )}
                    {c.image && (
                      <img
                        src={c.image}
                        alt=""
                        loading="lazy"
                        className="mt-2 rounded-xl max-h-72 w-auto object-cover border border-forest-500/8"
                      />
                    )}
                  </div>
                  <div className="mt-1 text-[10.5px] text-forest-500/55 px-1">
                    {relativeTime(c.created_at || c.when)}
                  </div>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      {/* Composer */}
      {user ? (
        <form onSubmit={handleSubmit} className="flex items-start gap-2.5">
          <UserAvatar
            src={user.avatar_url}
            name={user.username}
            username={user.username}
            size="h-9 w-9"
            textSize="text-[12px]"
          />
          <div className="flex-1 min-w-0 bg-cream-100 rounded-2xl border border-forest-500/10 focus-within:border-ember-500/40 transition-colors">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Share how it turned out, ask a question, or thank the cook…"
              rows={2}
              className="w-full bg-transparent px-3.5 py-2.5 text-[13.5px] text-forest-700 placeholder:text-forest-500/45 resize-none focus:outline-none"
            />
            {photo && (
              <div className="relative inline-block ml-3 mb-2">
                <img
                  src={photo}
                  alt=""
                  className="rounded-xl max-h-44 w-auto object-cover border border-forest-500/8"
                />
                <button
                  type="button"
                  aria-label="Remove photo"
                  onClick={() => setPhoto(null)}
                  className="absolute -top-2 -right-2 h-6 w-6 grid place-items-center rounded-full bg-forest-700 text-cream-50 shadow-soft hover:bg-forest-500"
                >
                  <X size={12} />
                </button>
              </div>
            )}
            <div className="flex items-center justify-between px-2 py-1.5 border-t border-forest-500/8">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] text-forest-500 hover:text-ember-500 hover:bg-ember-500/5 transition-colors disabled:opacity-50"
              >
                <ImageIcon size={14} />
                {uploading ? "Uploading…" : "Add photo"}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoSelect}
                className="hidden"
              />
              <button
                type="submit"
                disabled={(!text.trim() && !photo) || uploading || submitting}
                className="inline-flex items-center px-4 py-1.5 rounded-full text-[12px] font-medium bg-ember-500 text-cream-50 hover:bg-ember-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {submitting ? "Posting…" : "Post"}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <p className="text-[13px] text-forest-500/65">
          <Link to="/login" className="text-ember-500 hover:text-ember-600 font-medium">
            Sign in
          </Link>{" "}
          to leave a comment.
        </p>
      )}
    </section>
  );
}

/**
 * Instagram-style compact relative time: "just now", "5m", "2h", "3d",
 * "2w", then falls back to a short date.
 */
function relativeTime(iso) {
  if (!iso) return "";
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "";
  const diff = Math.max(0, Date.now() - ms);
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return "just now";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d`;
  const week = Math.floor(day / 7);
  if (week < 4) return `${week}w`;
  return new Date(ms).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function resizeImage(file, maxWidth = 1200, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/* ------------------------------------------------------------------ */
/* Step text with inline tap-to-start timer chips                      */
/* ------------------------------------------------------------------ */
/**
 * Renders a step's text, replacing every detected duration mention
 * ("15 min", "1 hr", "30 sec") with a small clickable chip that
 * dispatches a `cookbook:startTimer` event for the global TimerBar.
 *
 * The chip is a <span> (not a button) because the whole step row is
 * already a <button> for the sequential-completion logic — nesting
 * <button>s is invalid HTML. We give the span role="button" and
 * stopPropagation so the chip tap doesn't toggle the step's done
 * state by accident.
 */
function StepText({ text, recipeTitle, recipeId, stepNumber }) {
  const parts = parseStepForTimes(text);
  return (
    <>
      {parts.map((p, i) => {
        if (p.type !== "time") {
          return <span key={i}>{p.text}</span>;
        }
        const label = `Step ${stepNumber}: ${p.text}`;
        const handler = (e) => {
          e.stopPropagation();
          startTimer({
            ms: p.ms,
            label,
            recipeTitle,
            recipeId,
          });
        };
        return (
          <span
            key={i}
            role="button"
            tabIndex={0}
            onClick={handler}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") handler(e);
            }}
            title={`Start a ${p.text} timer`}
            className="inline-flex items-center gap-1 mx-0.5 px-2 py-0.5 rounded-full bg-ember-500/15 text-ember-600 hover:bg-ember-500 hover:text-cream-50 font-medium tabular-nums align-baseline transition-colors cursor-pointer text-[12.5px] select-none"
          >
            <TimerIcon size={10} />
            {p.text}
          </span>
        );
      })}
    </>
  );
}

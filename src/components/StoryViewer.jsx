import { useEffect, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import {
  X,
  ChevronLeft,
  ChevronRight,
  ChefHat,
  Clock,
  Eye,
  Sparkles,
  Trash2,
} from "lucide-react";
import { api } from "../lib/api";
import { captionClassName, DEFAULT_CAPTION_STYLE } from "./CreateStoryModal";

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

const GRADIENTS = {
  sunset: "bg-gradient-to-br from-ember-500 via-ember-600 to-forest-700",
  forest: "bg-gradient-to-br from-forest-700 via-forest-500 to-sage-300",
  butter: "bg-gradient-to-br from-butter-300 via-ember-400 to-ember-500",
  rose:   "bg-gradient-to-br from-rose-300 via-ember-500 to-forest-700",
  noir:   "bg-gradient-to-br from-forest-700 via-[#1c2e25] to-[#0e1612]",
};

// Per-type display duration. Photos linger, text breathes a bit longer,
// recipe cards need time to absorb.
const DURATION_MS = {
  photo: 5000,
  text:  6500,
  recipe: 7000,
};

/**
 * Full-screen cinematic story viewer.
 *
 * Props:
 *   buckets       — array of user-buckets from /api/stories
 *   startBucket   — initial bucket index
 *   currentUser   — auth user (for delete)
 *   onClose       — close handler
 *   onChange      — optional callback after a view/delete (lets the parent
 *                   bump a refreshKey so the StoryBar re-fetches)
 */
export default function StoryViewer({
  buckets,
  startBucket = 0,
  currentUser,
  onClose,
  onChange,
}) {
  const [bucketIndex, setBucketIndex] = useState(startBucket);
  const [storyIndex, setStoryIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0); // 0..1
  const navigate = useNavigate();

  const rafRef = useRef(null);
  const startTimeRef = useRef(0);
  const elapsedAtPauseRef = useRef(0);

  const bucket = buckets?.[bucketIndex];
  const story = bucket?.stories?.[storyIndex];
  const duration = story ? DURATION_MS[story.media_type] ?? 5000 : 5000;

  /* ---------- viewing tracking + onChange notify ---------- */
  useEffect(() => {
    if (!story || !currentUser || story.is_mine || story.my_view) return;
    api.viewStory(story.id).catch(() => {});
    // Optimistically mark as viewed locally so we don't keep re-firing.
    story.my_view = true;
    onChange?.();
  }, [story, currentUser, onChange]);

  /* ---------- progress timer ---------- */
  useEffect(() => {
    if (!story) return;
    cancelAnimationFrame(rafRef.current);
    setProgress(0);
    startTimeRef.current = performance.now();
    elapsedAtPauseRef.current = 0;

    const tick = (now) => {
      if (paused) {
        // Freeze the clock — capture elapsed so we can resume.
        elapsedAtPauseRef.current = now - startTimeRef.current;
        return;
      }
      const elapsed = now - startTimeRef.current;
      const pct = Math.min(1, elapsed / duration);
      setProgress(pct);
      if (pct >= 1) {
        advance(1);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bucketIndex, storyIndex, duration, paused]);

  /* ---------- pause when window loses focus ---------- */
  useEffect(() => {
    function onVis() {
      setPaused(document.hidden);
    }
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  /* ---------- scroll lock ---------- */
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  /* ---------- keyboard support ---------- */
  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") advance(1);
      else if (e.key === "ArrowLeft") advance(-1);
      else if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose, bucketIndex, storyIndex]);

  /* ---------- navigation ---------- */
  const advance = useCallback(
    (dir) => {
      if (!buckets || buckets.length === 0) return;
      const b = buckets[bucketIndex];
      if (!b) return;
      const nextStory = storyIndex + dir;
      if (nextStory >= 0 && nextStory < b.stories.length) {
        setStoryIndex(nextStory);
        return;
      }
      // jump to next/prev bucket
      const nextBucket = bucketIndex + dir;
      if (nextBucket < 0) {
        onClose();
        return;
      }
      if (nextBucket >= buckets.length) {
        onClose();
        return;
      }
      setBucketIndex(nextBucket);
      // When going forward into a new bucket, start at story 0; going
      // backward, start at the last story of the prev bucket.
      const nb = buckets[nextBucket];
      setStoryIndex(dir > 0 ? 0 : Math.max(0, nb.stories.length - 1));
    },
    [bucketIndex, storyIndex, buckets, onClose]
  );

  /* ---------- pause-on-hold ---------- */
  function onPointerDown() {
    setPaused(true);
  }
  function onPointerUp() {
    if (!paused) return;
    // Resume from where we paused by shifting the start time.
    startTimeRef.current = performance.now() - elapsedAtPauseRef.current;
    setPaused(false);
  }

  /* ---------- delete (owner) ---------- */
  async function handleDelete() {
    if (!story?.is_mine) return;
    if (!window.confirm("Delete this story?")) return;
    try {
      await api.deleteStory(story.id);
      onChange?.();
      onClose();
    } catch {
      // no-op
    }
  }

  if (!buckets || buckets.length === 0 || !bucket || !story) return null;

  const timestamp = story.created_at
    ? humanizeRelative(story.created_at)
    : "just now";

  return createPortal(
    <motion.div
      key="story-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-[95] bg-[#0e1612] grid place-items-center"
      onMouseDown={onPointerDown}
      onMouseUp={onPointerUp}
      onTouchStart={onPointerDown}
      onTouchEnd={onPointerUp}
    >
      {/* Soft food-photo backdrop blur for ambient warmth */}
      <div
        className="absolute inset-0 opacity-30 pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(circle at 20% 20%, rgba(217,83,30,0.25), transparent 50%), radial-gradient(circle at 80% 80%, rgba(45,74,61,0.35), transparent 60%)",
        }}
      />

      <motion.div
        key={`${bucket.user_id}-${storyIndex}`}
        initial={{ opacity: 0, y: 14, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-[420px] h-[88vh] sm:h-[85vh] sm:max-h-[760px] mx-3 rounded-[28px] overflow-hidden shadow-float bg-[#1a2620] cursor-pointer select-none"
        onClick={(e) => {
          // Tap-zone navigation: left third = prev, right two-thirds = next
          const rect = e.currentTarget.getBoundingClientRect();
          const x = e.clientX - rect.left;
          if (x < rect.width * 0.33) advance(-1);
          else advance(1);
        }}
      >
        {/* Tap-zone hints (invisible click catchers — the parent handles it) */}

        {/* Story content */}
        <StoryBody story={story} />

        {/* Top: progress bars + header */}
        <div className="absolute inset-x-0 top-0 z-10 pointer-events-none">
          <div className="px-3 pt-2.5 flex items-center gap-1">
            {bucket.stories.map((_, i) => (
              <div
                key={i}
                className="flex-1 h-[2.5px] rounded-full bg-cream-50/25 overflow-hidden"
              >
                <div
                  className="h-full bg-cream-50 transition-[width] duration-100"
                  style={{
                    width:
                      i < storyIndex
                        ? "100%"
                        : i === storyIndex
                        ? `${progress * 100}%`
                        : "0%",
                  }}
                />
              </div>
            ))}
          </div>

          {/* Header */}
          <div className="px-4 pt-3.5 pb-3 flex items-center gap-2.5 bg-gradient-to-b from-[#0e1612]/65 to-transparent pointer-events-auto">
            <Link
              to={`/users/${bucket.author_username}`}
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-2.5 min-w-0"
            >
              <div className="h-9 w-9 rounded-full overflow-hidden ring-2 ring-cream-50/30 bg-cream-200 shrink-0">
                {bucket.author_avatar_url ? (
                  <img
                    src={bucket.author_avatar_url}
                    alt=""
                    draggable={false}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover pointer-events-none"
                  />
                ) : (
                  <div className="w-full h-full grid place-items-center bg-gradient-to-br from-ember-400 to-forest-500 text-cream-50 font-serif text-base">
                    {(bucket.author_username?.[0] || "?").toUpperCase()}
                  </div>
                )}
              </div>
              <div className="leading-tight text-cream-50 min-w-0">
                <div className="text-[13.5px] font-medium truncate inline-flex items-center gap-1.5">
                  {bucket.author_username}
                </div>
                <div className="text-[10.5px] text-cream-50/65 inline-flex items-center gap-1.5">
                  <span>{timestamp}</span>
                  {story.viewers_count > 0 && story.is_mine && (
                    <>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5">
                        <Eye size={9} />
                        {story.viewers_count}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </Link>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPaused((p) => !p);
              }}
              aria-label={paused ? "Play" : "Pause"}
              className="ml-auto h-8 w-8 grid place-items-center rounded-full text-cream-50/70 hover:text-cream-50 hover:bg-cream-50/10 transition-all"
            >
              {paused ? (
                <span className="text-[14px]">▶</span>
              ) : (
                <span className="text-[14px]">∥</span>
              )}
            </button>

            {story.is_mine && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete();
                }}
                aria-label="Delete story"
                className="h-8 w-8 grid place-items-center rounded-full text-cream-50/70 hover:text-ember-500 hover:bg-cream-50/10 transition-all"
              >
                <Trash2 size={14} />
              </button>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              aria-label="Close"
              className="h-8 w-8 grid place-items-center rounded-full text-cream-50/85 hover:text-cream-50 hover:bg-cream-50/10 transition-all"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Caption overlay (photo + recipe types) — positioned + rotated
            + font-styled exactly as the author set it in the editor. */}
        {story.media_type !== "text" && story.caption && (
          <StoryCaption story={story} />
        )}

        {story.media_type === "recipe" && story.recipe_id && (
          <div
            className="absolute inset-x-0 bottom-0 z-10 px-4 pt-4 pb-3.5 bg-gradient-to-t from-[#0e1612]/85 to-transparent pointer-events-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => navigate(`/recipes/${story.recipe_id}`)}
              className="w-full inline-flex items-center justify-center gap-1.5 bg-cream-50 hover:bg-white text-forest-700 px-4 h-10 rounded-full text-[13px] font-medium transition-all shadow-soft"
            >
              <ChefHat size={13} />
              View Recipe
            </button>
          </div>
        )}

        {/* Side chevrons — visible on hover (desktop) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            advance(-1);
          }}
          aria-label="Previous"
          className="hidden md:grid absolute left-3 top-1/2 -translate-y-1/2 h-10 w-10 place-items-center rounded-full bg-cream-50/10 hover:bg-cream-50/25 text-cream-50/85 backdrop-blur-sm transition-colors"
        >
          <ChevronLeft size={18} />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            advance(1);
          }}
          aria-label="Next"
          className="hidden md:grid absolute right-3 top-1/2 -translate-y-1/2 h-10 w-10 place-items-center rounded-full bg-cream-50/10 hover:bg-cream-50/25 text-cream-50/85 backdrop-blur-sm transition-colors"
        >
          <ChevronRight size={18} />
        </button>
      </motion.div>
    </motion.div>,
    document.body
  );
}

/* ------------------------------------------------------------------ */
/* Body — renders the media itself based on media_type                 */
/* ------------------------------------------------------------------ */
function StoryBody({ story }) {
  if (story.media_type === "photo") {
    return (
      <div className="absolute inset-0">
        {story.media_url ? (
          <img
            src={story.media_url}
            alt=""
            draggable={false}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-forest-700 to-forest-500" />
        )}
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#0e1612]/55 to-transparent" />
      </div>
    );
  }

  if (story.media_type === "text") {
    const grad = GRADIENTS[story.bg_gradient] || GRADIENTS.sunset;
    return (
      <div
        className={`absolute inset-0 grid place-items-center px-8 py-20 ${grad}`}
      >
        <Sparkles
          size={20}
          className="absolute top-20 right-8 text-cream-50/55"
        />
        <p className="font-serif italic text-cream-50 text-[1.65rem] sm:text-[1.85rem] leading-snug text-center drop-shadow">
          "{story.text_body}"
        </p>
        {story.caption && (
          <p className="absolute bottom-32 left-6 right-6 text-cream-50/85 text-[13px] text-center font-hand">
            {story.caption}
          </p>
        )}
      </div>
    );
  }

  if (story.media_type === "recipe") {
    const snap = story.recipe_snapshot || {};
    const cover = COVER_FOR_CUISINE[snap.cuisine] || FALLBACK_COVER;
    return (
      <div className="absolute inset-0">
        <img
          src={cover}
          alt=""
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0e1612]/30 via-[#0e1612]/20 to-[#0e1612]/85" />
        {/* Recipe card overlay */}
        <div className="absolute inset-x-6 bottom-[120px]">
          <div className="rounded-[1.5rem] bg-cream-50/95 backdrop-blur-sm p-4 shadow-float">
            <p className="font-hand text-ember-500 text-base leading-tight">
              ~ recipe of the moment ~
            </p>
            <h3 className="font-serif text-[1.35rem] text-forest-700 leading-tight mt-0.5">
              {snap.title || "Untitled recipe"}
            </h3>
            <div className="mt-2 text-[11.5px] text-forest-500/65 inline-flex items-center gap-2 flex-wrap">
              {snap.cuisine && <span>{snap.cuisine}</span>}
              {snap.cook_time && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock size={10} />
                    {snap.cook_time}
                  </span>
                </>
              )}
              {snap.author && (
                <>
                  <span>·</span>
                  <span>by @{snap.author}</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

/* ------------------------------------------------------------------ */
/* Story caption — applies the author's chosen font, drag position,    */
/* and rotation. Falls back to a sensible centered-bottom default if   */
/* the story was posted before the caption-style feature existed.      */
/* ------------------------------------------------------------------ */
function StoryCaption({ story }) {
  const style = { ...DEFAULT_CAPTION_STYLE, ...(story.caption_style || {}) };
  const isTag = style.font === "tag";
  return (
    <div
      className={`absolute z-10 px-3 py-1 text-cream-50 leading-tight text-center max-w-[88%] pointer-events-none ${captionClassName(
        style.font
      )} text-[1.2rem] drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)]`}
      style={{
        left: `${(style.x ?? 0.5) * 100}%`,
        top: `${(style.y ?? 0.82) * 100}%`,
        transform: `translate(-50%, -50%) rotate(${style.rotation ?? 0}deg)`,
      }}
    >
      {isTag ? `#${story.caption.replace(/\s+/g, "")}` : story.caption}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Relative timestamp helper                                          */
/* ------------------------------------------------------------------ */
function humanizeRelative(ts) {
  const then = new Date(ts).getTime();
  const now = Date.now();
  const diff = Math.max(0, now - then);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return "yesterday";
}

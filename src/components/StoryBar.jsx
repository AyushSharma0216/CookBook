import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { Plus, ChefHat, Sparkles } from "lucide-react";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";

/**
 * Horizontally-scrolling row of circular story tiles.
 *
 * Visual states:
 *   - unseen      → glowing ring (ember → butter → forest gradient)
 *   - seen        → muted cream/forest ring
 *   - +Your story → dashed forest ring with + glyph (only when signed in)
 *
 * Each tile previews the FIRST photo story in the bucket (like Snapchat).
 * Falls back to the author's avatar, then to a gradient + initial, so a
 * text-only or recipe-only story still renders cleanly.
 *
 * Click a tile → opens the StoryViewer.
 * Click +Your story → opens the CreateStoryModal.
 */
export default function StoryBar({
  onOpenViewer,    // (bucketIndex) => void
  onOpenCreate,    // () => void
  refreshKey = 0,  // bump to trigger a re-fetch (e.g. after posting a story)
}) {
  const { user } = useAuth();
  const [buckets, setBuckets] = useState(null);

  const reload = useCallback(() => {
    let alive = true;
    setBuckets(null);
    api
      .listStories()
      .then((res) => {
        if (alive) setBuckets(res?.buckets || []);
      })
      .catch(() => {
        if (alive) setBuckets([]);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const cleanup = reload();
    return cleanup;
  }, [reload, refreshKey]);

  // Expose the loaded buckets to the parent via a ref-style mechanism —
  // we use a custom event so the parent can pass the buckets to the
  // viewer without prop-drilling them through.
  useEffect(() => {
    if (buckets) {
      window.__cookbookStoryBuckets = buckets;
    }
  }, [buckets]);

  const myBucket = buckets?.find((b) => b.is_mine);

  return (
    <section className="px-4 sm:px-6 pt-6">
      <div className="mx-auto max-w-7xl">
        <div className="flex items-end justify-between mb-3">
          <div className="leading-tight">
            <div className="inline-flex items-center gap-1.5 mb-1">
              <Sparkles size={11} className="text-ember-500" />
              <span className="text-[10.5px] uppercase tracking-[0.14em] text-forest-500/65">
                Fresh from the kitchen
              </span>
            </div>
            <h2 className="font-serif text-[1.4rem] text-forest-700">
              Today's cooking moments
            </h2>
          </div>
        </div>

        <div className="flex items-start gap-4 sm:gap-5 overflow-x-auto pb-2 -mx-1 px-1 scrollbar-hide">
          {/* +Your story */}
          {user && (
            <YourStoryTile
              user={user}
              myBucket={myBucket}
              onCreate={onOpenCreate}
              onOpenMine={() => {
                if (!myBucket) return;
                const idx = buckets.findIndex((b) => b.is_mine);
                if (idx >= 0) onOpenViewer(idx);
              }}
            />
          )}

          {/* Loading shimmer */}
          {buckets === null && <BarShimmer />}

          {/* Other people's stories */}
          {buckets &&
            buckets
              .filter((b) => !b.is_mine)
              .map((b) => {
                // Buckets array order matches what the viewer will consume,
                // but we re-derive the index after the filter for correctness.
                const idx = buckets.indexOf(b);
                return (
                  <StoryTile
                    key={b.user_id}
                    bucket={b}
                    onClick={() => onOpenViewer(idx)}
                  />
                );
              })}

          {/* Empty trailer if there's truly nothing */}
          {buckets &&
            buckets.length === 0 &&
            user && (
              <p className="text-[12.5px] text-forest-500/55 italic self-center pl-3">
                Be the first to share a kitchen moment today.
              </p>
            )}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/**
 * Return the media_url of the first photo story in a bucket (the
 * newest by `created_at desc` would be even nicer — but the backend
 * orders ascending, so the most-recent is last). We pick the LAST
 * photo so the tile reflects the freshest cooking moment.
 */
function firstPhotoFromBucket(bucket) {
  const stories = bucket?.stories || [];
  // Walk from newest → oldest, return the first photo we find
  for (let i = stories.length - 1; i >= 0; i--) {
    const s = stories[i];
    if (s?.media_type === "photo" && s?.media_url) return s.media_url;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Your-story tile — doubles as create button + watch-mine entry     */
/* ------------------------------------------------------------------ */
function YourStoryTile({ user, myBucket, onCreate, onOpenMine }) {
  const initial = (user.username?.[0] || "?").toUpperCase();
  const hasMine = !!myBucket;
  const preview = hasMine ? firstPhotoFromBucket(myBucket) : null;

  // If you have an active story, the avatar shows your gradient ring
  // and clicking it opens your own bucket. A small "+" button overlay
  // still lets you add another one.
  if (hasMine) {
    return (
      <div className="flex flex-col items-center gap-2 shrink-0 w-[84px]">
        <div className="relative">
          <RingedAvatar
            preview={preview}
            avatar={user.avatar_url}
            initial={initial}
            unseen={false /* always seen for self */}
            mine
            onClick={onOpenMine}
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCreate();
            }}
            aria-label="Add another story"
            className="absolute -bottom-1 -right-1 h-7 w-7 rounded-full bg-ember-500 hover:bg-ember-600 text-cream-50 grid place-items-center shadow-soft ring-2 ring-cream-50 transition-colors"
          >
            <Plus size={13} strokeWidth={2.5} />
          </button>
        </div>
        <span className="text-[11px] text-forest-700 font-medium">
          Your story
        </span>
      </div>
    );
  }

  // No active story yet → big dashed-ring tile that starts the editor.
  return (
    <button
      type="button"
      onClick={onCreate}
      className="flex flex-col items-center gap-2 shrink-0 w-[84px] group"
      aria-label="Add a story"
    >
      <span className="relative grid place-items-center h-[72px] w-[72px] rounded-full border-2 border-dashed border-forest-500/30 group-hover:border-ember-500 transition-colors">
        <span className="h-[60px] w-[60px] rounded-full bg-cream-100 grid place-items-center text-forest-500/65 group-hover:text-ember-500 transition-colors">
          <Plus size={20} strokeWidth={2} />
        </span>
      </span>
      <span className="text-[11px] text-forest-700">Your story</span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* A single bucket tile (one user's stories)                          */
/* ------------------------------------------------------------------ */
function StoryTile({ bucket, onClick }) {
  const preview = firstPhotoFromBucket(bucket);
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-center gap-2 shrink-0 w-[84px] group"
      aria-label={`Watch ${bucket.author_username}'s stories`}
    >
      <RingedAvatar
        preview={preview}
        avatar={bucket.author_avatar_url}
        initial={(bucket.author_username?.[0] || "?").toUpperCase()}
        unseen={bucket.any_unseen}
        count={bucket.count}
      />
      <span
        className={`text-[11px] truncate max-w-[80px] text-center ${
          bucket.any_unseen ? "text-forest-700 font-medium" : "text-forest-500/70"
        }`}
      >
        {bucket.author_username || "anon"}
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Avatar wrapped in its gradient/seen ring                            */
/* ------------------------------------------------------------------ */
function RingedAvatar({ preview, avatar, initial, unseen, mine, count, onClick }) {
  // If a broken avatar URL fires onError, blank it so we fall through
  // to the gradient + initial fallback.
  const [avatarOk, setAvatarOk] = useState(true);

  const ring = unseen
    ? "border-[2.5px] border-transparent [background:linear-gradient(white,white)_padding-box,linear-gradient(135deg,#D9531E,#EFC34A,#2D4A3D)_border-box] shadow-soft"
    : mine
    ? "border-2 border-forest-500/40"
    : "border-2 border-forest-500/15";

  // Render priority: story photo preview → author avatar → gradient + initial
  let inner;
  if (preview) {
    inner = (
      <img
        src={preview}
        alt=""
        draggable={false}
        loading="lazy"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover pointer-events-none"
      />
    );
  } else if (avatar && avatarOk) {
    inner = (
      <img
        src={avatar}
        alt=""
        draggable={false}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setAvatarOk(false)}
        className="w-full h-full object-cover pointer-events-none"
      />
    );
  } else {
    inner = (
      <span className="w-full h-full grid place-items-center bg-gradient-to-br from-ember-400 to-forest-500 text-cream-50 font-serif text-lg">
        {initial}
      </span>
    );
  }

  return (
    <motion.span
      whileHover={{ scale: 1.05, y: -2 }}
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className={`relative grid place-items-center h-[72px] w-[72px] rounded-full p-[3px] cursor-pointer ${ring}`}
    >
      <span className="h-full w-full rounded-full overflow-hidden bg-cream-200">
        {inner}
      </span>

      {count > 1 && (
        <span className="absolute -bottom-1 -right-0.5 h-5 min-w-[20px] px-1.5 grid place-items-center rounded-full bg-forest-700 text-cream-50 text-[9px] font-semibold ring-2 ring-cream-50">
          {count}
        </span>
      )}

      {mine && (
        <span className="absolute -top-1 -left-1 h-5 w-5 rounded-full bg-cream-50 grid place-items-center text-forest-700 shadow-soft border-2 border-cream-100">
          <ChefHat size={9} />
        </span>
      )}
    </motion.span>
  );
}

/* Loading shimmer — five placeholder circles */
function BarShimmer() {
  return (
    <>
      {[0, 1, 2, 3, 4].map((i) => (
        <div
          key={i}
          className="flex flex-col items-center gap-2 shrink-0 w-[84px]"
        >
          <div className="h-[72px] w-[72px] rounded-full bg-cream-200 shimmer" />
          <div className="h-2.5 w-12 rounded-full bg-cream-200 shimmer" />
        </div>
      ))}
    </>
  );
}

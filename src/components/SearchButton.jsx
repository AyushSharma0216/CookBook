import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  X,
  ChefHat,
  Heart,
  Clock,
  Hash,
  FolderOpen,
  Sparkles,
  TrendingUp,
  Soup,
  ArrowRight,
  Users,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { pickRecipeCover } from "../lib/recipeCover";

/**
 * Reused cover map so creator + recipe + collection cards can pull a
 * pretty thumbnail purely from a cuisine name (the backend doesn't store
 * cover images yet — we infer from cuisine).
 */
const COVER_FOR_CUISINE = {
  Indian:
    "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=400&q=70",
  Italian:
    "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=400&q=70",
  Mexican:
    "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=400&q=70",
  Chinese:
    "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=400&q=70",
  Japanese:
    "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=400&q=70",
  Thai:
    "https://images.unsplash.com/photo-1559314809-0d155014e29e?auto=format&fit=crop&w=400&q=70",
  Mediterranean:
    "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=400&q=70",
  American:
    "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=400&q=70",
  French:
    "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=400&q=70",
};
const FALLBACK_COVER =
  "https://images.unsplash.com/photo-1547308283-b941a015cd5e?auto=format&fit=crop&w=400&q=70";

const TRENDING_CHIPS = [
  "Paneer",
  "Pasta",
  "Ramen",
  "Pav Bhaji",
  "Tiramisu",
  "Biryani",
  "Pho",
  "Cookies",
];

/* ------------------------------------------------------------------ */
/* Public API: <SearchButton /> — drop-in replacement for the icon    */
/* button in any navbar. Renders the trigger AND the overlay.         */
/* ------------------------------------------------------------------ */
export default function SearchButton({ className = "", variant = "icon" }) {
  const [open, setOpen] = useState(false);

  // ⌘K / Ctrl+K opens search anywhere on the site.
  useEffect(() => {
    function onKey(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const triggerClass =
    className ||
    (variant === "pill"
      ? "hidden md:inline-flex items-center gap-2 h-10 px-4 rounded-full border border-forest-500/15 text-forest-700 hover:bg-forest-500/5 transition-all text-[12.5px] min-w-[180px]"
      : "hidden sm:flex h-10 w-10 items-center justify-center rounded-full border border-forest-500/15 text-forest-700 hover:bg-forest-500/5 transition-all");

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search"
        className={triggerClass}
      >
        <Search size={variant === "pill" ? 15 : 16} />
        {variant === "pill" && (
          <>
            <span className="text-forest-500/65">Search recipes…</span>
            <span className="ml-auto text-[10px] text-forest-500/55 inline-flex items-center gap-0.5">
              <kbd className="px-1.5 py-0.5 rounded-md bg-cream-100 border border-forest-500/8 font-mono">
                ⌘K
              </kbd>
            </span>
          </>
        )}
      </button>

      <AnimatePresence>
        {open && <SearchOverlay onClose={() => setOpen(false)} />}
      </AnimatePresence>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Overlay — rendered via portal so the parent's transforms / clipping */
/* never trap it.                                                      */
/* ------------------------------------------------------------------ */
export function SearchOverlay({ onClose, initialQuery = "" }) {
  const [q, setQ] = useState(initialQuery);
  const [data, setData] = useState({
    recipes: [],
    creators: [],
    collections: [],
    tags: [],
  });
  const [loading, setLoading] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const abortRef = useRef(null);
  const debounceRef = useRef(null);

  // Lock the page scroll while the overlay is open + autofocus.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    inputRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Esc closes from anywhere.
  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  /* ----- Debounced server call ---------------------------------- */
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const trimmed = q.trim();
    if (trimmed === "") {
      setData({ recipes: [], creators: [], collections: [], tags: [] });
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
        // Only commit if this is still the latest request.
        if (abortRef.current === ctl) {
          setData({
            recipes: res?.recipes || [],
            creators: res?.creators || [],
            collections: res?.collections || [],
            tags: res?.tags || [],
          });
          setActiveIdx(0);
          setLoading(false);
        }
      } catch (err) {
        if (err?.name !== "AbortError") {
          setLoading(false);
        }
      }
    }, 180);
    return () => clearTimeout(debounceRef.current);
  }, [q]);

  /* ----- Flatten results for keyboard nav ----------------------- */
  const items = useMemo(() => {
    const list = [];
    data.recipes.forEach((r) => list.push({ kind: "recipe", data: r }));
    data.creators.forEach((c) => list.push({ kind: "creator", data: c }));
    data.collections.forEach((c) => list.push({ kind: "collection", data: c }));
    data.tags.forEach((t) => list.push({ kind: "tag", data: t }));
    return list;
  }, [data]);

  const activate = useCallback(
    (item) => {
      if (!item) return;
      if (item.kind === "recipe") {
        navigate(`/recipes/${item.data.id}`);
      } else if (item.kind === "creator") {
        navigate(`/users/${item.data.username}`);
      } else if (item.kind === "collection") {
        const seed =
          item.data.cuisine || item.data.category || item.data.title || "";
        navigate(`/home?q=${encodeURIComponent(seed)}`);
      } else if (item.kind === "tag") {
        navigate(`/home?q=${encodeURIComponent(item.data.label)}`);
      }
      onClose();
    },
    [navigate, onClose]
  );

  function onKey(e) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(items.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (items[activeIdx]) activate(items[activeIdx]);
    }
  }

  const trimmed = q.trim();
  const hasResults = items.length > 0;

  return createPortal(
    <motion.div
      key="overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-[80] bg-forest-700/45 backdrop-blur-[6px] flex justify-center items-start pt-[9vh] px-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: -18, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -8, scale: 0.99 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-2xl bg-cream-100 rounded-[24px] shadow-float border border-forest-500/10 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Search CookBook"
      >
        {/* Input bar */}
        <div className="flex items-center gap-3 px-5 sm:px-6 py-4 border-b border-forest-500/8 bg-cream-50">
          <Search size={18} className="text-forest-500/60 shrink-0" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKey}
            placeholder="Search recipes, creators, ingredients…"
            className="flex-1 bg-transparent outline-none text-[15px] text-forest-700 placeholder:text-forest-500/55"
            aria-label="Search query"
            spellCheck={false}
            autoComplete="off"
          />
          {q && (
            <button
              type="button"
              onClick={() => setQ("")}
              className="h-7 w-7 grid place-items-center rounded-full text-forest-500/55 hover:text-forest-700 hover:bg-forest-500/5 transition-all"
              aria-label="Clear"
            >
              <X size={14} />
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-cream-200 border border-forest-500/10 text-[10px] text-forest-500/65 font-mono">
            esc
          </kbd>
        </div>

        {/* Body */}
        <div className="max-h-[64vh] overflow-y-auto overscroll-contain">
          {trimmed === "" && <EmptyHint onPick={(s) => setQ(s)} />}
          {trimmed !== "" && loading && <ShimmerBody />}
          {trimmed !== "" && !loading && !hasResults && (
            <EmptyResults q={trimmed} />
          )}
          {trimmed !== "" && !loading && hasResults && (
            <ResultsBody
              data={data}
              q={trimmed}
              items={items}
              activeIdx={activeIdx}
              setActiveIdx={setActiveIdx}
              onActivate={activate}
            />
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-2.5 border-t border-forest-500/8 bg-cream-50 flex items-center gap-4 text-[10.5px] text-forest-500/55">
          <span className="inline-flex items-center gap-1.5">
            <kbd className="px-1.5 py-0.5 rounded-md bg-cream-200 border border-forest-500/10 font-mono text-[10px] text-forest-500/65">
              ↑↓
            </kbd>
            navigate
          </span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className="px-1.5 py-0.5 rounded-md bg-cream-200 border border-forest-500/10 font-mono text-[10px] text-forest-500/65">
              ↵
            </kbd>
            open
          </span>
        </div>
      </motion.div>
    </motion.div>,
    document.body
  );
}

/* ------------------------------------------------------------------ */
/* Idle hint — shown before the user types anything                   */
/* ------------------------------------------------------------------ */
function EmptyHint({ onPick }) {
  return (
    <div className="px-5 sm:px-6 py-7">
      <p className="font-hand text-ember-500 text-lg leading-tight">
        ~ what are we cooking today? ~
      </p>
      <h3 className="font-serif text-[1.35rem] text-forest-700 leading-tight mt-0.5">
        Try something tasty
      </h3>

      <div className="mt-5">
        <p className="text-[11px] uppercase tracking-wider text-forest-500/55 mb-2.5 inline-flex items-center gap-1.5">
          <TrendingUp size={11} /> trending right now
        </p>
        <div className="flex flex-wrap gap-2">
          {TRENDING_CHIPS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => onPick(c)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cream-50 hover:bg-cream-100 border border-forest-500/10 text-[12.5px] text-forest-700 transition-all"
            >
              <Hash size={11} className="text-ember-500" />
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-2.5 text-[11.5px]">
        <Tip icon={ChefHat} label="recipe titles" />
        <Tip icon={Users} label="chef names" />
        <Tip icon={Soup} label="ingredients" />
      </div>
    </div>
  );
}

function Tip({ icon: Icon, label }) {
  return (
    <div className="rounded-2xl bg-cream-50 border border-forest-500/8 px-3 py-2.5 flex items-center gap-2 text-forest-500/75">
      <span className="h-7 w-7 rounded-xl bg-sage-300/30 text-forest-700 grid place-items-center shrink-0">
        <Icon size={12} />
      </span>
      <span>{label}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shimmer loading state                                              */
/* ------------------------------------------------------------------ */
function ShimmerBody() {
  return (
    <div className="px-5 sm:px-6 py-5 space-y-5">
      <ShimmerSection rows={3} />
      <ShimmerSection rows={2} />
    </div>
  );
}

function ShimmerSection({ rows }) {
  return (
    <div>
      <div className="h-3 w-24 rounded-full bg-cream-200 shimmer mb-3" />
      <div className="space-y-2">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-3 p-2.5 rounded-2xl bg-cream-50 border border-forest-500/6"
          >
            <div className="h-11 w-11 rounded-xl bg-cream-200 shimmer shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-2/3 rounded-full bg-cream-200 shimmer" />
              <div className="h-2.5 w-1/3 rounded-full bg-cream-200 shimmer" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Empty state                                                         */
/* ------------------------------------------------------------------ */
function EmptyResults({ q }) {
  return (
    <div className="px-5 sm:px-6 py-12 text-center">
      <div className="mx-auto h-14 w-14 rounded-full bg-cream-100 grid place-items-center text-forest-500/55">
        <Soup size={22} />
      </div>
      <p className="font-hand text-ember-500 text-lg mt-3">
        ~ nothing on the stove ~
      </p>
      <h3 className="font-serif text-[1.2rem] text-forest-700 mt-0.5">
        We couldn't find anything for "{q}"
      </h3>
      <p className="text-[12.5px] text-forest-500/65 mt-1.5">
        Try a different spelling, or just a single ingredient.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Results body — sections + items                                    */
/* ------------------------------------------------------------------ */
function ResultsBody({ data, q, items, activeIdx, setActiveIdx, onActivate }) {
  // Build kind→start-index map so each item knows its global index in
  // the flat keyboard-nav array.
  let cursor = 0;
  const offsets = {
    recipe: cursor,
  };
  cursor += data.recipes.length;
  offsets.creator = cursor;
  cursor += data.creators.length;
  offsets.collection = cursor;
  cursor += data.collections.length;
  offsets.tag = cursor;

  return (
    <div className="px-5 sm:px-6 py-4 space-y-5">
      {data.recipes.length > 0 && (
        <Section icon={ChefHat} title="Recipes">
          <div className="space-y-1.5">
            {data.recipes.map((r, i) => (
              <RecipeRow
                key={r.id}
                recipe={r}
                q={q}
                active={activeIdx === offsets.recipe + i}
                onHover={() => setActiveIdx(offsets.recipe + i)}
                onClick={() =>
                  onActivate({ kind: "recipe", data: r })
                }
              />
            ))}
          </div>
        </Section>
      )}

      {data.creators.length > 0 && (
        <Section icon={Users} title="Creators">
          <div className="space-y-1.5">
            {data.creators.map((c, i) => (
              <CreatorRow
                key={c.id}
                creator={c}
                q={q}
                active={activeIdx === offsets.creator + i}
                onHover={() => setActiveIdx(offsets.creator + i)}
                onClick={() =>
                  onActivate({ kind: "creator", data: c })
                }
              />
            ))}
          </div>
        </Section>
      )}

      {data.collections.length > 0 && (
        <Section icon={FolderOpen} title="Collections">
          <div className="grid grid-cols-2 gap-2">
            {data.collections.map((c, i) => (
              <CollectionRow
                key={`${c.title}-${i}`}
                c={c}
                q={q}
                active={activeIdx === offsets.collection + i}
                onHover={() => setActiveIdx(offsets.collection + i)}
                onClick={() =>
                  onActivate({ kind: "collection", data: c })
                }
              />
            ))}
          </div>
        </Section>
      )}

      {data.tags.length > 0 && (
        <Section icon={Hash} title="Ingredients">
          <div className="flex flex-wrap gap-2">
            {data.tags.map((t, i) => (
              <TagChip
                key={`${t.label}-${i}`}
                tag={t}
                q={q}
                active={activeIdx === offsets.tag + i}
                onHover={() => setActiveIdx(offsets.tag + i)}
                onClick={() => onActivate({ kind: "tag", data: t })}
              />
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}

function Section({ icon: Icon, title, children }) {
  return (
    <section>
      <div className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.14em] text-forest-500/65 mb-2 px-1">
        <Icon size={11} />
        <span>{title}</span>
      </div>
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Row components                                                      */
/* ------------------------------------------------------------------ */
function RecipeRow({ recipe, q, active, onHover, onClick }) {
  const cover = pickRecipeCover(recipe, COVER_FOR_CUISINE, FALLBACK_COVER);
  const rating =
    recipe.ratings_count > 0
      ? Number(recipe.average_rating || 0).toFixed(1)
      : null;
  return (
    <button
      type="button"
      onMouseEnter={onHover}
      onClick={onClick}
      className={`w-full flex items-center gap-3 p-2 rounded-2xl text-left transition-colors group ${
        active
          ? "bg-forest-500/8"
          : "bg-cream-50 hover:bg-cream-100 border border-forest-500/6"
      }`}
    >
      <div className="relative h-11 w-11 rounded-xl overflow-hidden bg-cream-200 shrink-0">
        <img
          src={cover}
          alt=""
          draggable={false}
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />
      </div>
      <div className="flex-1 min-w-0 leading-tight">
        <div className="text-[13.5px] text-forest-700 truncate inline-flex items-center gap-1.5">
          <span className="truncate">
            <Highlight text={recipe.title || ""} q={q} />
          </span>
          {recipe.author_username && (
            <span className="text-[11px] text-forest-500/55 font-normal whitespace-nowrap">
              · by{" "}
              <span className="text-forest-500/85">
                <Highlight text={recipe.author_username} q={q} />
              </span>
            </span>
          )}
        </div>
        <div className="mt-0.5 text-[11px] text-forest-500/65 inline-flex items-center gap-2 truncate">
          {recipe.cuisine && (
            <span className="inline-flex items-center gap-1">
              <Soup size={10} className="text-forest-500/55" />
              {recipe.cuisine}
            </span>
          )}
          {recipe.cook_time && (
            <span className="inline-flex items-center gap-1">
              <Clock size={10} className="text-forest-500/55" />
              {recipe.cook_time}
            </span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 text-[11px] text-forest-500/65 shrink-0">
        {Number(recipe.likes_count) > 0 && (
          <span className="inline-flex items-center gap-0.5">
            <Heart size={11} className="text-ember-500" fill="currentColor" />
            {recipe.likes_count}
          </span>
        )}
        {rating && (
          <span className="inline-flex items-center gap-0.5">
            <Sparkles size={10} className="text-butter-400" />
            {rating}
          </span>
        )}
        <ArrowRight
          size={13}
          className={`transition-all ${
            active
              ? "text-forest-700 translate-x-0.5"
              : "text-forest-500/30 group-hover:translate-x-0.5"
          }`}
        />
      </div>
    </button>
  );
}

function CreatorRow({ creator, q, active, onHover, onClick }) {
  const initial = (creator.username?.[0] || "?").toUpperCase();
  return (
    <button
      type="button"
      onMouseEnter={onHover}
      onClick={onClick}
      className={`w-full flex items-center gap-3 p-2 rounded-2xl text-left transition-colors group ${
        active
          ? "bg-forest-500/8"
          : "bg-cream-50 hover:bg-cream-100 border border-forest-500/6"
      }`}
    >
      <div className="relative h-11 w-11 rounded-full overflow-hidden shrink-0 ring-1 ring-forest-500/8">
        {creator.avatar_url ? (
          <img
            src={creator.avatar_url}
            alt=""
            draggable={false}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-ember-400 to-forest-500 text-cream-50 font-serif text-lg">
            {initial}
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0 leading-tight">
        <div className="text-[13.5px] text-forest-700 truncate inline-flex items-center gap-1.5">
          <Highlight text={creator.username || ""} q={q} />
          <ChefHat size={10} className="text-forest-500/55" />
        </div>
        <div className="mt-0.5 text-[11px] text-forest-500/65 truncate">
          {creator.bio
            ? creator.bio
            : creator.location
            ? `from ${creator.location}`
            : "home cook"}
        </div>
      </div>
      <div className="text-[11px] text-forest-500/65 inline-flex items-center gap-1 shrink-0">
        <Heart size={11} className="text-ember-500" fill="currentColor" />
        <span>{creator.followers_count || 0}</span>
        <ArrowRight
          size={13}
          className={`ml-1 transition-all ${
            active
              ? "text-forest-700 translate-x-0.5"
              : "text-forest-500/30 group-hover:translate-x-0.5"
          }`}
        />
      </div>
    </button>
  );
}

function CollectionRow({ c, q, active, onHover, onClick }) {
  // Pick 4 thumbnails — cycle the cuisine cover map.
  const seed = c.cuisine || c.category || c.title || "";
  const sources = Object.values(COVER_FOR_CUISINE);
  const start = Math.abs(hashStr(seed)) % sources.length;
  const thumbs = [0, 1, 2, 3].map((i) => sources[(start + i) % sources.length]);
  return (
    <button
      type="button"
      onMouseEnter={onHover}
      onClick={onClick}
      className={`flex items-center gap-3 p-2 rounded-2xl text-left transition-colors ${
        active
          ? "bg-forest-500/8"
          : "bg-cream-50 hover:bg-cream-100 border border-forest-500/6"
      }`}
    >
      <div className="h-12 w-12 rounded-xl overflow-hidden grid grid-cols-2 gap-px bg-cream-200 shrink-0">
        {thumbs.map((src, i) => (
          <img
            key={i}
            src={src}
            alt=""
            draggable={false}
            loading="lazy"
            className="w-full h-full object-cover pointer-events-none"
          />
        ))}
      </div>
      <div className="flex-1 min-w-0 leading-tight">
        <div className="text-[13px] text-forest-700 truncate">
          <Highlight text={c.title} q={q} />
        </div>
        <div className="text-[11px] text-forest-500/65 mt-0.5">
          {c.count} recipe{c.count === 1 ? "" : "s"}
        </div>
      </div>
    </button>
  );
}

function TagChip({ tag, q, active, onHover, onClick }) {
  return (
    <button
      type="button"
      onMouseEnter={onHover}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12.5px] transition-all ${
        active
          ? "bg-forest-500 text-cream-50 shadow-soft"
          : "bg-cream-50 hover:bg-cream-100 text-forest-700 border border-forest-500/8"
      }`}
    >
      <Hash size={11} className={active ? "text-butter-300" : "text-ember-500"} />
      <span>
        <Highlight text={tag.label} q={q} />
      </span>
      <span
        className={`text-[10.5px] ${
          active ? "text-cream-50/65" : "text-forest-500/50"
        }`}
      >
        {tag.count}
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Highlight matching letters of `q` inside `text` (case-insensitive)  */
/* ------------------------------------------------------------------ */
function Highlight({ text, q }) {
  if (!q || !text) return <>{text}</>;
  const safeQ = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${safeQ})`, "ig"));
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === q.toLowerCase() ? (
          <mark
            key={i}
            className="bg-butter-300/60 text-forest-700 rounded-[3px] px-0.5"
          >
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

function hashStr(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}

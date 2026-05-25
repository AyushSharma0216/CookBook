import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bookmark,
  X,
  Plus,
  Check,
  Globe,
  Lock,
  FolderPlus,
  Sparkles,
  ChevronLeft,
  Heart,
} from "lucide-react";
import { api } from "../lib/api";

/**
 * The cozy "Save to collection" sheet that opens when a user clicks
 * the bookmark on a recipe.
 *
 * Two phases:
 *   1. List — your collections (with check state), a "Quick save" toggle
 *      at the top (toggles the legacy saved_recipe_ids list for the
 *      Profile > Saved tab), and a "Create new collection" entry.
 *   2. Create — inline create form (title, description, visibility).
 *      After creating, the recipe is auto-added and we slide back to
 *      the list with the new collection now checked.
 *
 * Designed to feel like a Pinterest "Save to board" — fast, multi-pick,
 * never modal-on-top-of-modal.
 */
export default function SaveToCollectionModal({
  open,
  recipe,
  initiallySaved = false, // pre-toggled from the recipe page so the quick-save reflects truth
  onClose,
  onChange, // optional — fires after each toggle so the parent can refresh
}) {
  return (
    <AnimatePresence>
      {open && recipe && (
        <SaveToCollectionInner
          recipe={recipe}
          initiallySaved={initiallySaved}
          onClose={onClose}
          onChange={onChange}
        />
      )}
    </AnimatePresence>
  );
}

function SaveToCollectionInner({ recipe, initiallySaved, onClose, onChange }) {
  const [phase, setPhase]                 = useState("list"); // "list" | "create"
  const [collections, setCollections]     = useState(null);   // null while loading
  const [quickSaved, setQuickSaved]       = useState(initiallySaved);
  const [quickInFlight, setQuickInFlight] = useState(false);
  const [busyById, setBusyById]           = useState({});     // { collectionId: bool }
  const [error, setError]                 = useState("");

  /* Lock scroll + esc-to-close while the modal is open */
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  /* Load this recipe's collection-membership state */
  useEffect(() => {
    let alive = true;
    setCollections(null);
    api
      .collectionsForRecipe(recipe.id)
      .then((res) => alive && setCollections(res?.collections || []))
      .catch((err) => alive && setError(err.message || "Couldn't load your collections."));
    return () => {
      alive = false;
    };
  }, [recipe.id]);

  async function toggleQuickSave() {
    if (quickInFlight) return;
    const wasSaved = quickSaved;
    setQuickInFlight(true);
    setQuickSaved(!wasSaved);
    try {
      const res = await api.toggleSave(recipe.id);
      setQuickSaved(!!res.saved);
      onChange?.({ kind: "quick-save", saved: !!res.saved });
    } catch (err) {
      setQuickSaved(wasSaved); // revert
      setError(err.message || "Couldn't save.");
    } finally {
      setQuickInFlight(false);
    }
  }

  async function toggleCollection(c) {
    if (busyById[c.id]) return;
    setBusyById((s) => ({ ...s, [c.id]: true }));
    const wasIn = !!c.contains_recipe;

    // Optimistic update
    setCollections((list) =>
      list.map((x) =>
        x.id === c.id
          ? {
              ...x,
              contains_recipe: !wasIn,
              recipes_count: Math.max(0, (x.recipes_count || 0) + (wasIn ? -1 : 1)),
            }
          : x
      )
    );

    try {
      if (wasIn) {
        await api.removeRecipeFromCollection(c.id, recipe.id);
      } else {
        await api.addRecipeToCollection(c.id, recipe.id);
      }
      onChange?.({ kind: "collection-toggle", collectionId: c.id, contains: !wasIn });
    } catch (err) {
      // revert
      setCollections((list) =>
        list.map((x) =>
          x.id === c.id
            ? {
                ...x,
                contains_recipe: wasIn,
                recipes_count: Math.max(0, (x.recipes_count || 0) + (wasIn ? 1 : -1)),
              }
            : x
        )
      );
      setError(err.message || "Couldn't update collection.");
    } finally {
      setBusyById((s) => ({ ...s, [c.id]: false }));
    }
  }

  /* Called from the inline create form when a new collection is born.
     The backend auto-adds the recipe so we just prepend the response
     to our list with contains_recipe = true. */
  function handleCreated(newCollection) {
    setCollections((list) => [
      { ...newCollection, contains_recipe: true },
      ...(list || []),
    ]);
    setPhase("list");
    onChange?.({
      kind: "collection-created",
      collection: newCollection,
    });
  }

  return createPortal(
    <motion.div
      key="save-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-[85] bg-forest-700/45 backdrop-blur-[6px] flex items-start justify-center pt-[8vh] sm:pt-[10vh] px-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: -18, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -8, scale: 0.99 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md bg-cream-100 rounded-[24px] shadow-float border border-forest-500/10 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Save to collection"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-forest-500/8 bg-cream-50 flex items-center gap-3">
          {phase === "create" ? (
            <button
              onClick={() => setPhase("list")}
              className="h-8 w-8 grid place-items-center rounded-full text-forest-500/65 hover:text-forest-700 hover:bg-cream-100 transition-all -ml-1"
              aria-label="Back"
            >
              <ChevronLeft size={16} />
            </button>
          ) : (
            <Bookmark size={16} className="text-ember-500" fill="currentColor" />
          )}
          <div className="flex-1 leading-tight min-w-0">
            <h2 className="font-serif text-[1.2rem] text-forest-700">
              {phase === "create" ? "New collection" : "Save to collection"}
            </h2>
            {phase === "list" && recipe.title && (
              <p className="text-[11.5px] text-forest-500/65 truncate mt-0.5">
                {recipe.title}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="h-9 w-9 grid place-items-center rounded-full text-forest-500/55 hover:text-forest-700 hover:bg-cream-100 transition-all"
            aria-label="Close"
          >
            <X size={15} />
          </button>
        </div>

        {/* Body */}
        <AnimatePresence mode="wait">
          {phase === "list" ? (
            <motion.div
              key="list"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.18 }}
              className="max-h-[60vh] overflow-y-auto"
            >
              {error && (
                <div className="m-4 rounded-2xl bg-ember-500/10 border border-ember-500/20 text-ember-600 px-3 py-2 text-[12px]">
                  {error}
                </div>
              )}

              {/* Quick-save (toggles legacy saved_recipe_ids) */}
              <div className="px-3 pt-3">
                <button
                  type="button"
                  onClick={toggleQuickSave}
                  disabled={quickInFlight}
                  className={`w-full flex items-center gap-3 p-3 rounded-2xl border text-left transition-all ${
                    quickSaved
                      ? "bg-ember-500/10 border-ember-500/30"
                      : "bg-cream-50 border-forest-500/10 hover:border-forest-500/25"
                  }`}
                >
                  <div
                    className={`h-11 w-11 rounded-xl grid place-items-center shrink-0 ${
                      quickSaved
                        ? "bg-ember-500 text-cream-50"
                        : "bg-cream-100 text-forest-500/70"
                    }`}
                  >
                    <Heart
                      size={17}
                      fill={quickSaved ? "currentColor" : "none"}
                    />
                  </div>
                  <div className="flex-1 min-w-0 leading-tight">
                    <div className="text-[13.5px] text-forest-700 font-medium">
                      Quick save
                    </div>
                    <div className="text-[11px] text-forest-500/65 mt-0.5">
                      Adds to your private "Saved" shelf
                    </div>
                  </div>
                  {quickSaved && (
                    <span className="h-7 w-7 rounded-full bg-ember-500 text-cream-50 grid place-items-center shrink-0">
                      <Check size={13} />
                    </span>
                  )}
                </button>
              </div>

              {/* Divider */}
              <div className="px-5 pt-5 pb-2 text-[10.5px] uppercase tracking-[0.14em] text-forest-500/55">
                Your collections
              </div>

              {/* Collections list */}
              <div className="px-3 pb-3">
                {collections === null && <ListShimmer />}
                {collections !== null && collections.length === 0 && (
                  <div className="text-center px-6 py-7">
                    <p className="font-hand text-ember-500 text-lg">
                      ~ your shelf is empty ~
                    </p>
                    <p className="text-[12.5px] text-forest-500/65 mt-1">
                      Create your first collection below.
                    </p>
                  </div>
                )}
                {collections !== null && collections.length > 0 && (
                  <ul className="space-y-1.5">
                    {collections.map((c) => (
                      <li key={c.id}>
                        <CollectionRow
                          collection={c}
                          busy={!!busyById[c.id]}
                          onToggle={() => toggleCollection(c)}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Create new collection CTA */}
              <div className="px-3 pb-3">
                <button
                  type="button"
                  onClick={() => setPhase("create")}
                  className="w-full flex items-center gap-3 p-3 rounded-2xl border border-dashed border-forest-500/20 hover:border-forest-500/40 hover:bg-cream-50 text-left transition-colors"
                >
                  <div className="h-11 w-11 rounded-xl grid place-items-center bg-forest-500/8 text-forest-700 shrink-0">
                    <FolderPlus size={16} />
                  </div>
                  <div className="flex-1 min-w-0 leading-tight">
                    <div className="text-[13.5px] text-forest-700 font-medium">
                      Create new collection
                    </div>
                    <div className="text-[11px] text-forest-500/65 mt-0.5">
                      Start a new cookbook shelf
                    </div>
                  </div>
                  <Plus size={14} className="text-forest-500/55" />
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="create"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }}
              transition={{ duration: 0.18 }}
            >
              <CreateCollectionForm
                recipe={recipe}
                onCancel={() => setPhase("list")}
                onCreated={handleCreated}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>,
    document.body
  );
}

/* ------------------------------------------------------------------ */
/* Collection row                                                      */
/* ------------------------------------------------------------------ */
function CollectionRow({ collection: c, busy, onToggle }) {
  const checked = !!c.contains_recipe;
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={busy}
      className={`w-full flex items-center gap-3 p-2.5 rounded-2xl border text-left transition-colors ${
        checked
          ? "bg-forest-500/8 border-forest-500/25"
          : "bg-cream-50 border-forest-500/8 hover:border-forest-500/25"
      } ${busy ? "opacity-70" : ""}`}
    >
      <CollectionThumbnail collection={c} />
      <div className="flex-1 min-w-0 leading-tight">
        <div className="text-[13.5px] text-forest-700 font-medium truncate inline-flex items-center gap-1.5">
          {c.title}
          {c.visibility === "private" ? (
            <Lock size={10} className="text-forest-500/55" />
          ) : (
            <Globe size={10} className="text-forest-500/55" />
          )}
        </div>
        <div className="text-[11px] text-forest-500/65 mt-0.5">
          {c.recipes_count || 0} recipe{(c.recipes_count || 0) === 1 ? "" : "s"}
        </div>
      </div>
      <span
        className={`h-7 w-7 rounded-full grid place-items-center shrink-0 transition-all ${
          checked
            ? "bg-forest-700 text-cream-50"
            : "bg-cream-100 text-forest-500/40 border border-forest-500/15"
        }`}
      >
        {checked && <Check size={13} />}
      </span>
    </button>
  );
}

/**
 * Tiny 2x2 thumbnail collage built from the collection's cover image
 * (if set) or a sage-300 placeholder grid.
 */
function CollectionThumbnail({ collection: c }) {
  if (c.cover_image) {
    return (
      <div className="h-11 w-11 rounded-xl overflow-hidden bg-cream-200 shrink-0">
        <img
          src={c.cover_image}
          alt=""
          draggable={false}
          loading="lazy"
          className="w-full h-full object-cover pointer-events-none"
        />
      </div>
    );
  }
  return (
    <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-sage-300/50 to-forest-500/15 grid place-items-center shrink-0 text-forest-700/55">
      <Sparkles size={14} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Loading shimmer for the list                                        */
/* ------------------------------------------------------------------ */
function ListShimmer() {
  return (
    <ul className="space-y-1.5">
      {[0, 1, 2].map((i) => (
        <li
          key={i}
          className="flex items-center gap-3 p-2.5 rounded-2xl border border-forest-500/6 bg-cream-50"
        >
          <div className="h-11 w-11 rounded-xl bg-cream-200 shimmer shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-2/3 rounded-full bg-cream-200 shimmer" />
            <div className="h-2.5 w-1/3 rounded-full bg-cream-200 shimmer" />
          </div>
          <div className="h-7 w-7 rounded-full bg-cream-200 shimmer shrink-0" />
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* Inline "Create new collection" form                                 */
/* ------------------------------------------------------------------ */
function CreateCollectionForm({ recipe, onCancel, onCreated }) {
  const [title, setTitle]             = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility]   = useState("public");
  const [saving, setSaving]           = useState(false);
  const [error, setError]             = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    setError("");
    try {
      const res = await api.createCollection({
        title: title.trim(),
        description: description.trim() || null,
        visibility,
        // Pre-seed the collection with this recipe so the user doesn't
        // have to tap a second checkbox after creating.
        recipe_ids: [recipe.id],
      });
      onCreated(res.collection);
    } catch (err) {
      setError(err.message || "Couldn't create collection.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="px-5 sm:px-6 py-5 space-y-3.5">
      {error && (
        <div className="rounded-xl bg-ember-500/10 border border-ember-500/20 text-ember-600 px-3 py-2 text-[12px]">
          {error}
        </div>
      )}

      <div>
        <label className="block text-[11px] uppercase tracking-wider text-forest-500/65 mb-1.5">
          Title
        </label>
        <input
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Late Night Comfort Meals"
          maxLength={80}
          className="w-full bg-cream-50 border border-forest-500/10 rounded-2xl px-4 h-11 text-[14px] text-forest-700 placeholder:text-forest-500/55 outline-none focus:border-forest-500/30 transition-colors"
        />
      </div>

      <div>
        <label className="block text-[11px] uppercase tracking-wider text-forest-500/65 mb-1.5">
          Description{" "}
          <span className="text-forest-500/40 normal-case tracking-normal">
            optional
          </span>
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          maxLength={300}
          placeholder="A short note about this shelf…"
          className="w-full resize-none bg-cream-50 border border-forest-500/10 rounded-2xl px-4 py-3 text-[13.5px] text-forest-700 placeholder:text-forest-500/55 outline-none focus:border-forest-500/30 transition-colors"
        />
      </div>

      <div>
        <label className="block text-[11px] uppercase tracking-wider text-forest-500/65 mb-1.5">
          Visibility
        </label>
        <div className="grid grid-cols-2 gap-2">
          <VisibilityChoice
            active={visibility === "public"}
            icon={Globe}
            title="Public"
            hint="Anyone can browse"
            onClick={() => setVisibility("public")}
          />
          <VisibilityChoice
            active={visibility === "private"}
            icon={Lock}
            title="Private"
            hint="Only you can see it"
            onClick={() => setVisibility("private")}
          />
        </div>
      </div>

      <div className="pt-2 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 h-10 rounded-full text-[13px] text-forest-500/75 hover:bg-cream-100 hover:text-forest-700 transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!title.trim() || saving}
          className={`px-5 h-10 rounded-full text-[13px] font-medium transition-all inline-flex items-center gap-1.5 ${
            title.trim() && !saving
              ? "bg-ember-500 hover:bg-ember-600 text-white shadow-soft hover:-translate-y-0.5"
              : "bg-cream-200 text-forest-500/40 cursor-not-allowed"
          }`}
        >
          {saving ? "Creating…" : "Create & save"}
          {!saving && <Sparkles size={12} />}
        </button>
      </div>
    </form>
  );
}

function VisibilityChoice({ active, icon: Icon, title, hint, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-start gap-2 p-3 rounded-2xl border text-left transition-colors ${
        active
          ? "bg-forest-500/8 border-forest-500/30"
          : "bg-cream-50 border-forest-500/10 hover:border-forest-500/25"
      }`}
    >
      <span
        className={`h-8 w-8 rounded-xl grid place-items-center shrink-0 ${
          active
            ? "bg-forest-700 text-cream-50"
            : "bg-cream-100 text-forest-500/65"
        }`}
      >
        <Icon size={12} />
      </span>
      <div className="leading-tight">
        <div className="text-[12.5px] text-forest-700 font-medium">{title}</div>
        <div className="text-[10.5px] text-forest-500/65 mt-0.5">{hint}</div>
      </div>
    </button>
  );
}

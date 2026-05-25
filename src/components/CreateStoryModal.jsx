import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Image as ImageIcon,
  Type as TypeIcon,
  BookOpen,
  UploadCloud,
  Trash2,
  Sparkles,
  Clock,
  Check,
} from "lucide-react";
import { api } from "../lib/api";

const COVER_FOR_CUISINE = {
  Indian:
    "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=600&q=80",
  Italian:
    "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=600&q=80",
  Mexican:
    "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80",
  Chinese:
    "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=600&q=80",
  Japanese:
    "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=600&q=80",
  Thai:
    "https://images.unsplash.com/photo-1559314809-0d155014e29e?auto=format&fit=crop&w=600&q=80",
  Mediterranean:
    "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80",
  American:
    "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80",
  French:
    "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=600&q=80",
};

const TYPES = [
  { key: "photo",  label: "Photo",  icon: ImageIcon, hint: "Snap from your kitchen" },
  { key: "text",   label: "Text",   icon: TypeIcon,  hint: "A quick thought" },
  { key: "recipe", label: "Recipe", icon: BookOpen,  hint: "Share a recipe" },
];

const GRADIENTS = [
  { key: "sunset", class: "bg-gradient-to-br from-ember-500 via-ember-600 to-forest-700" },
  { key: "forest", class: "bg-gradient-to-br from-forest-700 via-forest-500 to-sage-300" },
  { key: "butter", class: "bg-gradient-to-br from-butter-300 via-ember-400 to-ember-500" },
  { key: "rose",   class: "bg-gradient-to-br from-rose-300 via-ember-500 to-forest-700" },
  { key: "noir",   class: "bg-gradient-to-br from-forest-700 via-[#1c2e25] to-[#0e1612]" },
];

const EMOJI_PALETTE = ["🍜", "🔥", "✨", "🍝", "🌶️", "☕", "🍞", "🍵", "🧀", "🥕"];

/**
 * Six caption font styles. The Tailwind classes here are the SAME ones
 * the StoryViewer reads via fontClass(), so what the user sees in the
 * editor is exactly what their viewers see.
 */
export const CAPTION_FONTS = {
  serif:  { label: "Editorial",   sample: "Aa", className: "font-serif"             },
  hand:   { label: "Handwritten", sample: "Aa", className: "font-hand text-[1.25em]" },
  bold:   { label: "Bold",        sample: "AA", className: "font-sans font-bold uppercase tracking-[0.16em]" },
  mono:   { label: "Typewriter",  sample: "Aa", className: "font-mono tracking-tight" },
  italic: { label: "Italic",      sample: "Aa", className: "font-serif italic" },
  tag:    { label: "Tag",         sample: "#a", className: "font-sans font-medium lowercase tracking-wide" },
};

export function captionClassName(font) {
  return CAPTION_FONTS[font]?.className || CAPTION_FONTS.serif.className;
}

/** Default caption position when nothing is dragged yet: bottom-center. */
export const DEFAULT_CAPTION_STYLE = {
  font: "serif",
  x: 0.5,
  y: 0.82,
  rotation: 0,
};

export default function CreateStoryModal({ open, user, initialTab = "photo", onClose, onCreated }) {
  return (
    <AnimatePresence>
      {open && (
        <Inner
          user={user}
          initialTab={initialTab}
          onClose={onClose}
          onCreated={onCreated}
        />
      )}
    </AnimatePresence>
  );
}

function Inner({ user, initialTab, onClose, onCreated }) {
  const [tab, setTab] = useState(
    initialTab === "live" ? "photo" : initialTab
  );

  const [image, setImage]       = useState("");
  const [caption, setCaption]   = useState("");
  const [textBody, setTextBody] = useState("");
  const [bg, setBg]             = useState("sunset");

  // Caption styling — font + drag position + rotation. Applies to
  // photo and recipe stories where the caption sits on top of media.
  const [captionStyle, setCaptionStyle] = useState(DEFAULT_CAPTION_STYLE);

  // Recipe-mode
  const [myRecipes, setMyRecipes] = useState(null);
  const [pickedRecipe, setPickedRecipe] = useState(null);

  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState("");
  const fileInputRef = useRef(null);

  /* Lock scroll + esc */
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

  /* Lazy-load my recipes when the recipe tab opens */
  useEffect(() => {
    if (tab !== "recipe" || myRecipes !== null) return;
    api
      .myRecipes()
      .then((res) => setMyRecipes(res?.recipes || []))
      .catch(() => setMyRecipes([]));
  }, [tab, myRecipes]);

  async function pickImage(file) {
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setError("Image must be under 6 MB.");
      return;
    }
    setError("");
    try {
      const dataUrl = await resizeImage(file, 1080, 0.82);
      setImage(dataUrl);
    } catch {
      setError("Couldn't read that image.");
    }
  }

  function appendEmoji(e) {
    setCaption((c) => (c.length < 260 ? c + e : c));
  }

  const canSubmit = (() => {
    if (saving) return false;
    if (tab === "photo")  return !!image;
    if (tab === "text")   return textBody.trim().length > 0;
    if (tab === "recipe") return !!pickedRecipe;
    return false;
  })();

  async function submit() {
    if (!canSubmit) return;
    setSaving(true);
    setError("");
    try {
      let payload;
      // Only attach caption_style when there's actually a caption AND
      // the type supports overlay positioning (photo / recipe).
      const styleForCaption =
        caption.trim() && tab !== "text" ? captionStyle : null;

      if (tab === "photo") {
        payload = {
          media_type: "photo",
          media_url: image,
          caption: caption.trim() || null,
          caption_style: styleForCaption,
        };
      } else if (tab === "text") {
        payload = {
          media_type: "text",
          text_body: textBody.trim(),
          bg_gradient: bg,
          caption: caption.trim() || null,
        };
      } else if (tab === "recipe") {
        payload = {
          media_type: "recipe",
          recipe_id: pickedRecipe.id,
          caption: caption.trim() || null,
          caption_style: styleForCaption,
        };
      }
      const res = await api.createStory(payload);
      setSaving(false);
      onCreated?.(res?.story);
    } catch (err) {
      setError(err.message || "Couldn't post your story.");
      setSaving(false);
    }
  }

  const initial = (user?.username?.[0] || "?").toUpperCase();

  return createPortal(
    <motion.div
      key="create-story"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-[92] bg-forest-700/45 backdrop-blur-[6px] grid place-items-start pt-[6vh] sm:pt-[8vh] px-4 overflow-y-auto"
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
        aria-label="Share a story"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-forest-500/8 bg-cream-50 flex items-center gap-3">
          <Sparkles size={15} className="text-ember-500" />
          <div className="leading-tight">
            <h2 className="font-serif text-[1.2rem] text-forest-700">
              Share a cooking moment
            </h2>
            <p className="text-[11.5px] text-forest-500/65">
              Disappears in 24 hours · @{user?.username || "you"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="ml-auto h-9 w-9 grid place-items-center rounded-full text-forest-500/55 hover:text-forest-700 hover:bg-cream-100 transition-all"
            aria-label="Close"
          >
            <X size={15} />
          </button>
        </div>

        {/* Type tabs */}
        <div className="px-3 sm:px-4 pt-3 pb-2 border-b border-forest-500/8 bg-cream-50 flex items-center gap-1 overflow-x-auto scrollbar-thin">
          {TYPES.map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                  active
                    ? "bg-forest-700 text-cream-50 shadow-soft"
                    : "text-forest-500/75 hover:bg-cream-100 hover:text-forest-700"
                }`}
              >
                <Icon
                  size={12}
                  className={active ? "text-butter-300" : "text-ember-500"}
                />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Body — switches per type */}
        <div className="px-5 sm:px-6 py-5 max-h-[60vh] overflow-y-auto">
          {error && (
            <div className="mb-3 rounded-xl bg-ember-500/10 border border-ember-500/20 text-ember-600 px-3 py-2 text-[12px]">
              {error}
            </div>
          )}

          {tab === "photo" && (
            <div className="space-y-3">
              {image ? (
                <EditablePreviewFrame
                  onRemove={() => setImage("")}
                  ringClass="ring-ember-500/30"
                  caption={caption}
                  captionStyle={captionStyle}
                  onCaptionStyleChange={setCaptionStyle}
                >
                  <img
                    src={image}
                    alt=""
                    draggable={false}
                    className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                  />
                </EditablePreviewFrame>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full aspect-[4/5] max-h-[400px] mx-auto rounded-2xl border-2 border-dashed border-ember-500/25 bg-gradient-to-br from-cream-50 to-butter-300/15 hover:border-ember-500/45 transition-colors flex flex-col items-center justify-center gap-2 text-forest-500/65"
                >
                  <UploadCloud size={26} className="text-ember-500" />
                  <span className="text-[13px] text-forest-700 font-medium">
                    Pick a photo
                  </span>
                  <span className="text-[11.5px]">
                    JPG / PNG · vertical works best
                  </span>
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => pickImage(e.target.files?.[0])}
              />

              <CaptionInput
                value={caption}
                onChange={setCaption}
                onPickEmoji={appendEmoji}
              />

              {caption.trim() && (
                <CaptionStyleToolbar
                  style={captionStyle}
                  onChange={setCaptionStyle}
                />
              )}
            </div>
          )}

          {/* TEXT */}
          {tab === "text" && (
            <div className="space-y-3">
              <div
                className={`relative rounded-2xl aspect-[4/5] max-h-[420px] mx-auto overflow-hidden grid place-items-center px-6 py-6 ${
                  GRADIENTS.find((g) => g.key === bg)?.class
                }`}
              >
                <Sparkles
                  size={16}
                  className="absolute top-3 right-3 text-cream-50/55"
                />
                <p className="font-serif italic text-cream-50 text-[1.5rem] leading-snug text-center drop-shadow">
                  {textBody.trim() ? `"${textBody}"` : `"your thought goes here"`}
                </p>
                {caption && (
                  <p className="absolute inset-x-4 bottom-4 text-cream-50/85 text-[12px] text-center font-hand">
                    {caption}
                  </p>
                )}
              </div>

              <textarea
                value={textBody}
                onChange={(e) => setTextBody(e.target.value)}
                rows={3}
                maxLength={240}
                placeholder="A line worth sharing…"
                className="w-full resize-none bg-cream-50 border border-forest-500/10 rounded-2xl px-4 py-3 text-[14px] text-forest-700 placeholder:text-forest-500/55 outline-none focus:border-forest-500/30 transition-colors"
              />

              <div>
                <p className="text-[11px] uppercase tracking-wider text-forest-500/65 mb-1.5">
                  Background
                </p>
                <div className="flex gap-2">
                  {GRADIENTS.map((g) => (
                    <button
                      key={g.key}
                      onClick={() => setBg(g.key)}
                      aria-label={`Background ${g.key}`}
                      className={`h-9 w-9 rounded-full ${g.class} ${
                        bg === g.key
                          ? "ring-2 ring-forest-700 ring-offset-2 ring-offset-cream-50"
                          : "ring-1 ring-forest-500/10"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <CaptionInput
                value={caption}
                onChange={setCaption}
                onPickEmoji={appendEmoji}
                placeholder="Optional caption / signature"
              />
            </div>
          )}

          {/* RECIPE */}
          {tab === "recipe" && (
            <div className="space-y-3">
              <p className="text-[12.5px] text-forest-500/70">
                Pick a recipe to feature. We'll auto-generate the story card.
              </p>
              {myRecipes === null && (
                <div className="space-y-2">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="h-16 rounded-2xl bg-cream-100 border border-forest-500/6 animate-pulse"
                    />
                  ))}
                </div>
              )}
              {myRecipes && myRecipes.length === 0 && (
                <div className="rounded-2xl border border-forest-500/8 bg-cream-50 p-5 text-center">
                  <p className="font-hand text-ember-500 text-base">
                    ~ no recipes yet ~
                  </p>
                  <p className="text-[12.5px] text-forest-500/65 mt-1">
                    Publish one first, then come back to share it as a story.
                  </p>
                </div>
              )}
              {myRecipes && myRecipes.length > 0 && (
                <ul className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                  {myRecipes.map((r) => {
                    const active = pickedRecipe?.id === r.id;
                    return (
                      <li key={r.id}>
                        <button
                          onClick={() => setPickedRecipe(r)}
                          className={`w-full flex items-center gap-3 p-2.5 rounded-2xl border text-left transition-all ${
                            active
                              ? "border-forest-500/40 bg-forest-500/8"
                              : "border-forest-500/8 bg-cream-50 hover:border-forest-500/20"
                          }`}
                        >
                          <div className="h-12 w-12 rounded-xl overflow-hidden bg-cream-200 shrink-0">
                            <img
                              src={
                                COVER_FOR_CUISINE[r.cuisine] ||
                                COVER_FOR_CUISINE.Indian
                              }
                              alt=""
                              draggable={false}
                              loading="lazy"
                              className="w-full h-full object-cover pointer-events-none"
                            />
                          </div>
                          <div className="flex-1 min-w-0 leading-tight">
                            <div className="text-[13.5px] text-forest-700 truncate">
                              {r.title}
                            </div>
                            <div className="text-[11px] text-forest-500/65 inline-flex items-center gap-1.5 mt-0.5">
                              {r.cuisine && <span>{r.cuisine}</span>}
                              {r.cook_time && (
                                <>
                                  <span>·</span>
                                  <span className="inline-flex items-center gap-1">
                                    <Clock size={10} />
                                    {r.cook_time}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                          {active && (
                            <span className="h-7 w-7 rounded-full bg-forest-700 text-cream-50 grid place-items-center shrink-0">
                              <Check size={12} />
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              <CaptionInput
                value={caption}
                onChange={setCaption}
                onPickEmoji={appendEmoji}
                placeholder="Add a note for your viewers"
              />

              {caption.trim() && (
                <CaptionStyleToolbar
                  style={captionStyle}
                  onChange={setCaptionStyle}
                />
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-forest-500/8 bg-cream-50 flex items-center gap-3">
          <span className="text-[11.5px] text-forest-500/55">
            Vanishes after 24 hours.
          </span>
          <button
            onClick={onClose}
            className="ml-auto px-4 h-10 rounded-full text-[13px] text-forest-500/75 hover:bg-cream-100 hover:text-forest-700 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={!canSubmit}
            className={`px-5 h-10 rounded-full text-[13px] font-medium transition-all inline-flex items-center gap-1.5 ${
              canSubmit
                ? "bg-ember-500 hover:bg-ember-600 text-white shadow-soft hover:-translate-y-0.5"
                : "bg-cream-200 text-forest-500/40 cursor-not-allowed"
            }`}
          >
            <Sparkles size={12} />
            {saving ? "Posting…" : "Share"}
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body
  );
}

/* ------------------------------------------------------------------ */
/* Caption input + small emoji picker rail                            */
/* ------------------------------------------------------------------ */
function CaptionInput({ value, onChange, onPickEmoji, placeholder }) {
  return (
    <div>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={260}
        placeholder={placeholder || "Caption…"}
        className="w-full bg-cream-50 border border-forest-500/10 rounded-2xl px-4 h-11 text-[13.5px] text-forest-700 placeholder:text-forest-500/55 outline-none focus:border-forest-500/30 transition-colors"
      />
      <div className="mt-2 flex items-center gap-1.5 flex-wrap">
        {EMOJI_PALETTE.map((e) => (
          <button
            key={e}
            type="button"
            onClick={() => onPickEmoji(e)}
            className="h-8 w-8 grid place-items-center rounded-full hover:bg-cream-100 text-[15px] transition-colors"
          >
            {e}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Image resize helper (mirrors the one in Profile/Photo flows)        */
/* ------------------------------------------------------------------ */
/* ------------------------------------------------------------------ */
/* Editable preview frame — photo/recipe story with a draggable +     */
/* rotatable caption layer floating on top                             */
/* ------------------------------------------------------------------ */
function EditablePreviewFrame({
  children,
  caption,
  captionStyle,
  onCaptionStyleChange,
  onRemove,
  ringClass = "",
}) {
  const frameRef = useRef(null);

  return (
    <div
      ref={frameRef}
      className={`relative rounded-2xl overflow-hidden aspect-[4/5] max-h-[420px] mx-auto bg-cream-200 ring-2 select-none ${ringClass}`}
    >
      {children}

      {caption && (
        <DraggableCaption
          text={caption}
          style={captionStyle}
          onStyleChange={onCaptionStyleChange}
          frameRef={frameRef}
        />
      )}

      {onRemove && (
        <button
          onClick={onRemove}
          className="absolute top-2 right-2 h-8 w-8 grid place-items-center rounded-full bg-forest-700/80 text-cream-50 backdrop-blur-sm hover:bg-forest-700 z-20"
          aria-label="Remove media"
        >
          <Trash2 size={13} />
        </button>
      )}
    </div>
  );
}

/**
 * The caption itself — absolutely positioned at (style.x, style.y) as
 * fractions of the parent frame, rotated by style.rotation degrees, and
 * draggable via pointer events. Touch + mouse both supported.
 *
 * Why pointer events and not framer-motion drag:
 *   We need normalized 0..1 coordinates that survive between edit/view
 *   even when the two containers have different pixel sizes. Computing
 *   our own deltas vs the frame's bounding rect gives us that for free.
 */
function DraggableCaption({ text, style, onStyleChange, frameRef }) {
  const dragging = useRef(false);

  function onPointerDown(e) {
    e.preventDefault();
    e.stopPropagation();
    const frame = frameRef.current;
    if (!frame) return;
    dragging.current = true;
    const rect = frame.getBoundingClientRect();
    const startMouse = { x: e.clientX, y: e.clientY };
    const startPos = { x: style.x, y: style.y };

    function onMove(ev) {
      if (!dragging.current) return;
      const dx = (ev.clientX - startMouse.x) / rect.width;
      const dy = (ev.clientY - startMouse.y) / rect.height;
      onStyleChange({
        ...style,
        x: clamp(startPos.x + dx, 0.06, 0.94),
        y: clamp(startPos.y + dy, 0.06, 0.94),
      });
    }
    function onUp() {
      dragging.current = false;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  return (
    <div
      onPointerDown={onPointerDown}
      className={`absolute z-10 px-3 py-1 text-cream-50 cursor-grab active:cursor-grabbing leading-tight text-center max-w-[88%] ${captionClassName(
        style.font
      )} text-[1.15rem] drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]`}
      style={{
        left: `${(style.x ?? 0.5) * 100}%`,
        top: `${(style.y ?? 0.82) * 100}%`,
        transform: `translate(-50%, -50%) rotate(${style.rotation ?? 0}deg)`,
        touchAction: "none",
      }}
    >
      {/* Subtle dashed outline only while in the editor */}
      <span className="relative inline-block before:absolute before:inset-[-6px_-10px] before:rounded-md before:border before:border-dashed before:border-cream-50/35 before:pointer-events-none">
        {style.font === "tag" ? `#${text.replace(/\s+/g, "")}` : text}
      </span>
    </div>
  );
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

/* ------------------------------------------------------------------ */
/* Caption styling toolbar — font picker + rotation slider + reset    */
/* ------------------------------------------------------------------ */
function CaptionStyleToolbar({ style, onChange }) {
  return (
    <div className="rounded-2xl bg-cream-50 border border-forest-500/10 p-3 space-y-3">
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] uppercase tracking-wider text-forest-500/65">
            Font style
          </span>
          <button
            type="button"
            onClick={() => onChange(DEFAULT_CAPTION_STYLE)}
            className="text-[10.5px] text-ember-500 hover:text-ember-600 transition-colors"
          >
            Reset position
          </button>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
          {Object.entries(CAPTION_FONTS).map(([key, def]) => {
            const active = style.font === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onChange({ ...style, font: key })}
                className={`shrink-0 flex flex-col items-center justify-center min-w-[58px] h-14 px-3 rounded-xl border transition-colors ${
                  active
                    ? "bg-forest-700 text-cream-50 border-forest-700 shadow-soft"
                    : "bg-cream-50 text-forest-700 border-forest-500/10 hover:border-forest-500/30"
                }`}
              >
                <span className={`${def.className} text-[16px] leading-none`}>
                  {def.sample}
                </span>
                <span
                  className={`text-[9.5px] uppercase tracking-wider mt-1 ${
                    active ? "text-butter-300" : "text-forest-500/65"
                  }`}
                >
                  {def.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] uppercase tracking-wider text-forest-500/65">
            Rotation
          </span>
          <span className="text-[11px] text-forest-500/65 tabular-nums">
            {Math.round(style.rotation ?? 0)}°
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onChange({
                ...style,
                rotation: clamp((style.rotation ?? 0) - 5, -180, 180),
              })
            }
            className="h-8 w-8 grid place-items-center rounded-full bg-cream-100 hover:bg-cream-200 text-forest-700 text-sm"
            aria-label="Rotate left"
          >
            ⟲
          </button>
          <input
            type="range"
            min={-180}
            max={180}
            step={1}
            value={style.rotation ?? 0}
            onChange={(e) =>
              onChange({ ...style, rotation: Number(e.target.value) })
            }
            className="flex-1 accent-ember-500"
          />
          <button
            type="button"
            onClick={() =>
              onChange({
                ...style,
                rotation: clamp((style.rotation ?? 0) + 5, -180, 180),
              })
            }
            className="h-8 w-8 grid place-items-center rounded-full bg-cream-100 hover:bg-cream-200 text-forest-700 text-sm"
            aria-label="Rotate right"
          >
            ⟳
          </button>
          <button
            type="button"
            onClick={() => onChange({ ...style, rotation: 0 })}
            className="text-[10.5px] text-forest-500/65 hover:text-forest-700 px-1.5"
          >
            0°
          </button>
        </div>
      </div>

      <p className="text-[10.5px] text-forest-500/55 leading-snug pt-0.5">
        Drag the caption on the photo to position it · this is exactly how
        your viewers will see it.
      </p>
    </div>
  );
}

function resizeImage(file, maxWidth = 1080, quality = 0.82) {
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

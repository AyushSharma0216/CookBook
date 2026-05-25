import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  User as UserIcon,
  AlignLeft,
  MapPin,
  Quote,
  Heart,
  Plus,
  Check,
  ArrowRight,
  Camera,
  Trash2,
} from "lucide-react";
import { api, ApiError } from "../lib/api";
import { BasilLeaf } from "./FoodIllustrations";

/**
 * Edit Profile modal.
 *
 * Reads the user's current profile values into form state, lets the user edit
 * them, PATCHes `/api/auth/me` on save, and calls `onSaved(user)` with the
 * fresh user object so the parent page can refresh its view.
 */
export default function EditProfileModal({ open, onClose, user, onSaved }) {
  const [form, setForm] = useState({
    username: "",
    bio: "",
    location: "",
    quote: "",
    about: "",
    obsessed_with: "",
    favorite_tools: ["", "", ""],
    avatar_url: "",
  });
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [photoProcessing, setPhotoProcessing] = useState(false);

  // Hydrate form whenever the modal opens or user changes
  useEffect(() => {
    if (!open || !user) return;
    const tools = Array.isArray(user.favorite_tools) ? user.favorite_tools : [];
    setForm({
      username: user.username || "",
      bio: user.bio || "",
      location: user.location || "",
      quote: user.quote || "",
      about: user.about || "",
      obsessed_with: user.obsessed_with || "",
      favorite_tools: [tools[0] || "", tools[1] || "", tools[2] || ""],
      avatar_url: user.avatar_url || "",
    });
    setErrors({});
    setGeneralError("");
    setSuccess(false);
  }, [open, user]);

  // Close on Escape, lock body scroll
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  const update = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const updateTool = (i) => (e) =>
    setForm((f) => ({
      ...f,
      favorite_tools: f.favorite_tools.map((t, idx) =>
        idx === i ? e.target.value : t
      ),
    }));

  /**
   * Read a picked image file, center-crop it to a square, downscale to 256px,
   * convert to JPEG at 82% quality, and stash the resulting base64 data URL
   * on the form state. Keeps the payload well under 500KB.
   */
  async function handlePhotoChange(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setGeneralError("Please pick an image file.");
      return;
    }
    setPhotoProcessing(true);
    setGeneralError("");
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (evt) => resolve(evt.target.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const img = await new Promise((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = reject;
        i.src = dataUrl;
      });
      const SIZE = 256;
      const canvas = document.createElement("canvas");
      canvas.width = SIZE;
      canvas.height = SIZE;
      const ctx = canvas.getContext("2d");
      const minDim = Math.min(img.width, img.height);
      const sx = (img.width - minDim) / 2;
      const sy = (img.height - minDim) / 2;
      ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, SIZE, SIZE);
      const resized = canvas.toDataURL("image/jpeg", 0.82);
      setForm((f) => ({ ...f, avatar_url: resized }));
    } catch (err) {
      setGeneralError("Couldn't load that image. Try another one.");
    } finally {
      setPhotoProcessing(false);
    }
  }

  const removePhoto = () => setForm((f) => ({ ...f, avatar_url: "" }));

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    setGeneralError("");
    setSubmitting(true);
    try {
      const payload = {
        username: form.username,
        bio: form.bio,
        location: form.location,
        quote: form.quote,
        about: form.about,
        obsessed_with: form.obsessed_with,
        favorite_tools: form.favorite_tools.filter((t) => t.trim()),
        avatar_url: form.avatar_url,
      };
      const res = await api.updateProfile(payload);
      setSuccess(true);
      onSaved?.(res.user);
      setTimeout(() => onClose(), 900);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.errors || {});
        if (!err.errors || Object.keys(err.errors).length === 0) {
          setGeneralError(err.message);
        }
      } else {
        setGeneralError("Couldn't save changes. Try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-forest-700/60 backdrop-blur-sm z-[60]"
          />

          {/* modal */}
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="fixed inset-0 z-[70] grid place-items-center p-4 pointer-events-none"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-profile-title"
          >
            <div className="relative w-full max-w-2xl bg-cream-50 rounded-[1.75rem] shadow-float border border-forest-500/10 overflow-hidden pointer-events-auto max-h-[90vh] flex flex-col">
              {/* header */}
              <div className="relative px-6 sm:px-8 pt-6 pb-4 bg-cream-200 border-b border-forest-500/10 overflow-hidden">
                <div className="absolute -top-3 -right-3 w-20 opacity-50">
                  <BasilLeaf />
                </div>
                <p className="font-hand text-ember-500 text-xl">
                  ~ make it yours ~
                </p>
                <h2
                  id="edit-profile-title"
                  className="font-serif text-2xl sm:text-[1.75rem] text-forest-700 leading-tight mt-1"
                >
                  Edit your <span className="italic text-ember-500">profile</span>
                </h2>

                <button
                  onClick={onClose}
                  aria-label="Close"
                  className="absolute top-5 right-5 h-9 w-9 grid place-items-center rounded-full bg-cream-50 hover:bg-white text-forest-700 hover:text-ember-500 shadow-soft transition-colors"
                >
                  <X size={16} />
                </button>
              </div>

              {/* success */}
              {success ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center justify-center text-center px-8 py-14"
                >
                  <div className="h-16 w-16 rounded-full bg-forest-500 grid place-items-center text-cream-50 mb-4">
                    <Check size={26} />
                  </div>
                  <h3 className="font-serif text-2xl text-forest-700">
                    Saved!
                  </h3>
                  <p className="text-[13px] text-forest-500/70 mt-1.5 max-w-xs">
                    Your kitchen profile just got a little more you.
                  </p>
                </motion.div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="flex-1 overflow-y-auto px-6 sm:px-8 py-6 space-y-4"
                >
                  {generalError && (
                    <div className="rounded-2xl bg-ember-500/10 border border-ember-500/25 text-ember-600 text-[13px] px-4 py-2.5">
                      {generalError}
                    </div>
                  )}

                  {/* Profile photo */}
                  <div className="bg-cream-100 rounded-2xl p-4 flex items-center gap-4">
                    <div className="relative h-20 w-20 rounded-full overflow-hidden shrink-0 ring-2 ring-cream-50 shadow-soft">
                      {form.avatar_url ? (
                        <img
                          src={form.avatar_url}
                          alt="Profile preview"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-ember-400 to-forest-500 grid place-items-center text-cream-50 font-serif text-3xl">
                          {(form.username?.[0] || "?").toUpperCase()}
                        </div>
                      )}
                      {photoProcessing && (
                        <div className="absolute inset-0 bg-forest-700/60 grid place-items-center">
                          <div className="h-6 w-6 rounded-full border-2 border-cream-50/30 border-t-cream-50 animate-spin" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-medium text-forest-700">
                        Profile photo
                      </p>
                      <p className="text-[11.5px] text-forest-500/65 mt-0.5">
                        Square image, auto-resized to 256×256
                      </p>
                      <div className="mt-2.5 flex items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 bg-forest-700 hover:bg-forest-600 text-cream-50 px-3.5 py-1.5 rounded-full text-[12px] font-medium transition-colors cursor-pointer">
                          <Camera size={12} />
                          {form.avatar_url ? "Change photo" : "Upload photo"}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={handlePhotoChange}
                            className="sr-only"
                          />
                        </label>
                        {form.avatar_url && (
                          <button
                            type="button"
                            onClick={removePhoto}
                            className="inline-flex items-center gap-1.5 text-ember-500 hover:text-ember-600 text-[12px] font-medium transition-colors"
                          >
                            <Trash2 size={12} />
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <Field
                    label="Display name"
                    icon={UserIcon}
                    placeholder="e.g. Aarav Sharma"
                    value={form.username}
                    onChange={update("username")}
                    error={errors.username?.[0]}
                    maxLength={30}
                  />

                  <FieldArea
                    label="Short bio"
                    icon={AlignLeft}
                    placeholder="Comfort food enthusiast & midnight pasta specialist."
                    value={form.bio}
                    onChange={update("bio")}
                    maxLength={160}
                    rows={2}
                    error={errors.bio?.[0]}
                  />

                  <div className="grid sm:grid-cols-2 gap-4">
                    <Field
                      label="Location"
                      icon={MapPin}
                      placeholder="Delhi, India"
                      value={form.location}
                      onChange={update("location")}
                      maxLength={80}
                      error={errors.location?.[0]}
                    />
                    <Field
                      label="Favorite quote"
                      icon={Quote}
                      placeholder="Food should feel like home."
                      value={form.quote}
                      onChange={update("quote")}
                      maxLength={120}
                      error={errors.quote?.[0]}
                    />
                  </div>

                  <FieldArea
                    label="About me"
                    icon={AlignLeft}
                    placeholder="Engineer by degree, cook by choice. I love turning everyday ingredients into comforting meals…"
                    value={form.about}
                    onChange={update("about")}
                    maxLength={600}
                    rows={4}
                    error={errors.about?.[0]}
                  />

                  {/* Kitchen shelf */}
                  <div>
                    <label className="flex items-center gap-1.5 text-[12.5px] font-medium text-forest-700 mb-1.5">
                      <Plus size={12} className="text-forest-500/55" />
                      Favorite kitchen tools
                    </label>
                    <div className="grid sm:grid-cols-3 gap-2.5">
                      {form.favorite_tools.map((tool, i) => (
                        <input
                          key={i}
                          type="text"
                          value={tool}
                          onChange={updateTool(i)}
                          placeholder={
                            i === 0
                              ? "Chef Knife"
                              : i === 1
                                ? "Cast Iron Pan"
                                : "Espresso Maker"
                          }
                          maxLength={40}
                          className="bg-cream-100 border border-forest-500/10 hover:border-forest-500/20 focus:border-ember-500/50 focus:bg-white outline-none rounded-full px-4 py-2.5 text-[13.5px] placeholder:text-forest-500/40 transition-all"
                        />
                      ))}
                    </div>
                    <p className="text-[11px] text-forest-500/55 mt-1.5">
                      Show off three tools you can't cook without.
                    </p>
                  </div>

                  <Field
                    label="Currently obsessed with"
                    icon={Heart}
                    placeholder="Mushroom ramen & garlic butter everything"
                    value={form.obsessed_with}
                    onChange={update("obsessed_with")}
                    maxLength={120}
                    error={errors.obsessed_with?.[0]}
                  />

                  <div className="flex items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="text-[13.5px] text-forest-500/70 hover:text-forest-700 transition-colors px-3 py-2"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-2 bg-ember-500 hover:bg-ember-600 disabled:bg-ember-500/50 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-full text-[13.5px] font-medium transition-all hover:-translate-y-0.5 shadow-soft"
                    >
                      {submitting ? "Saving…" : "Save changes"}
                      {!submitting && <ArrowRight size={14} />}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ */
function Field({ label, icon: Icon, value, onChange, placeholder, error, maxLength }) {
  return (
    <label className="block">
      <span className="block text-[12.5px] font-medium text-forest-700 mb-1.5">
        {label}
      </span>
      <span className="relative block">
        <span className="absolute inset-y-0 left-3.5 grid place-items-center text-forest-500/55">
          <Icon size={14} />
        </span>
        <input
          type="text"
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          maxLength={maxLength}
          className={`w-full bg-cream-100 border outline-none rounded-full pl-10 pr-4 py-2.5 text-[13.5px] placeholder:text-forest-500/40 transition-all ${
            error
              ? "border-ember-500/60 focus:border-ember-500 focus:bg-white"
              : "border-forest-500/10 hover:border-forest-500/20 focus:border-ember-500/50 focus:bg-white"
          }`}
        />
      </span>
      {error && (
        <span className="block mt-1 ml-3 text-[11.5px] text-ember-600">
          {error}
        </span>
      )}
    </label>
  );
}

function FieldArea({ label, icon: Icon, value, onChange, placeholder, error, rows = 3, maxLength }) {
  return (
    <label className="block">
      <span className="block text-[12.5px] font-medium text-forest-700 mb-1.5">
        {label}
      </span>
      <div className="relative">
        <span className="absolute top-3 left-3.5 text-forest-500/55">
          <Icon size={14} />
        </span>
        <textarea
          value={value}
          onChange={onChange}
          rows={rows}
          placeholder={placeholder}
          maxLength={maxLength}
          className={`w-full bg-cream-100 border outline-none rounded-2xl pl-10 pr-4 py-2.5 text-[13.5px] placeholder:text-forest-500/40 transition-all resize-none leading-relaxed ${
            error
              ? "border-ember-500/60 focus:border-ember-500 focus:bg-white"
              : "border-forest-500/10 hover:border-forest-500/20 focus:border-ember-500/50 focus:bg-white"
          }`}
        />
        {maxLength && (
          <span className="absolute bottom-2.5 right-4 text-[11px] text-forest-500/50">
            {(value || "").length}/{maxLength}
          </span>
        )}
      </div>
      {error && (
        <span className="block mt-1 ml-3 text-[11.5px] text-ember-600">
          {error}
        </span>
      )}
    </label>
  );
}

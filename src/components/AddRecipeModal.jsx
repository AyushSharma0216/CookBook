import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Clock,
  ChefHat,
  Tag,
  ImageIcon,
  AlignLeft,
  Soup,
  ArrowRight,
  Check,
} from "lucide-react";
import { BasilLeaf } from "./FoodIllustrations";

const categoryOptions = [
  "Indian",
  "Italian",
  "Comfort food",
  "Healthy",
  "Desserts",
  "Quick meals",
  "Vegan",
  "Family classic",
];

const difficulties = ["Easy", "Medium", "Hard"];

export default function AddRecipeModal({ open, onClose }) {
  const [form, setForm] = useState({
    title: "",
    description: "",
    cookTime: "",
    difficulty: "Easy",
    category: "Indian",
    image: "",
    ingredients: "",
  });
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Close on Escape + lock body scroll while open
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

  // Reset state when closed
  useEffect(() => {
    if (!open) {
      const t = setTimeout(() => {
        setForm({
          title: "",
          description: "",
          cookTime: "",
          difficulty: "Easy",
          category: "Indian",
          image: "",
          ingredients: "",
        });
        setSuccess(false);
        setSubmitting(false);
      }, 300);
      return () => clearTimeout(t);
    }
  }, [open]);

  const update = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSubmitting(true);
    // No backend endpoint yet — fake a short delay so the success animation
    // feels real. Replace with `await api.createRecipe(form)` when ready.
    await new Promise((r) => setTimeout(r, 700));
    setSubmitting(false);
    setSuccess(true);
    setTimeout(() => onClose(), 1300);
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
            aria-labelledby="addrec-title"
          >
            <div className="relative w-full max-w-xl bg-cream-50 rounded-[1.75rem] shadow-float border border-forest-500/10 overflow-hidden pointer-events-auto max-h-[90vh] flex flex-col">
              {/* header */}
              <div className="relative px-6 sm:px-8 pt-6 pb-4 bg-cream-200 border-b border-forest-500/10 overflow-hidden">
                <div className="absolute -top-3 -right-3 w-20 opacity-50">
                  <BasilLeaf />
                </div>
                <p className="font-hand text-ember-500 text-xl">
                  ~ share what you cooked ~
                </p>
                <h2
                  id="addrec-title"
                  className="font-serif text-2xl sm:text-[1.75rem] text-forest-700 leading-tight mt-1"
                >
                  Add a new{" "}
                  <span className="italic text-ember-500">recipe</span>
                </h2>

                <button
                  onClick={onClose}
                  aria-label="Close"
                  className="absolute top-5 right-5 h-9 w-9 grid place-items-center rounded-full bg-cream-50 hover:bg-white text-forest-700 hover:text-ember-500 shadow-soft transition-colors"
                >
                  <X size={16} />
                </button>
              </div>

              {/* success state */}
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
                    Recipe saved!
                  </h3>
                  <p className="text-[13px] text-forest-500/70 mt-1.5 max-w-xs">
                    Your kitchen just got a little fuller. It'll show up in your
                    feed in a moment.
                  </p>
                </motion.div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="flex-1 overflow-y-auto px-6 sm:px-8 py-6 space-y-4"
                >
                  {/* Title */}
                  <Field
                    label="Recipe name"
                    icon={Soup}
                    placeholder="e.g. Grandma's coconut chutney"
                    value={form.title}
                    onChange={update("title")}
                    required
                  />

                  {/* Description */}
                  <FieldArea
                    label="A line about it"
                    icon={AlignLeft}
                    placeholder="What makes this dish special?"
                    value={form.description}
                    onChange={update("description")}
                    rows={2}
                  />

                  {/* Cook time + Difficulty */}
                  <div className="grid grid-cols-2 gap-3">
                    <Field
                      label="Cook time"
                      icon={Clock}
                      placeholder="35 min"
                      value={form.cookTime}
                      onChange={update("cookTime")}
                    />
                    <SelectField
                      label="Difficulty"
                      icon={ChefHat}
                      value={form.difficulty}
                      onChange={update("difficulty")}
                      options={difficulties}
                    />
                  </div>

                  {/* Category */}
                  <SelectField
                    label="Category"
                    icon={Tag}
                    value={form.category}
                    onChange={update("category")}
                    options={categoryOptions}
                  />

                  {/* Image URL */}
                  <Field
                    label="Photo URL"
                    icon={ImageIcon}
                    type="url"
                    placeholder="https://… (optional, pick later)"
                    value={form.image}
                    onChange={update("image")}
                  />

                  {/* Ingredients */}
                  <FieldArea
                    label="Ingredients (one per line)"
                    icon={Soup}
                    placeholder="2 cups rice&#10;1 tsp ghee&#10;a pinch of saffron"
                    value={form.ingredients}
                    onChange={update("ingredients")}
                    rows={4}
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
                      disabled={submitting || !form.title.trim()}
                      className="inline-flex items-center gap-2 bg-ember-500 hover:bg-ember-600 disabled:bg-ember-500/50 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-full text-[13.5px] font-medium transition-all hover:-translate-y-0.5 shadow-soft"
                    >
                      {submitting ? "Saving…" : "Save recipe"}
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
function Field({ label, icon: Icon, type = "text", value, onChange, placeholder, required }) {
  return (
    <label className="block">
      <span className="block text-[12.5px] font-medium text-forest-700 mb-1.5">
        {label}{required && <span className="text-ember-500 ml-0.5">*</span>}
      </span>
      <span className="relative block">
        <span className="absolute inset-y-0 left-3.5 grid place-items-center text-forest-500/55">
          <Icon size={14} />
        </span>
        <input
          type={type}
          value={value}
          onChange={onChange}
          required={required}
          placeholder={placeholder}
          className="w-full bg-cream-100 border border-forest-500/10 hover:border-forest-500/20 focus:border-ember-500/50 focus:bg-white outline-none rounded-full pl-10 pr-4 py-2.5 text-[13.5px] placeholder:text-forest-500/40 transition-all"
        />
      </span>
    </label>
  );
}

function FieldArea({ label, icon: Icon, value, onChange, placeholder, rows = 3 }) {
  return (
    <label className="block">
      <span className="block text-[12.5px] font-medium text-forest-700 mb-1.5">
        {label}
      </span>
      <span className="relative block">
        <span className="absolute top-3 left-3.5 text-forest-500/55">
          <Icon size={14} />
        </span>
        <textarea
          value={value}
          onChange={onChange}
          rows={rows}
          placeholder={placeholder}
          className="w-full bg-cream-100 border border-forest-500/10 hover:border-forest-500/20 focus:border-ember-500/50 focus:bg-white outline-none rounded-2xl pl-10 pr-4 py-2.5 text-[13.5px] placeholder:text-forest-500/40 transition-all resize-none leading-relaxed"
        />
      </span>
    </label>
  );
}

function SelectField({ label, icon: Icon, value, onChange, options }) {
  return (
    <label className="block">
      <span className="block text-[12.5px] font-medium text-forest-700 mb-1.5">
        {label}
      </span>
      <span className="relative block">
        <span className="absolute inset-y-0 left-3.5 grid place-items-center text-forest-500/55">
          <Icon size={14} />
        </span>
        <select
          value={value}
          onChange={onChange}
          className="w-full appearance-none bg-cream-100 border border-forest-500/10 hover:border-forest-500/20 focus:border-ember-500/50 focus:bg-white outline-none rounded-full pl-10 pr-9 py-2.5 text-[13.5px] text-forest-700 transition-all cursor-pointer"
        >
          {options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        <svg
          className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-forest-500/50"
          width="10"
          height="6"
          viewBox="0 0 10 6"
          fill="none"
        >
          <path
            d="M1 1L5 5L9 1"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </label>
  );
}

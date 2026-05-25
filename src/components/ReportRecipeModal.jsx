import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Flag, X, ChefHat } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { REPORT_REASONS } from "../lib/reportReasons";
import { pickRecipeCover } from "../lib/recipeCover";

function useDebouncedValue(value, delayMs = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);
  return debounced;
}

export default function ReportRecipeModal({ open, recipe, onClose }) {
  return (
    <AnimatePresence>
      {open && recipe && (
        <ReportRecipeInner recipe={recipe} onClose={onClose} />
      )}
    </AnimatePresence>
  );
}

function ReportRecipeInner({ recipe, onClose }) {
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [phase, setPhase] = useState("form");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [statusLoading, setStatusLoading] = useState(true);
  const [canReport, setCanReport] = useState(true);
  const submitLock = useRef(false);

  const debouncedDescription = useDebouncedValue(description, 500);
  const cover = pickRecipeCover(recipe);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  useEffect(() => {
    let alive = true;
    setStatusLoading(true);
    api
      .recipeReportStatus(recipe.id)
      .then((data) => {
        if (!alive) return;
        setCanReport(data.can_report !== false);
        if (data.already_reported) setPhase("done");
      })
      .catch(() => {
        if (alive) setCanReport(true);
      })
      .finally(() => alive && setStatusLoading(false));
    return () => {
      alive = false;
    };
  }, [recipe.id]);

  const handleSubmit = useCallback(async () => {
    if (!reason || submitLock.current || submitting) return;
    submitLock.current = true;
    setSubmitting(true);
    setError("");
    try {
      await api.reportRecipe(recipe.id, {
        reason,
        description: debouncedDescription.trim() || undefined,
      });
      setPhase("done");
    } catch (err) {
      submitLock.current = false;
      setError(
        err instanceof ApiError
          ? err.message
          : "Couldn't send your report. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }, [reason, debouncedDescription, recipe.id, submitting]);

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-recipe-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-forest-700/45 backdrop-blur-[2px]"
        aria-label="Close"
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full sm:max-w-md bg-cream-50 rounded-t-[1.75rem] sm:rounded-[1.75rem] shadow-card border border-forest-500/10 overflow-hidden max-h-[92vh] flex flex-col"
      >
        <div className="flex items-center justify-between px-5 sm:px-6 pt-5 pb-3 border-b border-forest-500/8">
          <div className="flex items-center gap-2">
          <span className="h-9 w-9 rounded-full bg-forest-500/10 grid place-items-center text-forest-600">
            <Flag size={16} />
          </span>
          <h2 id="report-recipe-title" className="font-serif text-xl text-forest-700">
            Report recipe
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="h-9 w-9 grid place-items-center rounded-full text-forest-500/60 hover:bg-cream-100 hover:text-forest-700 transition-colors"
          aria-label="Close"
        >
          <X size={18} />
        </button>
        </div>

        <div className="px-5 sm:px-6 pb-6 overflow-y-auto">
          {phase === "done" ? (
            <DoneState onClose={onClose} />
          ) : statusLoading ? (
            <p className="text-[13px] text-forest-500/65 py-8 text-center">
              Loading…
            </p>
          ) : !canReport ? (
            <p className="text-[13px] text-forest-500/70 py-6 text-center leading-relaxed">
              You can&apos;t report your own recipe.
            </p>
          ) : (
            <ReportForm
              recipe={recipe}
              cover={cover}
              reason={reason}
              setReason={setReason}
              description={description}
              setDescription={setDescription}
              error={error}
              submitting={submitting}
              onSubmit={handleSubmit}
            />
          )}
        </div>
      </motion.div>
    </motion.div>,
    document.body
  );
}

function ReportForm({
  recipe,
  cover,
  reason,
  setReason,
  description,
  setDescription,
  error,
  submitting,
  onSubmit,
}) {
  return (
    <>
      <div className="flex gap-3 p-3 rounded-2xl bg-cream-100/90 border border-forest-500/8">
        {cover ? (
          <img
            src={cover}
            alt=""
            className="h-16 w-16 rounded-xl object-cover shrink-0"
          />
        ) : (
          <div className="h-16 w-16 rounded-xl bg-forest-500/10 shrink-0 grid place-items-center text-forest-500/50 font-serif text-lg">
            {(recipe.title?.[0] || "?").toUpperCase()}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="font-serif text-[1.05rem] text-forest-700 leading-snug line-clamp-2">
            {recipe.title}
          </p>
          <p className="mt-1 text-[11.5px] text-forest-500/65 inline-flex items-center gap-1">
            <ChefHat size={11} />
            {recipe.author_username || recipe.author || "Chef"}
          </p>
        </div>
      </div>

      <p className="mt-4 text-[12.5px] text-forest-500/70 leading-relaxed">
        Help us keep CookBook warm and trustworthy. Your report stays private.
      </p>

      <fieldset className="mt-5 space-y-2">
        <legend className="text-[12px] font-medium text-forest-600 uppercase tracking-wide mb-1">
          What&apos;s wrong?
        </legend>
        {REPORT_REASONS.map((r) => (
          <label
            key={r.id}
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl border cursor-pointer transition-all ${
              reason === r.id
                ? "border-forest-500/35 bg-cream-100 shadow-soft"
                : "border-forest-500/10 bg-cream-50/80 hover:border-forest-500/20"
            }`}
          >
            <input
              type="radio"
              name="report-reason"
              value={r.id}
              checked={reason === r.id}
              onChange={() => setReason(r.id)}
              className="accent-forest-600"
            />
            <span className="text-[13.5px] text-forest-700">{r.label}</span>
          </label>
        ))}
      </fieldset>

      <label className="block mt-5">
        <span className="text-[12px] font-medium text-forest-600">
          Tell us more…{" "}
          <span className="font-normal text-forest-500/55">(optional)</span>
        </span>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={1000}
          rows={3}
          placeholder="A few details help our moderators…"
          className="mt-2 w-full resize-none rounded-2xl border border-forest-500/12 bg-cream-100/80 px-4 py-3 text-[13.5px] text-forest-700 placeholder:text-forest-500/40 focus:outline-none focus:ring-2 focus:ring-forest-500/20"
        />
      </label>

      {error && (
        <p className="mt-3 text-[12.5px] text-ember-600 bg-ember-500/10 border border-ember-500/20 rounded-xl px-3 py-2">
          {error}
        </p>
      )}

      <button
        type="button"
        disabled={!reason || submitting}
        onClick={onSubmit}
        className="mt-5 w-full h-11 rounded-full bg-forest-600 text-cream-50 text-[14px] font-medium shadow-soft hover:bg-forest-700 disabled:opacity-45 disabled:cursor-not-allowed transition-all"
      >
        {submitting ? "Sending…" : "Submit report"}
      </button>
    </>
  );
}

function DoneState({ onClose }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      className="py-8 text-center"
    >
      <p className="text-3xl mb-3" aria-hidden="true">
        🍲
      </p>
      <p className="font-serif text-xl text-forest-700 leading-snug">
        Thanks for helping keep CookBook safe &amp; cozy
      </p>
      <p className="mt-2 text-[13px] text-forest-500/70 max-w-xs mx-auto leading-relaxed">
        We&apos;ll review this recipe soon.
      </p>
      <button
        type="button"
        onClick={onClose}
        className="mt-6 h-10 px-6 rounded-full border border-forest-500/15 text-[13px] font-medium text-forest-700 hover:bg-cream-100 transition-colors"
      >
        Done
      </button>
    </motion.div>
  );
}

import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, X } from "lucide-react";

/**
 * Reusable "are you sure?" modal — used for destructive admin actions.
 *
 *   <ConfirmModal
 *     open={open}
 *     title="Delete this recipe?"
 *     description="This can't be undone. The recipe will be removed for everyone."
 *     confirmLabel="Delete"
 *     tone="danger"
 *     onCancel={() => setOpen(false)}
 *     onConfirm={async () => { ... }}
 *   />
 *
 * Body can also be replaced via `children` for richer flows (e.g.
 * adding a "reason" input before banning).
 */
export default function ConfirmModal({
  open,
  title = "Are you sure?",
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "danger", // "danger" | "primary"
  busy = false,
  onCancel,
  onConfirm,
  children,
}) {
  const confirmCls =
    tone === "danger"
      ? "bg-ember-500 hover:bg-ember-600 text-white"
      : "bg-forest-500 hover:bg-forest-600 text-cream-50";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="scrim"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] grid place-items-center bg-forest-800/55 backdrop-blur-sm px-4"
          onClick={onCancel}
        >
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md bg-cream-50 rounded-3xl shadow-float border border-forest-500/10 p-6"
          >
            <button
              type="button"
              onClick={onCancel}
              aria-label="Close"
              className="absolute top-4 right-4 h-8 w-8 grid place-items-center rounded-full text-forest-500/70 hover:bg-cream-100 transition-colors"
            >
              <X size={15} />
            </button>

            <div className="flex items-start gap-3">
              <div
                className={`h-10 w-10 rounded-2xl grid place-items-center shrink-0 ${
                  tone === "danger"
                    ? "bg-ember-500/10 text-ember-500"
                    : "bg-forest-500/10 text-forest-700"
                }`}
              >
                <AlertTriangle size={17} />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-serif text-xl text-forest-700 leading-tight">
                  {title}
                </h3>
                {description && (
                  <p className="mt-1.5 text-[13.5px] text-forest-500/75 leading-relaxed">
                    {description}
                  </p>
                )}
              </div>
            </div>

            {children && <div className="mt-5">{children}</div>}

            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onCancel}
                disabled={busy}
                className="px-4 py-2.5 rounded-full text-[13px] font-medium text-forest-700 hover:bg-cream-100 transition-colors disabled:opacity-60"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={busy}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-[13px] font-medium transition-all shadow-soft hover:shadow-card disabled:opacity-60 disabled:cursor-not-allowed ${confirmCls}`}
              >
                {busy && (
                  <motion.span
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                    className="h-3.5 w-3.5 rounded-full border-2 border-white/40 border-t-white"
                  />
                )}
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

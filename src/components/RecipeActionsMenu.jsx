import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { MoreHorizontal, Flag } from "lucide-react";
import { useAuth } from "../lib/auth";
import ReportRecipeModal from "./ReportRecipeModal";

/**
 * Subtle three-dot menu with "Report recipe" for cards and detail headers.
 */
export default function RecipeActionsMenu({
  recipe,
  className = "",
  iconClassName = "",
  onReportOpen,
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    function onDoc(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  if (!recipe?.id && !recipe?.title) return null;

  const normalized = {
    id: recipe.id,
    title: recipe.title || "Recipe",
    author_username: recipe.author_username || recipe.author,
    author: recipe.author,
    photos: recipe.photos,
    cover_index: recipe.cover_index,
    cuisine: recipe.cuisine,
    image: recipe.image,
  };

  function openReport() {
    setOpen(false);
    if (!user) {
      navigate("/login");
      return;
    }
    onReportOpen?.();
    setReportOpen(true);
  }

  return (
    <>
      <div ref={rootRef} className={`relative ${className}`}>
        <button
          type="button"
          aria-label="Recipe options"
          aria-expanded={open}
          onClick={(e) => {
            e.stopPropagation();
            setOpen((v) => !v);
          }}
          className={`h-8 w-8 grid place-items-center rounded-full text-forest-500/55 hover:text-forest-700 hover:bg-cream-100/90 transition-all ${iconClassName}`}
        >
          <MoreHorizontal size={16} />
        </button>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -4 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 top-full mt-1.5 z-30 min-w-[168px] py-1.5 rounded-2xl bg-cream-50 border border-forest-500/10 shadow-card"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={openReport}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] text-forest-700 hover:bg-cream-100 transition-colors"
              >
                <Flag size={14} className="text-forest-500/70 shrink-0" />
                Report recipe
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <ReportRecipeModal
        open={reportOpen}
        recipe={normalized}
        onClose={() => setReportOpen(false)}
      />
    </>
  );
}

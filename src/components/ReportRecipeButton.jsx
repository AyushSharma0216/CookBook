import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Flag } from "lucide-react";
import { useAuth } from "../lib/auth";
import ReportRecipeModal from "./ReportRecipeModal";

/** Subtle flag icon — opens report modal (no three-dot menu). */
export default function ReportRecipeButton({
  recipe,
  className = "",
  iconClassName = "",
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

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

  return (
    <>
      <button
        type="button"
        aria-label="Report recipe"
        title="Report recipe"
        onClick={(e) => {
          e.stopPropagation();
          if (!user) {
            navigate("/login");
            return;
          }
          setOpen(true);
        }}
        className={
          className ||
          `h-8 w-8 grid place-items-center rounded-full text-forest-500/50 hover:text-forest-700 hover:bg-cream-100/90 transition-all ${iconClassName}`
        }
      >
        <Flag size={15} />
      </button>
      <ReportRecipeModal
        open={open}
        recipe={normalized}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Plus, ChefHat, Type as TypeIcon, Sparkles } from "lucide-react";
import { useAuth } from "../lib/auth";

/**
 * Universal floating "+" speed-dial.
 *
 * Renders the main "+" button at the bottom-right of the viewport with
 * three sub-actions (Recipe / Post / Story) that fan out in a
 * quarter-arc around it on hover or tap.
 *
 * Designed to be a drop-in on any signed-in page — usage is just:
 *
 *     <FabSpeedDial />
 *
 * The defaults route as follows:
 *   - Recipe → /recipes/new       (full recipe editor)
 *   - Post   → /community         (with state.compose = "post")
 *   - Story  → /community         (with state.compose = "story")
 *
 * On the Community page itself we pass overrides so Post/Story open the
 * local CreatePostModal instead of bouncing through navigation.
 *
 * The FAB hides automatically when there's no signed-in user — pass
 * `forceShow` to bypass that check.
 */
export default function FabSpeedDial({
  onAddRecipe,
  onAddPost,
  onAddStory,
  forceShow = false,
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const closeTimer = useRef(null);

  /* Default destinations — used when the parent doesn't override.
     Story dispatches a global event so any page with a mounted
     CreateStoryModal can open it locally without navigation. */
  const handleRecipe = onAddRecipe || (() => navigate("/recipes/new"));
  const handlePost =
    onAddPost ||
    (() => navigate("/community", { state: { compose: "post" } }));
  const handleStory =
    onAddStory ||
    (() => {
      // The event is `cancelable: true`. A page that mounts a
      // CreateStoryModal listens for this event and calls
      // preventDefault(), which we read back via `defaultPrevented`.
      // If no page handled it, fall back to navigating to community.
      const evt = new CustomEvent("cookbook:openStory", { cancelable: true });
      window.dispatchEvent(evt);
      if (!evt.defaultPrevented) {
        navigate("/community", { state: { compose: "story" } });
      }
    });

  /* Open on hover. Closing is delayed so the cursor can travel from
     the main "+" to a sub-button through the dead arc space. */
  const cancelClose = () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };
  const openNow = () => {
    cancelClose();
    setOpen(true);
  };
  const scheduleClose = () => {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpen(false), 240);
  };

  useEffect(() => cancelClose, []);

  /* Tap outside dismisses on touch devices */
  useEffect(() => {
    if (!open) return;
    function onDoc(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  if (!user && !forceShow) return null;

  const R = 90; // radial distance from FAB centre to sub-button centre, px
  const actions = [
    {
      key: "recipe",
      label: "New recipe",
      angle: 90, // straight above the +
      icon: ChefHat,
      iconColor: "text-cream-50",
      bg: "bg-ember-500 hover:bg-ember-600",
      onClick: handleRecipe,
    },
    {
      key: "post",
      label: "New post",
      angle: 135, // upper-left diagonal
      icon: TypeIcon,
      iconColor: "text-cream-50",
      bg: "bg-forest-500 hover:bg-forest-700",
      onClick: handlePost,
    },
    {
      key: "story",
      label: "New story",
      angle: 180, // straight left
      icon: Sparkles,
      iconColor: "text-butter-300",
      bg: "bg-forest-700 hover:bg-forest-500",
      onClick: handleStory,
    },
  ];

  return (
    <div
      ref={containerRef}
      onMouseEnter={openNow}
      onMouseLeave={scheduleClose}
      className="fixed bottom-6 right-6 sm:bottom-8 sm:right-8 z-40"
    >
      {actions.map((a, i) => {
        const rad = (a.angle * Math.PI) / 180;
        const xOff = Math.cos(rad) * R;
        const yOff = -Math.sin(rad) * R; // CSS y grows downward
        const Icon = a.icon;
        return (
          <motion.button
            key={a.key}
            type="button"
            onClick={() => {
              a.onClick();
              setOpen(false);
            }}
            onMouseEnter={openNow}
            onMouseLeave={scheduleClose}
            aria-label={a.label}
            initial={false}
            animate={
              open
                ? { x: xOff, y: yOff, opacity: 1, scale: 1 }
                : { x: 0, y: 0, opacity: 0, scale: 0.35 }
            }
            transition={{
              type: "spring",
              stiffness: 420,
              damping: 28,
              delay: open ? i * 0.04 : (actions.length - 1 - i) * 0.025,
            }}
            // FAB is 56px on mobile / 64px on sm+, sub-button is 48px,
            // so inset is 4px / 8px to center under the main "+".
            className={`group absolute right-1 bottom-1 sm:right-2 sm:bottom-2 h-12 w-12 rounded-full grid place-items-center shadow-soft transition-colors duration-200 ${a.bg}`}
            style={{ pointerEvents: open ? "auto" : "none" }}
          >
            <Icon size={17} className={a.iconColor} />
            <span className="pointer-events-none absolute right-[110%] top-1/2 -translate-y-1/2 mr-1 bg-forest-700 text-cream-50 text-[11px] font-medium px-2.5 py-1 rounded-full whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-soft">
              {a.label}
            </span>
          </motion.button>
        );
      })}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onMouseEnter={openNow}
        onFocus={openNow}
        aria-label={open ? "Close create menu" : "Open create menu"}
        aria-expanded={open}
        className="group relative h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-ember-500 hover:bg-ember-600 text-cream-50 grid place-items-center shadow-float hover:scale-110 active:scale-95 transition-all duration-300"
      >
        {!open && (
          <span className="absolute inset-0 rounded-full bg-ember-500/40 animate-ping opacity-75 -z-10" />
        )}
        <Plus
          size={26}
          strokeWidth={2.5}
          className={`transition-transform duration-300 ${
            open ? "rotate-45" : "group-hover:rotate-90"
          }`}
        />
      </button>
    </div>
  );
}

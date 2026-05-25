import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { User as UserIcon, LogOut } from "lucide-react";

export default function ProfileMenu({ user, onSignOut }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const ref = useRef(null);

  // Close on outside click — only listen while the menu is actually open
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const initial = (user?.username?.[0] || "?").toUpperCase();

  const handleSignOut = async () => {
    setOpen(false);
    await onSignOut();
    navigate("/");
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Open profile menu"
        className="h-10 w-10 rounded-full overflow-hidden ring-2 ring-cream-50 hover:ring-ember-500/30 transition-all hover:shadow-soft cursor-pointer"
      >
        {user?.avatar_url ? (
          <img
            src={user.avatar_url}
            alt={user?.username || "Profile"}
            draggable={false}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover pointer-events-none"
          />
        ) : (
          <span className="w-full h-full bg-gradient-to-br from-ember-400 to-forest-500 grid place-items-center text-cream-50 text-[14px] font-semibold pointer-events-none">
            {initial}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="absolute right-0 top-12 w-64 rounded-3xl bg-cream-50 border border-forest-500/10 shadow-float overflow-hidden z-50"
          >
            {/* user card header */}
            <div className="p-4 flex items-center gap-3 bg-cream-100 border-b border-forest-500/8">
              <div className="h-11 w-11 rounded-full overflow-hidden shrink-0">
                {user?.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt={user?.username || "Profile"}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-ember-400 to-forest-500 grid place-items-center text-cream-50 text-[14px] font-semibold">
                    {initial}
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <div className="text-[14px] font-medium text-forest-700 truncate">
                  {user?.username || "—"}
                </div>
                <div className="text-[11.5px] text-forest-500/65 truncate">
                  {user?.email || ""}
                </div>
              </div>
            </div>

            {/* menu items */}
            <ul className="py-2">
              <MenuItem
                icon={UserIcon}
                label="My profile"
                onClick={() => {
                  setOpen(false);
                  navigate("/profile");
                }}
              />
              <div className="my-1 mx-3 h-px bg-forest-500/10" />
              <MenuItem
                icon={LogOut}
                label="Sign out"
                onClick={handleSignOut}
                variant="danger"
              />
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MenuItem({ icon: Icon, label, onClick, variant }) {
  return (
    <li>
      <button
        type="button"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onClick?.(e);
        }}
        className={`w-full flex items-center gap-3 px-4 py-2.5 text-[13.5px] transition-colors cursor-pointer ${
          variant === "danger"
            ? "text-ember-600 hover:bg-ember-500/8"
            : "text-forest-700 hover:bg-forest-500/5"
        }`}
      >
        <Icon
          size={15}
          className={variant === "danger" ? "text-ember-500" : "text-forest-500/70"}
        />
        {label}
      </button>
    </li>
  );
}

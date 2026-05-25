import { useEffect, useMemo, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  ChefHat,
  Users,
  MessageSquare,
  Flag,
  ScrollText,
  Search,
  Bell,
  Menu,
  X,
  LogOut,
  ChevronRight,
  Shield,
  Lightbulb,
} from "lucide-react";
import { useAuth } from "../../lib/auth";
import ThemeToggle from "../ThemeToggle";

/* ------------------------------------------------------------------ */
/* NAV CONFIG                                                          */
/* ------------------------------------------------------------------ */
const NAV = [
  { to: "/admin",            label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/recipes",    label: "Recipes",   icon: ChefHat },
  { to: "/admin/community",  label: "Community", icon: MessageSquare },
  { to: "/admin/tips",       label: "Kitchen tips", icon: Lightbulb },
  { to: "/admin/users",      label: "Users",     icon: Users },
  { to: "/admin/reports",    label: "Reports",   icon: Flag },
  { to: "/admin/logs",       label: "Activity",  icon: ScrollText },
];

/**
 * Admin shell — Linear/Notion-style sidebar + glassy topbar.
 *
 * Layout:
 *   ┌──────────┬─────────────────────────────────────────┐
 *   │ Sidebar  │  TopBar (search · theme · profile)      │
 *   │  (16rem) ├─────────────────────────────────────────┤
 *   │   nav    │  <Outlet />                             │
 *   └──────────┴─────────────────────────────────────────┘
 *
 * On mobile the sidebar collapses into a slide-in drawer triggered by
 * the hamburger. Theme transitions, focus rings, and shadow glow all
 * inherit from the global tokens in index.css.
 */
export default function AdminLayout({ children, title, subtitle, actions }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close the drawer whenever route changes
  useEffect(() => {
    const close = () => setMobileOpen(false);
    window.addEventListener("popstate", close);
    return () => window.removeEventListener("popstate", close);
  }, []);

  const initial = useMemo(
    () => (user?.username?.[0] || "A").toUpperCase(),
    [user]
  );

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-cream-100 text-forest-700">
      {/* ============ SIDEBAR (desktop) ============ */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col border-r border-forest-500/10 bg-cream-50/70 backdrop-blur-xl z-40">
        <SidebarContent onNavigate={() => setMobileOpen(false)} />
      </aside>

      {/* ============ SIDEBAR (mobile drawer) ============ */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              key="scrim"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="lg:hidden fixed inset-0 bg-forest-800/40 backdrop-blur-sm z-40"
            />
            <motion.aside
              key="drawer"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="lg:hidden fixed inset-y-0 left-0 w-72 bg-cream-50 border-r border-forest-500/10 z-50 flex flex-col"
            >
              <SidebarContent onNavigate={() => setMobileOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* ============ MAIN COLUMN ============ */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        {/* TopBar */}
        <header className="sticky top-0 z-30 bg-cream-50/70 backdrop-blur-xl border-b border-forest-500/10">
          <div className="flex items-center gap-3 px-4 sm:px-6 h-16">
            {/* Mobile menu */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden h-10 w-10 grid place-items-center rounded-full border border-forest-500/15 text-forest-700 hover:bg-forest-500/5 transition-colors"
            >
              <Menu size={18} />
            </button>

            {/* Search — non-functional placeholder for now, hook up later */}
            <div className="relative flex-1 max-w-xl">
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-forest-500/55"
              />
              <input
                type="text"
                placeholder="Search recipes, users, reports…  (⌘K)"
                onFocus={(e) => e.target.blur()}
                className="w-full pl-10 pr-3 py-2.5 rounded-full bg-cream-100 border border-forest-500/10 hover:border-forest-500/25 focus:border-ember-500/40 focus:bg-cream-50 outline-none text-[13.5px] text-forest-700 placeholder:text-forest-500/45 transition-all"
              />
            </div>

            <div className="flex-1 lg:flex-initial" />

            <ThemeToggle />

            <button
              type="button"
              aria-label="Notifications"
              className="relative h-10 w-10 grid place-items-center rounded-full border border-forest-500/15 text-forest-700 hover:bg-forest-500/5 transition-colors"
            >
              <Bell size={16} />
              <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-ember-500 ring-2 ring-cream-50" />
            </button>

            {/* Admin chip */}
            <div className="hidden sm:flex items-center gap-2 pl-3 pr-1 py-1 rounded-full bg-cream-100 border border-forest-500/10">
              <span className="h-7 w-7 rounded-full bg-gradient-to-br from-ember-400 to-forest-500 grid place-items-center text-cream-50 text-[12px] font-semibold">
                {initial}
              </span>
              <span className="text-[12.5px] text-forest-700 font-medium pr-1.5 truncate max-w-[120px]">
                {user?.username || "Admin"}
              </span>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              title="Sign out"
              className="h-10 w-10 grid place-items-center rounded-full border border-forest-500/15 text-forest-700 hover:bg-ember-500 hover:border-ember-500 hover:text-white transition-colors"
            >
              <LogOut size={16} />
            </button>
          </div>

          {/* Page title row */}
          {(title || actions) && (
            <div className="px-4 sm:px-6 pb-5 pt-1 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 border-t border-forest-500/5">
              <div className="min-w-0">
                {title && (
                  <h1 className="font-serif text-2xl sm:text-3xl text-forest-700 leading-tight">
                    {title}
                  </h1>
                )}
                {subtitle && (
                  <p className="mt-1 text-[13px] text-forest-500/70">
                    {subtitle}
                  </p>
                )}
              </div>
              {actions && (
                <div className="flex items-center gap-2 flex-wrap">{actions}</div>
              )}
            </div>
          )}
        </header>

        {/* Content */}
        <main className="flex-1 px-4 sm:px-6 py-6 pb-16">{children}</main>
      </div>
    </div>
  );

  function SidebarContent({ onNavigate }) {
    return (
      <>
        {/* Brand */}
        <div className="px-5 pt-5 pb-3 flex items-center gap-2.5">
          <span className="h-9 w-9 rounded-xl bg-gradient-to-br from-ember-500 to-forest-700 grid place-items-center text-cream-50 shadow-soft">
            <Shield size={16} />
          </span>
          <div className="min-w-0">
            <div className="font-serif text-[1.15rem] text-forest-700 leading-none">
              CookBook
            </div>
            <div className="text-[10.5px] uppercase tracking-[0.18em] text-forest-500/65 mt-0.5">
              Admin
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden ml-auto h-9 w-9 grid place-items-center rounded-full text-forest-500 hover:bg-forest-500/5"
            aria-label="Close menu"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-3 mt-3 flex-1 overflow-y-auto">
          <nav className="space-y-0.5">
            {NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-[13.5px] transition-all cursor-pointer ${
                      isActive
                        ? "bg-forest-500 text-cream-50 shadow-soft"
                        : "text-forest-700 hover:bg-cream-200/70"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        size={15}
                        className={isActive ? "" : "text-forest-500/70"}
                      />
                      <span className="flex-1 truncate">{item.label}</span>
                      <ChevronRight
                        size={13}
                        className={
                          isActive
                            ? "opacity-90"
                            : "opacity-0 group-hover:opacity-50 transition-opacity"
                        }
                      />
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* Quick stat tile inside sidebar — a Linear-esque flourish. */}
          <div className="mt-6 mx-1 p-4 rounded-2xl bg-gradient-to-br from-ember-500/10 via-cream-200/30 to-sage-300/20 border border-forest-500/8">
            <p className="font-hand text-ember-500 text-xl leading-none">
              warm welcome,
            </p>
            <p className="text-[12.5px] text-forest-700 mt-1.5 leading-relaxed">
              You're signed in with admin privileges. Be kind — most reports are
              good-faith.
            </p>
          </div>
        </div>

        <div className="px-3 py-3 border-t border-forest-500/5">
          <Link
            to="/home"
            onClick={onNavigate}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-[12.5px] text-forest-500/80 hover:text-ember-500 hover:bg-cream-200/60 transition-colors"
          >
            ← Back to the app
          </Link>
        </div>
      </>
    );
  }
}

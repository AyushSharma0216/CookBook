import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import {
  Heart,
  ChefHat,
  Sparkles,
  Leaf,
  Coffee,
  ArrowRight,
  Menu,
  X,
} from "lucide-react";
import Logo from "../components/Logo";
import Footer from "../components/Footer";
import ProfileMenu from "../components/ProfileMenu";
import NotificationBell from "../components/NotificationBell";
import SearchButton from "../components/SearchButton";
import ThemeToggle from "../components/ThemeToggle";
import { useAuth } from "../lib/auth";

/* ------------------------------------------------------------------ */
/* NAV                                                                 */
/* ------------------------------------------------------------------ */
const navLinks = [
  { label: "Home",       to: "/home" },
  { label: "Recipes",    to: "/recipes" },
  { label: "Community",  to: "/community" },
  { label: "About",      to: "/about", active: true },
  { label: "Contact us", to: "/contact" },
];

/* ------------------------------------------------------------------ */
/* CONTENT                                                             */
/* ------------------------------------------------------------------ */
const VALUES = [
  {
    icon: Heart,
    title: "Recipes that feel like home",
    body:
      "No bottomless intros. No ten paragraphs of childhood memories before the ingredient list. Every recipe is paced like a real conversation with a friend who knows their way around a stove.",
  },
  {
    icon: Leaf,
    title: "Small kitchens welcome",
    body:
      "Three burners, one pan, no oven — we believe great food doesn't need a chef's kitchen. The pantry-aware feed only surfaces dishes you can actually make tonight.",
  },
  {
    icon: Sparkles,
    title: "Personal feeds, your control",
    body:
      "The For-You feed learns from the recipes you cook, save, and search — and forgets just as quickly when you tell it to. You decide what the kitchen suggests.",
  },
];

// Real people building CookBook. No designations, just names.
const TEAM = [
  { name: "Tanish Gupta",  initial: "T", tint: "from-ember-400 to-forest-500"  },
  { name: "Ayush",         initial: "A", tint: "from-sage-400 to-forest-500"   },
  { name: "Tarushi Gupta", initial: "T", tint: "from-butter-400 to-ember-500"  },
];

/* ================================================================== */
/* PAGE                                                                */
/* ================================================================== */
export default function About() {
  const navigate = useNavigate();
  const { user, signOut, loading } = useAuth();
  const [mobileNav, setMobileNav] = useState(false);

  return (
    <div className="min-h-screen bg-cream-100 text-forest-700 overflow-hidden">
      {/* ============ STICKY NAVBAR ============ */}
      <motion.header
        initial={{ y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="sticky top-4 z-50 px-4 sm:px-6"
      >
        <nav className="mx-auto max-w-7xl rounded-full bg-cream-50/90 backdrop-blur-md border border-forest-500/10 shadow-soft px-4 sm:px-6 py-3 flex items-center justify-between">
          <Link to="/home">
            <Logo />
          </Link>

          <ul className="hidden lg:flex items-center gap-7 text-[15px]">
            {navLinks.map((l) => {
              const cls = `relative transition-colors duration-300 ${
                l.active ? "text-ember-500" : "text-forest-700 hover:text-ember-500"
              }`;
              const inner = (
                <>
                  {l.label}
                  {l.active && (
                    <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 h-[2px] w-5 bg-ember-500 rounded-full" />
                  )}
                </>
              );
              return (
                <li key={l.label}>
                  {l.to ? (
                    <Link to={l.to} className={cls}>{inner}</Link>
                  ) : (
                    <a href="#" className={cls}>{inner}</a>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-2">
            <SearchButton className="hidden sm:flex h-10 w-10 items-center justify-center rounded-full border border-forest-500/20 text-forest-700 hover:bg-forest-500 hover:text-cream-50 transition-all duration-300" />
            <ThemeToggle className="hidden sm:grid" />
            {user && <NotificationBell />}
            {loading ? (
              <div className="hidden sm:block h-10 w-28 rounded-full bg-cream-200 animate-pulse" />
            ) : user ? (
              <ProfileMenu user={user} onSignOut={signOut} />
            ) : (
              <button
                onClick={() => navigate("/signup")}
                className="hidden sm:inline-flex items-center bg-ember-500 hover:bg-ember-600 text-white px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-300 shadow-soft hover:shadow-card hover:-translate-y-0.5"
              >
                Join the kitchen
              </button>
            )}
            <button
              aria-label="Menu"
              onClick={() => setMobileNav((o) => !o)}
              className="lg:hidden h-10 w-10 flex items-center justify-center rounded-full border border-forest-500/20 text-forest-700"
            >
              {mobileNav ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {mobileNav && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="lg:hidden mx-auto max-w-7xl mt-2 rounded-3xl bg-cream-50 border border-forest-500/10 shadow-soft p-2"
            >
              {navLinks.map((l) =>
                l.to ? (
                  <Link
                    key={l.label}
                    to={l.to}
                    onClick={() => setMobileNav(false)}
                    className={`block px-4 py-2.5 rounded-2xl text-[14px] ${
                      l.active ? "bg-ember-500/10 text-ember-600" : "text-forest-700 hover:bg-cream-100"
                    }`}
                  >
                    {l.label}
                  </Link>
                ) : (
                  <a
                    key={l.label}
                    href="#"
                    className={`block px-4 py-2.5 rounded-2xl text-[14px] ${
                      l.active ? "bg-ember-500/10 text-ember-600" : "text-forest-700 hover:bg-cream-100"
                    }`}
                  >
                    {l.label}
                  </a>
                )
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>

      {/* ============ HERO ============ */}
      <section className="relative pt-14 sm:pt-20 pb-12 px-4 sm:px-6">
        {/* warmth blobs */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-24 -left-16 w-[28rem] h-[28rem] rounded-full bg-ember-400/15 blur-3xl" />
          <div className="absolute top-12 right-0 w-[28rem] h-[28rem] rounded-full bg-sage-300/25 blur-3xl" />
          <div className="absolute bottom-0 left-1/3 w-72 h-72 rounded-full bg-butter-300/20 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-5xl text-center">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05, duration: 0.6 }}
            className="font-serif text-5xl sm:text-6xl md:text-7xl leading-[1.05] text-forest-700"
          >
            Cook together,
            <br />
            <span className="text-ember-500 italic">eat happier</span>
            <span className="inline-block ml-2 align-middle text-3xl sm:text-4xl">🍲</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.6 }}
            className="mt-5 max-w-2xl mx-auto text-[15px] sm:text-[16.5px] text-forest-500/80 leading-relaxed"
          >
            CookBook is a home for the kind of recipe you'd actually make on a
            Tuesday — built for small kitchens, lazy sundays, and the deeply
            human pleasure of feeding the people you love.
          </motion.p>
        </div>
      </section>

      {/* ============ VALUES ============ */}
      <section className="relative px-4 sm:px-6 pb-20">
        <div className="mx-auto max-w-6xl">
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cream-50 border border-forest-500/10 text-[11.5px] text-forest-500/80 font-medium uppercase tracking-wider shadow-soft">
              What we believe
            </div>
            <h2 className="mt-5 font-serif text-4xl sm:text-5xl text-forest-700 leading-tight">
              Three ideas we cook by.
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {VALUES.map((v, i) => {
              const Icon = v.icon;
              return (
                <motion.div
                  key={v.title}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.5, delay: i * 0.07 }}
                  whileHover={{ y: -3 }}
                  className="relative overflow-hidden rounded-4xl bg-cream-50 border border-forest-500/10 shadow-soft hover:shadow-card p-6 sm:p-7 transition-shadow"
                >
                  <span className="absolute top-5 right-5 font-serif text-[3.5rem] leading-none text-forest-500/8 select-none">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="h-11 w-11 rounded-2xl bg-ember-500/10 text-ember-500 grid place-items-center mb-4">
                    <Icon size={18} />
                  </div>
                  <h3 className="font-serif text-xl text-forest-700 leading-tight">
                    {v.title}
                  </h3>
                  <p className="mt-2 text-[14px] text-forest-500/80 leading-relaxed">
                    {v.body}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============ TEAM ============ */}
      <section className="relative px-4 sm:px-6 pb-20">
        <div className="mx-auto max-w-5xl">
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cream-50 border border-forest-500/10 text-[11.5px] text-forest-500/80 font-medium uppercase tracking-wider shadow-soft">
              <Coffee size={11} /> Made by
            </div>
            <h2 className="mt-5 font-serif text-4xl sm:text-5xl text-forest-700 leading-tight">
              Three humans, one kitchen.
            </h2>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            {TEAM.map((p, i) => (
              <motion.div
                key={p.name}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.5, delay: i * 0.06 }}
                whileHover={{ y: -3 }}
                className="rounded-4xl bg-cream-50 border border-forest-500/10 shadow-soft hover:shadow-card p-6 text-center transition-shadow"
              >
                <span className={`mx-auto h-20 w-20 rounded-full grid place-items-center text-cream-50 font-serif text-3xl bg-gradient-to-br ${p.tint} ring-4 ring-cream-50 shadow-soft`}>
                  {p.initial}
                </span>
                <div className="mt-4 font-serif text-[1.2rem] text-forest-700 leading-tight">
                  {p.name}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ CTA BAND ============ */}
      <section className="px-4 sm:px-6 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mx-auto max-w-5xl rounded-5xl bg-forest-500 text-cream-50 p-8 sm:p-12 relative overflow-hidden"
        >
          <div className="pointer-events-none absolute -top-20 -right-16 w-80 h-80 rounded-full bg-ember-400/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-10 w-72 h-72 rounded-full bg-butter-300/20 blur-3xl" />

          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            <div className="md:col-span-2">
              <div className="font-hand text-2xl text-butter-300">
                join the kitchen
              </div>
              <h3 className="font-serif text-3xl sm:text-4xl mt-1 leading-tight">
                Cook with us. Eat happier. Tell a friend.
              </h3>
              <p className="mt-3 text-cream-50/80 text-[14.5px] max-w-xl">
                Free to join. Just a small community swapping notes on
                what's for dinner.
              </p>
            </div>
            <div className="md:text-right">
              {user ? (
                <button
                  onClick={() => navigate("/home")}
                  className="inline-flex items-center gap-2 bg-ember-500 hover:bg-ember-600 text-white px-7 py-3.5 rounded-full text-[14px] font-medium shadow-soft hover:shadow-card transition-all duration-300 hover:-translate-y-0.5"
                >
                  <ChefHat size={16} /> Open my kitchen
                </button>
              ) : (
                <button
                  onClick={() => navigate("/signup")}
                  className="inline-flex items-center gap-2 bg-ember-500 hover:bg-ember-600 text-white px-7 py-3.5 rounded-full text-[14px] font-medium shadow-soft hover:shadow-card transition-all duration-300 hover:-translate-y-0.5"
                >
                  Sign me up <ArrowRight size={16} />
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </section>

      <Footer />
    </div>
  );
}

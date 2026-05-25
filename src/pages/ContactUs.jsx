import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import {
  Mail,
  Send,
  Sparkles,
  Clock,
  HelpCircle,
  ChefHat,
  MessageCircle,
  Heart,
  Bug,
  Handshake,
  ChevronDown,
  Menu,
  X,
  Check,
} from "lucide-react";
import Logo from "../components/Logo";
import Footer from "../components/Footer";
import ProfileMenu from "../components/ProfileMenu";
import NotificationBell from "../components/NotificationBell";
import SearchButton from "../components/SearchButton";
import ThemeToggle from "../components/ThemeToggle";
import { useAuth } from "../lib/auth";
import { api, ApiError } from "../lib/api";

/* ------------------------------------------------------------------ */
/* NAV                                                                 */
/* ------------------------------------------------------------------ */
const navLinks = [
  { label: "Home",       to: "/home" },
  { label: "Recipes",    to: "/recipes" },
  { label: "Community",  to: "/community" },
  { label: "About",      to: "/about" },
  { label: "Contact us", active: true },
];

/* ------------------------------------------------------------------ */
/* CONTENT DATA                                                        */
/* ------------------------------------------------------------------ */
const TOPICS = [
  { value: "general",     label: "Just saying hi",        icon: Heart,     hint: "We love a friendly note." },
  { value: "feedback",    label: "Feature feedback",      icon: Sparkles,  hint: "Tell us what to build next." },
  { value: "bug",         label: "Something's broken",    icon: Bug,       hint: "We'll get on it fast." },
  { value: "creator",     label: "Become a creator",      icon: ChefHat,   hint: "Pitch your cooking story." },
  { value: "partnership", label: "Partnerships & press",  icon: Handshake, hint: "Let's cook up something together." },
];

// Only real, honest contact info — everything in here actually works
// or is a real promise the team can keep.
const CHANNELS = [
  {
    icon: Mail,
    title: "Email us",
    primary: "cookbook016002@gmail.com",
    secondary: "The form on the left also lands in this inbox.",
    tint: "from-ember-400/15 to-ember-500/5",
    iconTint: "text-ember-500 bg-ember-500/10",
  },
  {
    icon: Clock,
    title: "Reply window",
    primary: "Within 24 hours, weekdays",
    secondary: "Press & partnership inquiries can take 2–3 business days.",
    tint: "from-sage-300/20 to-sage-200/5",
    iconTint: "text-forest-700 bg-sage-300/30",
  },
  {
    icon: MessageCircle,
    title: "Or ask the community",
    primary: "Browse the Community feed",
    secondary: "Cooking questions often get faster answers from other home cooks.",
    tint: "from-butter-300/25 to-butter-200/5",
    iconTint: "text-forest-700 bg-butter-300/30",
    to: "/community",
  },
];

const FAQ = [
  {
    q: "How long until I hear back?",
    a: "Most messages get a reply within 24 hours on weekdays. Press and partnership inquiries can take 2–3 business days.",
  },
  {
    q: "I found a bug. What do you need from me?",
    a: "A short description, the page URL, and a screenshot if you can. Browser and device help too. Pick the 'Something's broken' topic and we'll triage it the same day.",
  },
  {
    q: "How do I publish a recipe?",
    a: "Sign in, hit the orange + button on the Home page, and pick 'Recipe'. You can add photos, ingredients, steps with timers, and tags. Anyone can publish — no creator application needed.",
  },
  {
    q: "Where does the contact form actually go?",
    a: "Straight into our team inbox at cookbook016002@gmail.com. We reply from the same address — keep an eye on your spam folder the first time.",
  },
  {
    q: "How do I report a recipe or user?",
    a: "Open the recipe → use the three-dot menu → Report. Pick a reason and add a short note. Our moderators see flagged content in their queue and act on it quickly.",
  },
];

/* ------------------------------------------------------------------ */
/* PAGE                                                                */
/* ------------------------------------------------------------------ */
export default function ContactUs() {
  const navigate = useNavigate();
  const { user, signOut, loading } = useAuth();
  const [mobileNav, setMobileNav] = useState(false);

  // Form state
  const [form, setForm] = useState({
    name: user?.username || "",
    email: user?.email || "",
    topic: "general",
    message: "",
  });
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  // FAQ accordion state — only one open at a time keeps things tidy.
  const [openFaq, setOpenFaq] = useState(0);

  const update = (k) => (e) => {
    const v = e.target ? e.target.value : e;
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = "What should we call you?";
    if (!form.email.trim()) {
      next.email = "We need an address to reply.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      next.email = "That doesn't look like an email.";
    }
    if (!form.message.trim() || form.message.trim().length < 12) {
      next.message = "A few more words help us help you.";
    }
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const v = validate();
    if (Object.keys(v).length) {
      setErrors(v);
      return;
    }
    setSending(true);
    try {
      await api.sendContactMessage({
        name:    form.name.trim(),
        email:   form.email.trim(),
        topic:   form.topic,
        message: form.message.trim(),
        // Honeypot — bots fill this; real users don't see it.
        hp: "",
      });
      setSent(true);
      setForm((f) => ({ ...f, message: "" }));
      setTimeout(() => setSent(false), 6000);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.errors && Object.keys(err.errors).length > 0) {
          // Map server-side validation errors into the same shape the
          // client validator uses, so each field shows its hint.
          const next = {};
          for (const k of Object.keys(err.errors)) {
            next[k] = Array.isArray(err.errors[k]) ? err.errors[k][0] : err.errors[k];
          }
          setErrors(next);
        } else {
          setErrors({ message: err.message || "Couldn't send. Try again in a moment." });
        }
      } else {
        setErrors({ message: "Couldn't reach the server. Try again in a moment." });
      }
    } finally {
      setSending(false);
    }
  };

  const selectedTopic = TOPICS.find((t) => t.value === form.topic) || TOPICS[0];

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
                l.active
                  ? "text-ember-500"
                  : "text-forest-700 hover:text-ember-500"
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
                    <Link to={l.to} className={cls}>
                      {inner}
                    </Link>
                  ) : (
                    <a href="#" className={cls}>
                      {inner}
                    </a>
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

        {/* Mobile dropdown */}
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
      <section className="relative pt-14 sm:pt-20 pb-10 px-4 sm:px-6">
        {/* Background warmth — two soft blobs */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-ember-400/15 blur-3xl" />
          <div className="absolute top-10 right-0 w-96 h-96 rounded-full bg-sage-300/25 blur-3xl" />
          <div className="absolute bottom-0 left-1/3 w-72 h-72 rounded-full bg-butter-300/20 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-5xl text-center">
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-cream-50 border border-forest-500/10 text-[12.5px] text-forest-500 shadow-soft"
          >
            <MessageCircle size={13} className="text-ember-500" />
            We read every message
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.6 }}
            className="mt-6 font-serif text-5xl sm:text-6xl md:text-7xl leading-[1.05] text-forest-700"
          >
            Pull up a stool,
            <br />
            <span className="text-ember-500 italic">let's chat</span>
            <span className="inline-block ml-2 align-middle text-3xl sm:text-4xl">🥣</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.6 }}
            className="mt-5 max-w-2xl mx-auto text-[15px] sm:text-[16.5px] text-forest-500/80 leading-relaxed"
          >
            Questions, ideas, a recipe you wish we'd add, or just a craving you
            can't shake — whatever brought you here, we'd love to hear it. Real
            humans on the other end. Mostly hungry ones.
          </motion.p>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="mt-7 flex items-center justify-center gap-2 text-[13px] text-forest-500/70"
          >
            <Clock size={13} />
            <span>Typical reply time: under 24 hours</span>
          </motion.div>
        </div>
      </section>

      {/* ============ FORM + CHANNELS ============ */}
      <section className="relative px-4 sm:px-6 pb-16">
        <div className="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* ---- FORM (left, wider) ---- */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-3 bg-cream-50 rounded-4xl border border-forest-500/10 shadow-card p-6 sm:p-9 relative overflow-hidden"
          >
            {/* corner sparkle */}
            <div className="absolute -top-6 -right-6 w-32 h-32 rounded-full bg-ember-400/10 blur-2xl" />

            <h2 className="font-serif text-3xl sm:text-4xl text-forest-700 leading-tight">
              Drop us a note
            </h2>
            <p className="mt-2 text-[14px] text-forest-500/70">
              We'll get back to you faster than rice on a stovetop.
            </p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              {/* Topic chooser */}
              <div>
                <label className="block text-[12.5px] font-medium text-forest-700 mb-2.5">
                  What's this about?
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {TOPICS.map((t) => {
                    const Icon = t.icon;
                    const active = form.topic === t.value;
                    return (
                      <button
                        key={t.value}
                        type="button"
                        onClick={() => update("topic")(t.value)}
                        className={`flex items-center gap-2 px-3 py-2.5 rounded-2xl border text-[13px] text-left transition-all ${
                          active
                            ? "bg-forest-500 text-cream-50 border-forest-500 shadow-soft"
                            : "bg-cream-100 text-forest-700 border-forest-500/10 hover:border-forest-500/30 hover:-translate-y-0.5"
                        }`}
                      >
                        <Icon size={14} className={active ? "text-cream-50" : "text-ember-500"} />
                        <span className="truncate">{t.label}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-[11.5px] text-forest-500/60 italic">
                  {selectedTopic.hint}
                </p>
              </div>

              {/* Name + Email row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field
                  label="Your name"
                  value={form.name}
                  onChange={update("name")}
                  placeholder="Anjali Patel"
                  error={errors.name}
                />
                <Field
                  label="Email"
                  type="email"
                  value={form.email}
                  onChange={update("email")}
                  placeholder="you@kitchen.com"
                  error={errors.email}
                />
              </div>

              {/* Message */}
              <div>
                <label className="block text-[12.5px] font-medium text-forest-700 mb-1.5">
                  Your message
                </label>
                <textarea
                  value={form.message}
                  onChange={update("message")}
                  placeholder="Tell us what's on your mind…"
                  rows={6}
                  className={`w-full px-4 py-3 rounded-2xl bg-cream-100 border text-forest-700 placeholder:text-forest-500/40 text-[14px] outline-none transition-all resize-none ${
                    errors.message
                      ? "border-ember-500 focus:border-ember-500 focus:bg-ember-500/5"
                      : "border-forest-500/10 focus:border-forest-500/40 focus:bg-cream-50"
                  }`}
                />
                <div className="mt-1.5 flex items-center justify-between">
                  {errors.message ? (
                    <span className="text-[11.5px] text-ember-600">{errors.message}</span>
                  ) : (
                    <span className="text-[11.5px] text-forest-500/55">
                      A line or two is plenty. Paragraphs welcome.
                    </span>
                  )}
                  <span className="text-[11.5px] text-forest-500/45 tabular-nums">
                    {form.message.length}/1000
                  </span>
                </div>
              </div>

              {/* Submit */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
                <div className="flex items-center gap-2 text-[12px] text-forest-500/60">
                  <Sparkles size={13} className="text-ember-500" />
                  We never share your email. Promise.
                </div>
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center justify-center gap-2 bg-ember-500 hover:bg-ember-600 disabled:opacity-60 disabled:cursor-not-allowed text-white px-7 py-3 rounded-full text-[14px] font-medium transition-all duration-300 shadow-soft hover:shadow-card hover:-translate-y-0.5"
                >
                  {sending ? (
                    <>
                      <motion.span
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                        className="h-3.5 w-3.5 rounded-full border-2 border-cream-50/40 border-t-cream-50"
                      />
                      Sending…
                    </>
                  ) : (
                    <>
                      <Send size={15} />
                      Send the message
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Success card */}
            <AnimatePresence>
              {sent && (
                <motion.div
                  initial={{ opacity: 0, y: 12, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.97 }}
                  className="mt-6 flex items-start gap-3 p-4 rounded-2xl bg-sage-300/30 border border-sage-400/30"
                >
                  <div className="h-9 w-9 rounded-full bg-forest-500 grid place-items-center shrink-0">
                    <Check size={16} className="text-cream-50" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14px] font-medium text-forest-700">
                      Message away, safely in our inbox.
                    </div>
                    <div className="text-[12.5px] text-forest-500/75 mt-0.5">
                      Look for a reply from <span className="font-medium">cookbook016002@gmail.com</span> within a day.
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* ---- CHANNELS (right) ---- */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="lg:col-span-2 space-y-4"
          >
            {CHANNELS.map((c) => {
              const Icon = c.icon;
              const inner = (
                <div className="flex items-start gap-3.5">
                  <div className={`h-11 w-11 rounded-2xl grid place-items-center shrink-0 ${c.iconTint}`}>
                    <Icon size={18} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[12px] uppercase tracking-wider text-forest-500/60 font-medium">
                      {c.title}
                    </div>
                    <div className="text-[15px] font-medium text-forest-700 mt-0.5 truncate">
                      {c.primary}
                    </div>
                    <div className="text-[12.5px] text-forest-500/70 mt-1 leading-relaxed">
                      {c.secondary}
                    </div>
                  </div>
                </div>
              );
              const cls = `relative overflow-hidden rounded-3xl bg-gradient-to-br ${c.tint} bg-cream-50 border border-forest-500/10 shadow-soft p-5`;
              return (
                <motion.div
                  key={c.title}
                  whileHover={{ y: -3 }}
                  transition={{ type: "spring", stiffness: 300, damping: 22 }}
                >
                  {c.to ? (
                    <Link to={c.to} className={`block ${cls} hover:border-forest-500/25 transition-colors`}>
                      {inner}
                    </Link>
                  ) : (
                    <div className={cls}>{inner}</div>
                  )}
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* ============ FAQ ============ */}
      <section className="relative px-4 sm:px-6 pb-20">
        <div className="mx-auto max-w-3xl">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-10"
          >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-cream-50 border border-forest-500/10 text-[12.5px] text-forest-500 shadow-soft">
              <HelpCircle size={13} className="text-ember-500" />
              Quick answers
            </div>
            <h2 className="mt-5 font-serif text-4xl sm:text-5xl text-forest-700">
              Before you write…
            </h2>
            <p className="mt-3 text-[14.5px] text-forest-500/75">
              Other home cooks ask these all the time.
            </p>
          </motion.div>

          <div className="space-y-3">
            {FAQ.map((item, i) => {
              const open = openFaq === i;
              return (
                <motion.div
                  key={item.q}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.05 }}
                  className={`rounded-3xl bg-cream-50 border transition-colors ${
                    open ? "border-ember-500/30 shadow-card" : "border-forest-500/10 shadow-soft"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? -1 : i)}
                    className="w-full flex items-center justify-between gap-4 text-left px-5 sm:px-6 py-4.5 cursor-pointer"
                  >
                    <span className={`text-[15px] font-medium ${open ? "text-ember-600" : "text-forest-700"}`}>
                      {item.q}
                    </span>
                    <ChevronDown
                      size={18}
                      className={`shrink-0 transition-transform duration-300 ${
                        open ? "rotate-180 text-ember-500" : "text-forest-500/60"
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25, ease: "easeOut" }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 sm:px-6 pb-5 text-[14px] text-forest-500/80 leading-relaxed">
                          {item.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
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
          {/* warm blobs */}
          <div className="pointer-events-none absolute -top-20 -right-16 w-80 h-80 rounded-full bg-ember-400/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-10 w-72 h-72 rounded-full bg-butter-300/20 blur-3xl" />

          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            <div className="md:col-span-2">
              <div className="font-hand text-2xl text-butter-300">while you wait…</div>
              <h3 className="font-serif text-3xl sm:text-4xl mt-1 leading-tight">
                Get cooking on something delicious tonight.
              </h3>
              <p className="mt-3 text-cream-50/80 text-[14.5px] max-w-xl">
                Our For-You feed ranks recipes just for your taste.
                It's the warmest place to land while we draft your reply.
              </p>
            </div>
            <div className="md:text-right">
              <button
                onClick={() => navigate("/home")}
                className="inline-flex items-center gap-2 bg-ember-500 hover:bg-ember-600 text-white px-7 py-3.5 rounded-full text-[14px] font-medium shadow-soft hover:shadow-card transition-all duration-300 hover:-translate-y-0.5"
              >
                <ChefHat size={16} />
                Take me to recipes
              </button>
            </div>
          </div>
        </motion.div>
      </section>

      <Footer />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* SMALL FIELD COMPONENT — keeps the form readable                    */
/* ------------------------------------------------------------------ */
function Field({ label, value, onChange, placeholder, type = "text", error }) {
  return (
    <div>
      <label className="block text-[12.5px] font-medium text-forest-700 mb-1.5">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`w-full px-4 py-3 rounded-2xl bg-cream-100 border text-forest-700 placeholder:text-forest-500/40 text-[14px] outline-none transition-all ${
          error
            ? "border-ember-500 focus:border-ember-500 focus:bg-ember-500/5"
            : "border-forest-500/10 focus:border-forest-500/40 focus:bg-cream-50"
        }`}
      />
      {error && (
        <span className="block mt-1.5 text-[11.5px] text-ember-600">{error}</span>
      )}
    </div>
  );
}

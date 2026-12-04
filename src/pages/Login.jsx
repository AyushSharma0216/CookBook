import { useState } from "react";
import { motion } from "framer-motion";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import BannedModal from "../components/BannedModal";
import ScrollProgressBar from "../components/ScrollProgressBar";
import { ScrollReveal, ScrollFloat } from "../components/scroll";
import { api, ApiError, googleAuthUrl } from "../lib/api";
import { useAuth } from "../lib/auth";
import {
  BasilLeaf,
  Tomato,
  ChiliPepper,
  PastaBowl,
} from "../components/FoodIllustrations";

/** Warm painted canvas for the FORM side — same cream/butter/sage
 *  blobs + paper grain as the landing page's ScrollStory stage, so
 *  the auth pages feel like the same world instead of a utility
 *  screen. Kept subtle so the form stays the focal point.
 */
function PaintedFormCanvas() {
  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
      viewBox="0 0 700 1000"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="formWash" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%"   stopColor="rgb(var(--c-cream-100))" />
          <stop offset="100%" stopColor="rgb(var(--c-cream-200))" />
        </linearGradient>
        <filter id="formGrain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="2" seed="9" />
          <feColorMatrix values="0 0 0 0 0.70  0 0 0 0 0.55  0 0 0 0 0.32  0 0 0 0.06 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
      </defs>
      <rect width="700" height="1000" fill="url(#formWash)" />
      <ellipse cx="120" cy="140" rx="260" ry="140" fill="#EFC34A" opacity="0.18" />
      <ellipse cx="600" cy="780" rx="300" ry="170" fill="#A8BE93" opacity="0.22" />
      <ellipse cx="150" cy="820" rx="220" ry="120" fill="#F0B88C" opacity="0.18" />
      <rect width="700" height="1000" fill="#8A6A3A" filter="url(#formGrain)" opacity="0.6" />
    </svg>
  );
}

function GoogleMark({ size = 18 }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.5 17.7 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.5 24.5c0-1.6-.2-3.2-.5-4.7H24v9.1h12.7c-.6 3-2.3 5.5-4.8 7.2l7.4 5.8c4.3-4 6.8-9.8 6.8-17.4z"
      />
      <path
        fill="#FBBC05"
        d="M10.4 28.7c-.5-1.5-.8-3.1-.8-4.7s.3-3.2.8-4.7l-7.8-6.1C.9 16.3 0 20 0 24s.9 7.7 2.6 10.8l7.8-6.1z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.5 0 11.9-2.1 15.8-5.8l-7.4-5.8c-2.1 1.4-4.8 2.2-8.4 2.2-6.3 0-11.7-4-13.6-9.7l-7.8 6.1C6.5 42.6 14.6 48 24 48z"
      />
    </svg>
  );
}

/* Organic painted green panel — wavy edges, matte */
function PaintedGreenPanel() {
  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none"
      viewBox="0 0 700 1000"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="lgGreen" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%"   style={{ stopColor: "var(--hero-grad-from)" }} />
          <stop offset="100%" style={{ stopColor: "var(--hero-grad-to)" }} />
        </linearGradient>
        <filter id="lgGrain" x="0" y="0" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.9"
            numOctaves="2"
            seed="14"
          />
          <feColorMatrix
            values="0 0 0 0 0.06
                    0 0 0 0 0.14
                    0 0 0 0 0.11
                    0 0 0 0.55 0"
          />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <radialGradient id="lgVignette" cx="50%" cy="50%" r="70%">
          <stop offset="0%"   style={{ stopColor: "var(--hero-grad-to)" }} stopOpacity="0" />
          <stop offset="75%"  style={{ stopColor: "var(--hero-vignette-mid)" }} stopOpacity="0.15" />
          <stop offset="100%" style={{ stopColor: "var(--hero-vignette-edge)" }} stopOpacity="0.5" />
        </radialGradient>

        {/* Different undulation pattern than signup so the two pages feel distinct */}
        <clipPath id="lgClip" clipPathUnits="userSpaceOnUse">
          <path
            d="
              M 0,30
              C 140,70 280,15 420,50
              C 540,80 620,25 700,55
              L 700,330
              C 660,400 690,470 660,540
              C 690,610 660,690 700,760
              L 700,950
              C 580,910 460,990 320,940
              C 200,900 100,970 0,920
              Z
            "
          />
        </clipPath>
      </defs>

      <g clipPath="url(#lgClip)">
        <rect width="700" height="1000" fill="url(#lgGreen)" />
        <ellipse cx="180" cy="200" rx="220" ry="120" style={{ fill: "var(--hero-blob-1)" }} opacity="0.4" />
        <ellipse cx="540" cy="760" rx="240" ry="140" style={{ fill: "var(--hero-blob-2)" }} opacity="0.5" />
        <ellipse cx="220" cy="840" rx="180" ry="100" style={{ fill: "var(--hero-blob-3)" }} opacity="0.4" />
        <rect width="700" height="1000" fill="url(#lgVignette)" />
        <rect
          width="700"
          height="1000"
          fill="#2A4439"
          filter="url(#lgGrain)"
          opacity="0.7"
        />
        <g opacity="0.1" stroke="#3A5C4C" strokeWidth="2" fill="none">
          <path d="M 60 140 C 220 110, 380 150, 540 120" />
          <path d="M 80 560 C 240 540, 400 580, 600 550" />
        </g>
        <g opacity="0.1" stroke="#1A2D24" strokeWidth="3" fill="none">
          <path d="M 100 420 C 280 400, 460 440, 640 410" />
          <path d="M 60 870 C 240 850, 420 880, 600 860" />
        </g>
      </g>
    </svg>
  );
}

export default function Login() {
  const [showPwd, setShowPwd] = useState(false);
  const [remember, setRemember] = useState(true);
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [bannedInfo, setBannedInfo] = useState(null); // { reason } | null
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [searchParams] = useSearchParams();

  const authError = searchParams.get("error");
  const googleError =
    authError === "google"
      ? "Google sign-in was cancelled or failed. Please try again."
      : authError === "session"
        ? "Signed in with Google but the session did not stick. Use http://localhost:5173 and restart npm run dev."
        : "";

  const update = (field) => (e) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    setGeneralError("");
    setSubmitting(true);
    try {
      await api.login(form);
      await refresh();
      navigate("/home");
    } catch (err) {
      if (err instanceof ApiError) {
        // Banned accounts get the modal — no session was issued so we
        // can't navigate into the app.
        if (err.data?.banned) {
          setBannedInfo({ reason: err.data?.reason || null });
          return;
        }
        setErrors(err.errors || {});
        if (!err.errors || Object.keys(err.errors).length === 0) {
          setGeneralError(err.message);
        }
      } else {
        setGeneralError(
          "Couldn't reach the server. Is the Laravel API running on port 8000?"
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-cream-100 text-forest-700">
      <ScrollProgressBar />
      <Navbar />

      {bannedInfo && (
        <BannedModal
          reason={bannedInfo.reason}
          onAcknowledge={() => setBannedInfo(null)}
          signedIn={false}
        />
      )}

      <section className="relative px-4 sm:px-6 pt-6 pb-10 overflow-hidden">
        {/* Ambient floating ingredients — same visual thread as the
            landing page. Drift as the reader scrolls. */}
        <ScrollFloat range={160} rotate={10} className="pointer-events-none absolute top-24 left-4 w-10 sm:w-14 opacity-70 z-10 hidden md:block">
          <BasilLeaf />
        </ScrollFloat>
        <ScrollFloat range={200} rotate={-8} delay={0.1} className="pointer-events-none absolute top-1/2 right-6 w-9 sm:w-12 opacity-70 z-10 hidden md:block">
          <Tomato />
        </ScrollFloat>
        <ScrollFloat range={140} rotate={12} className="pointer-events-none absolute bottom-20 left-1/2 w-8 sm:w-10 opacity-65 z-10 hidden md:block">
          <ChiliPepper />
        </ScrollFloat>

        <div className="mx-auto max-w-7xl grid lg:grid-cols-2 gap-0 relative">
          {/* LEFT: organic painted green panel */}
          <div className="painted-hero relative text-cream-50 min-h-[640px] lg:min-h-[820px]">
            <PaintedGreenPanel />

            <div className="relative z-10 px-8 sm:px-12 pt-14 sm:pt-20 pb-8 max-w-md">
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="font-hand text-ember-400 text-2xl mb-3"
              >
                ~ welcome back, chef ~
              </motion.p>
              <motion.h1
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.1 }}
                className="font-serif text-5xl sm:text-6xl leading-[0.95]"
              >
                Your <span className="italic text-ember-400">apron</span>
                <br />
                is right
                <br />
                where you{" "}
                <span className="italic text-ember-400">left it.</span>
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.25 }}
                className="mt-6 text-cream-50/75 text-[14.5px] leading-relaxed"
              >
                Sign in to pick up that saved recipe, drop into a cook-along,
                or finish writing down grandma's chutney before you forget.
              </motion.p>
            </div>

            {/* Pasta bowl SVG — playful echo of the landing hero */}
            <motion.div
              initial={{ opacity: 0, y: 30, rotate: 4 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ duration: 0.9, delay: 0.2 }}
              className="absolute -bottom-8 -left-8 sm:-left-10 w-[88%] sm:w-[78%] max-w-[500px] z-10"
            >
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{
                  repeat: Infinity,
                  duration: 6,
                  ease: "easeInOut",
                }}
                className="drop-shadow-[0_30px_40px_rgba(10,20,15,0.5)]"
              >
                <PastaBowl className="w-full h-auto" />
              </motion.div>
            </motion.div>

            {/* scattered decorations */}
            <motion.div
              animate={{ y: [0, -8, 0], rotate: [0, 6, 0] }}
              transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
              className="absolute top-[48%] left-[42%] w-10 sm:w-12 z-10 hidden sm:block"
            >
              <BasilLeaf />
            </motion.div>
            <motion.div
              animate={{ y: [0, 10, 0], rotate: [0, -10, 0] }}
              transition={{ repeat: Infinity, duration: 7, ease: "easeInOut" }}
              className="absolute top-[58%] right-14 w-11 sm:w-14 z-10 hidden sm:block"
            >
              <Tomato />
            </motion.div>
            <motion.div
              animate={{ y: [0, 6, 0], rotate: [0, 14, 0] }}
              transition={{ repeat: Infinity, duration: 7, ease: "easeInOut" }}
              className="absolute top-[40%] right-24 w-9 z-10 hidden sm:block"
            >
              <ChiliPepper />
            </motion.div>

          </div>

          {/* RIGHT: form — now sits on a painted cream canvas so the
              auth page carries the same tactile texture as the landing. */}
          <div className="relative px-6 sm:px-12 lg:px-14 py-10 sm:py-14 flex flex-col overflow-hidden">
            <PaintedFormCanvas />
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="relative z-10 max-w-md mx-auto w-full"
            >
              {googleError && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-4 rounded-2xl bg-ember-500/10 border border-ember-500/25 text-ember-600 text-[13px] px-4 py-2.5"
                >
                  {googleError}
                </motion.div>
              )}

              <ScrollReveal>
                <p className="font-hand text-ember-500 text-center text-xl mb-1">
                  ~ good to see you ~
                </p>
                <h2 className="font-serif text-4xl sm:text-[2.6rem] text-forest-700 text-center leading-tight">
                  Sign <span className="italic text-ember-500">in</span>
                </h2>
                <p className="text-center text-forest-500/70 mt-2 text-[14px]">
                  Glad you're back. Let's cook. 🍳
                </p>
              </ScrollReveal>

              <ScrollReveal delay={0.08}>
                <div className="mt-7 space-y-3">
                  <button
                    type="button"
                    onClick={() => {
                      window.location.href = googleAuthUrl();
                    }}
                    className="w-full flex items-center justify-center gap-3 bg-cream-50 hover:bg-white border border-forest-500/15 hover:border-forest-500/30 rounded-full py-3.5 text-[14px] font-medium text-forest-700 transition-all duration-300 hover:shadow-float hover:-translate-y-0.5"
                  >
                    <GoogleMark />
                    Continue with Google
                  </button>
                </div>

                <div className="flex items-center gap-4 my-7">
                  <div className="flex-1 h-px bg-forest-500/15" />
                  <span className="font-hand text-forest-500/70 text-[13px]">
                    or with email
                  </span>
                  <div className="flex-1 h-px bg-forest-500/15" />
                </div>
              </ScrollReveal>

              <form onSubmit={handleSubmit} className="space-y-4">
                {generalError && (
                  <div className="rounded-2xl bg-ember-500/10 border border-ember-500/25 text-ember-600 text-[13px] px-4 py-2.5">
                    {generalError}
                  </div>
                )}
                <ScrollReveal delay={0.14}>
                  <Field
                    label="Email address"
                    icon={Mail}
                    type="email"
                    placeholder="Enter your email"
                    autoComplete="email"
                    value={form.email}
                    onChange={update("email")}
                    error={errors.email?.[0]}
                  />
                </ScrollReveal>
                <ScrollReveal delay={0.2}>
                  <Field
                    label="Password"
                    icon={Lock}
                    type={showPwd ? "text" : "password"}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    value={form.password}
                    onChange={update("password")}
                    error={errors.password?.[0]}
                    rightAdornment={
                      <button
                        type="button"
                        onClick={() => setShowPwd((s) => !s)}
                        aria-label={showPwd ? "Hide password" : "Show password"}
                        className="text-forest-500/60 hover:text-forest-700 transition-colors"
                      >
                        {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    }
                  />
                </ScrollReveal>

                <div className="flex items-center justify-between text-[13px] pt-1">
                  <label className="inline-flex items-center gap-2 cursor-pointer select-none text-forest-700">
                    <span
                      onClick={() => setRemember((r) => !r)}
                      className={`h-4 w-4 rounded-md border transition-all grid place-items-center ${
                        remember
                          ? "bg-ember-500 border-ember-500"
                          : "border-forest-500/30 bg-cream-50"
                      }`}
                    >
                      {remember && (
                        <svg
                          width="10"
                          height="10"
                          viewBox="0 0 12 12"
                          fill="none"
                        >
                          <path
                            d="M2 6.5L4.5 9L10 3.5"
                            stroke="white"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </span>
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={remember}
                      onChange={() => setRemember((r) => !r)}
                    />
                    Remember me
                  </label>
                  <Link
                    to="/forgot"
                    className="text-ember-500 hover:text-ember-600 font-medium"
                  >
                    Forgot password?
                  </Link>
                </div>

                <ScrollReveal delay={0.28}>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-2 w-full bg-ember-500 hover:bg-ember-600 disabled:bg-ember-500/60 disabled:cursor-not-allowed text-white py-3.5 rounded-full text-[14px] font-medium transition-all duration-300 shadow-soft hover:shadow-card hover:-translate-y-0.5 inline-flex items-center justify-center gap-2"
                  >
                    {submitting ? "Signing in…" : "Sign in to my kitchen"}
                    {!submitting && <ArrowRight size={15} />}
                  </button>
                </ScrollReveal>
              </form>

              <ScrollReveal delay={0.34}>
                <p className="text-center text-[13px] text-forest-500/70 mt-5">
                  New here?{" "}
                  <Link
                    to="/signup"
                    className="text-ember-500 hover:text-ember-600 font-medium"
                  >
                    Create an account
                  </Link>
                </p>
              </ScrollReveal>

              <ScrollReveal delay={0.4} className="mt-8 bg-cream-50/70 backdrop-blur-sm rounded-3xl p-6 relative overflow-hidden border border-forest-500/10 shadow-soft">
                <div className="absolute top-3 left-4 text-ember-500/40 text-4xl font-serif leading-none">
                  "
                </div>
                <div className="absolute bottom-2 right-5 text-ember-500/30 text-4xl font-serif leading-none rotate-180">
                  "
                </div>
                <p className="text-center text-forest-700 text-[14px] leading-relaxed px-4">
                  I lost grandma's recipe in three notebook moves. CookBook
                  finally fixed that.
                </p>
                <div className="mt-4 flex items-center justify-center gap-3">
                  <div className="h-9 w-9 rounded-full bg-gradient-to-br from-butter-300 to-ember-500 grid place-items-center text-cream-50 text-[12px] font-semibold">
                    M
                  </div>
                  <div className="text-left">
                    <div className="text-[13px] font-medium text-forest-700">
                      Meera P.
                    </div>
                    <div className="text-[11px] text-ember-500">
                      Home Cook · Mumbai
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            </motion.div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

function Field({
  label,
  icon: Icon,
  type,
  placeholder,
  autoComplete,
  rightAdornment,
  value,
  onChange,
  error,
}) {
  return (
    <label className="block">
      <span className="block text-[13px] font-medium text-forest-700 mb-1.5">
        {label}
      </span>
      <span className="relative block">
        <span className="absolute inset-y-0 left-3.5 grid place-items-center text-forest-500/60">
          <Icon size={15} />
        </span>
        <input
          type={type}
          placeholder={placeholder}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          className={`w-full bg-cream-50 border outline-none rounded-full pl-10 pr-12 py-3 text-[14px] placeholder:text-forest-500/40 transition-all ${
            error
              ? "border-ember-500/60 focus:border-ember-500 focus:bg-white"
              : "border-forest-500/10 hover:border-forest-500/20 focus:border-ember-500/50 focus:bg-white"
          }`}
        />
        {rightAdornment && (
          <span className="absolute inset-y-0 right-4 grid place-items-center">
            {rightAdornment}
          </span>
        )}
      </span>
      {error && (
        <span className="block mt-1.5 ml-3 text-[12px] text-ember-600">
          {error}
        </span>
      )}
    </label>
  );
}

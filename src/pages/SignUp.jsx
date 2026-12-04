import { useState } from "react";
import { motion } from "framer-motion";
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  KeyRound,
  ChevronLeft,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import ScrollProgressBar from "../components/ScrollProgressBar";
import { ScrollReveal, ScrollFloat } from "../components/scroll";
import { BasilLeaf, Tomato, Pizza, ChiliPepper } from "../components/FoodIllustrations";
import { api, ApiError, googleAuthUrl } from "../lib/api";
import { useAuth } from "../lib/auth";

/** Warm painted canvas for the FORM side — matches the landing page's
 *  ScrollStory stage so the auth pages share the same tactile world. */
function PaintedFormCanvas() {
  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
      viewBox="0 0 700 1000"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="suFormWash" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%"   stopColor="rgb(var(--c-cream-100))" />
          <stop offset="100%" stopColor="rgb(var(--c-cream-200))" />
        </linearGradient>
        <filter id="suFormGrain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="2" seed="13" />
          <feColorMatrix values="0 0 0 0 0.70  0 0 0 0 0.55  0 0 0 0 0.32  0 0 0 0.06 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
      </defs>
      <rect width="700" height="1000" fill="url(#suFormWash)" />
      <ellipse cx="580" cy="160" rx="260" ry="140" fill="#EFC34A" opacity="0.18" />
      <ellipse cx="140" cy="820" rx="300" ry="170" fill="#A8BE93" opacity="0.22" />
      <ellipse cx="600" cy="780" rx="220" ry="120" fill="#F0B88C" opacity="0.18" />
      <rect width="700" height="1000" fill="#8A6A3A" filter="url(#suFormGrain)" opacity="0.6" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Organic painted green panel — wavy edges, matte, painted texture   */
/* ------------------------------------------------------------------ */
function PaintedGreenPanel() {
  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none"
      viewBox="0 0 700 1000"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="suGreen" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%"   style={{ stopColor: "var(--hero-grad-from)" }} />
          <stop offset="100%" style={{ stopColor: "var(--hero-grad-to)" }} />
        </linearGradient>
        <filter id="suGrain" x="0" y="0" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.9"
            numOctaves="2"
            seed="11"
          />
          <feColorMatrix
            values="0 0 0 0 0.06
                    0 0 0 0 0.14
                    0 0 0 0 0.11
                    0 0 0 0.55 0"
          />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <radialGradient id="suVignette" cx="50%" cy="50%" r="70%">
          <stop offset="0%"   style={{ stopColor: "var(--hero-grad-to)" }} stopOpacity="0" />
          <stop offset="75%"  style={{ stopColor: "var(--hero-vignette-mid)" }} stopOpacity="0.15" />
          <stop offset="100%" style={{ stopColor: "var(--hero-vignette-edge)" }} stopOpacity="0.5" />
        </radialGradient>

        {/* Organic clip — wavy top, wavy bottom, wavy right edge */}
        <clipPath id="suClip" clipPathUnits="userSpaceOnUse">
          <path
            d="
              M 0,40
              C 120,5 240,60 360,30
              C 480,8 580,55 700,25
              L 700,300
              C 660,360 690,440 660,510
              C 690,580 660,650 700,720
              L 700,940
              C 600,990 480,920 360,970
              C 240,1000 120,940 0,980
              Z
            "
          />
        </clipPath>
      </defs>

      <g clipPath="url(#suClip)">
        <rect width="700" height="1000" fill="url(#suGreen)" />

        {/* faint tonal blobs (matte, low contrast) */}
        <ellipse cx="120" cy="160" rx="220" ry="120" style={{ fill: "var(--hero-blob-1)" }} opacity="0.4" />
        <ellipse cx="560" cy="780" rx="240" ry="140" style={{ fill: "var(--hero-blob-2)" }} opacity="0.5" />
        <ellipse cx="180" cy="820" rx="180" ry="100" style={{ fill: "var(--hero-blob-3)" }} opacity="0.4" />

        <rect width="700" height="1000" fill="url(#suVignette)" />

        {/* matte grain */}
        <rect
          width="700"
          height="1000"
          fill="#2A4439"
          filter="url(#suGrain)"
          opacity="0.7"
        />

        {/* faint painted streaks */}
        <g opacity="0.1" stroke="#3A5C4C" strokeWidth="2" fill="none">
          <path d="M 60 110 C 220 90, 380 130, 540 100" />
          <path d="M 80 540 C 240 520, 400 560, 600 530" />
        </g>
        <g opacity="0.1" stroke="#1A2D24" strokeWidth="3" fill="none">
          <path d="M 100 400 C 280 380, 460 420, 640 390" />
          <path d="M 60 880 C 240 860, 420 890, 600 870" />
        </g>
      </g>
    </svg>
  );
}

/* Google "G" mark */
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

export default function SignUp() {
  const [showPwd, setShowPwd] = useState(false);
  // Three-step wizard:
  //   1 = identity (username + email)  → send OTP
  //   2 = OTP code (6 digits)           → verify, receive signupToken
  //   3 = password + confirm password   → finalize register
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    username: "",
    email: "",
    otp: "",
    password: "",
    password_confirmation: "",
  });
  const [signupToken, setSignupToken] = useState(null);
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);
  const navigate = useNavigate();
  const { refresh } = useAuth();

  const update = (field) => (e) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  // Pull a single hint out of either { field: ["msg"] } (Laravel
  // validator shape) or { field: "msg" } (our hand-built errors).
  const fieldError = (k) => {
    const v = errors[k];
    if (!v) return undefined;
    return Array.isArray(v) ? v[0] : v;
  };

  function applyServerErrors(err) {
    if (err instanceof ApiError) {
      setErrors(err.errors || {});
      if (!err.errors || Object.keys(err.errors).length === 0) {
        setGeneralError(err.message);
      }
    } else {
      setGeneralError(
        "Couldn't reach the server. Is the Laravel API running on port 8000?"
      );
    }
  }

  // Tick down the resend cooldown timer.
  function startResendCooldown() {
    setResendCountdown(30);
    const t = setInterval(() => {
      setResendCountdown((s) => {
        if (s <= 1) {
          clearInterval(t);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  }

  // Step 1: identity → fire OTP email, advance to step 2.
  async function submitStep1(e) {
    e.preventDefault();
    setErrors({});
    setGeneralError("");
    setSubmitting(true);
    try {
      await api.sendSignupOtp({
        username: form.username,
        email:    form.email,
      });
      setStep(2);
      startResendCooldown();
    } catch (err) {
      applyServerErrors(err);
    } finally {
      setSubmitting(false);
    }
  }

  // Step 2: verify OTP → store signupToken, advance to step 3.
  async function submitStep2(e) {
    e.preventDefault();
    setErrors({});
    setGeneralError("");
    setSubmitting(true);
    try {
      const res = await api.verifySignupOtp({
        email: form.email,
        code:  form.otp.trim(),
      });
      setSignupToken(res?.token || null);
      setStep(3);
    } catch (err) {
      applyServerErrors(err);
    } finally {
      setSubmitting(false);
    }
  }

  // Step 3: finalize — register + sign in.
  async function submitStep3(e) {
    e.preventDefault();
    setErrors({});
    setGeneralError("");

    if (form.password !== form.password_confirmation) {
      setErrors({ password_confirmation: "Passwords don't match." });
      return;
    }
    if (!signupToken) {
      setGeneralError("Verification expired. Start again from step 1.");
      return;
    }

    setSubmitting(true);
    try {
      await api.register({
        username:              form.username,
        email:                 form.email,
        password:              form.password,
        password_confirmation: form.password_confirmation,
        signup_token:          signupToken,
      });
      await refresh();
      navigate("/home");
    } catch (err) {
      applyServerErrors(err);
      // 410 means token expired — drop the user back to step 1 so they
      // can request a new code.
      if (err instanceof ApiError && err.status === 410) {
        setSignupToken(null);
        setStep(1);
      }
    } finally {
      setSubmitting(false);
    }
  }

  // "Resend code" — re-send the OTP for the same email.
  async function resendCode() {
    if (resendCountdown > 0) return;
    setErrors({});
    setGeneralError("");
    try {
      await api.sendSignupOtp({
        username: form.username,
        email:    form.email,
      });
      startResendCooldown();
    } catch (err) {
      applyServerErrors(err);
    }
  }

  const handleSubmit =
    step === 1 ? submitStep1 : step === 2 ? submitStep2 : submitStep3;

  return (
    <div className="min-h-screen bg-cream-100 text-forest-700">
      <ScrollProgressBar />
      <Navbar />

      {/* Two-column hero — green panel is now an organic painted shape */}
      <section className="relative px-4 sm:px-6 pt-6 pb-10 overflow-hidden">
        {/* Ambient floating ingredients — same visual thread as the landing. */}
        <ScrollFloat range={160} rotate={10} className="pointer-events-none absolute top-24 right-4 w-10 sm:w-14 opacity-70 z-10 hidden md:block">
          <BasilLeaf flip />
        </ScrollFloat>
        <ScrollFloat range={200} rotate={-8} delay={0.1} className="pointer-events-none absolute top-1/2 left-6 w-9 sm:w-12 opacity-70 z-10 hidden md:block">
          <Tomato />
        </ScrollFloat>
        <ScrollFloat range={140} rotate={12} className="pointer-events-none absolute bottom-24 right-1/3 w-8 sm:w-10 opacity-65 z-10 hidden md:block">
          <ChiliPepper />
        </ScrollFloat>

        <div className="mx-auto max-w-7xl grid lg:grid-cols-2 gap-0 relative">
          {/* LEFT: organic painted green panel */}
          <div className="painted-hero relative text-cream-50 min-h-[640px] lg:min-h-[820px]">
            <PaintedGreenPanel />

            {/* COPY */}
            <div className="relative z-10 px-8 sm:px-12 pt-14 sm:pt-20 pb-8 max-w-md">
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="font-hand text-ember-400 text-2xl mb-3"
              >
                ~ welcome to the kitchen ~
              </motion.p>
              <motion.h1
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.1 }}
                className="font-serif text-5xl sm:text-6xl leading-[0.95]"
              >
                Good food
                <br />
                <span className="italic text-ember-400">brings us</span>
                <br />
                together<span className="text-ember-400">.</span>
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.25 }}
                className="mt-6 text-cream-50/75 text-[14.5px] leading-relaxed"
              >
                Join a community that cooks, shares, and celebrates real food.
                <br className="hidden sm:block" />
                Your seat at the table is waiting.
              </motion.p>
            </div>

            {/* Pizza SVG overlapping the bottom of the painted shape */}
            <motion.div
              initial={{ opacity: 0, y: 30, rotate: -4 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ duration: 0.9, delay: 0.2 }}
              className="absolute -bottom-8 -left-10 sm:-left-12 w-[88%] sm:w-[78%] max-w-[500px] z-10"
            >
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
                className="drop-shadow-[0_30px_40px_rgba(10,20,15,0.5)]"
              >
                <Pizza className="w-full h-auto" />
              </motion.div>
            </motion.div>

            {/* scattered basil + tomato */}
            <motion.div
              animate={{ y: [0, -8, 0], rotate: [0, 6, 0] }}
              transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
              className="absolute top-1/2 left-[42%] w-10 sm:w-12 z-10 hidden sm:block"
            >
              <BasilLeaf />
            </motion.div>
            <motion.div
              animate={{ y: [0, 10, 0], rotate: [0, -10, 0] }}
              transition={{ repeat: Infinity, duration: 7, ease: "easeInOut" }}
              className="absolute top-[58%] right-12 w-12 sm:w-14 z-10 hidden sm:block"
            >
              <Tomato />
            </motion.div>
            <motion.div
              animate={{ y: [0, -10, 0], rotate: [0, -8, 0] }}
              transition={{ repeat: Infinity, duration: 8, ease: "easeInOut" }}
              className="absolute bottom-32 left-[44%] w-10 z-10 hidden sm:block"
            >
              <BasilLeaf flip />
            </motion.div>
            <motion.div
              animate={{ y: [0, 6, 0], rotate: [0, 14, 0] }}
              transition={{ repeat: Infinity, duration: 7, ease: "easeInOut" }}
              className="absolute top-[46%] right-20 w-9 z-10 hidden sm:block"
            >
              <ChiliPepper />
            </motion.div>

          </div>

          {/* RIGHT: form panel — painted warm canvas matches the landing. */}
          <div className="relative px-6 sm:px-12 lg:px-14 py-10 sm:py-14 flex flex-col overflow-hidden">
            <PaintedFormCanvas />
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="relative z-10 max-w-md mx-auto w-full"
            >
              <ScrollReveal>
                <p className="font-hand text-ember-500 text-center text-xl mb-1">
                  ~ pull up a stool ~
                </p>
                <h2 className="font-serif text-4xl sm:text-[2.6rem] text-forest-700 text-center leading-tight">
                  Create your <span className="italic text-ember-500">account</span>
                </h2>
                <p className="text-center text-forest-500/70 mt-2 text-[14px]">
                  Let's start cooking together 👨‍🍳
                </p>
              </ScrollReveal>

              {/* OAuth */}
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

                {/* OR divider */}
                <div className="flex items-center gap-4 my-7">
                  <div className="flex-1 h-px bg-forest-500/15" />
                  <span className="font-hand text-forest-500/70 text-[13px]">
                    or with email
                  </span>
                  <div className="flex-1 h-px bg-forest-500/15" />
                </div>
              </ScrollReveal>

              {/* Step indicator — three little pills so the user knows
                  how far into the wizard they are. */}
              <div className="flex items-center gap-2 mb-4 text-[11.5px] text-forest-500/70">
                <StepPill n={1} label="Identity" active={step === 1} done={step > 1} />
                <span className="h-px flex-1 bg-forest-500/15" />
                <StepPill n={2} label="Verify" active={step === 2} done={step > 2} />
                <span className="h-px flex-1 bg-forest-500/15" />
                <StepPill n={3} label="Password" active={step === 3} done={false} />
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {generalError && (
                  <div className="rounded-2xl bg-ember-500/10 border border-ember-500/25 text-ember-600 text-[13px] px-4 py-2.5">
                    {generalError}
                  </div>
                )}

                {step === 1 && (
                  <>
                    <Field
                      label="Username"
                      icon={User}
                      type="text"
                      placeholder="Pick a username"
                      autoComplete="username"
                      value={form.username}
                      onChange={update("username")}
                      error={fieldError("username")}
                    />
                    <Field
                      label="Email address"
                      icon={Mail}
                      type="email"
                      placeholder="Enter your Gmail address"
                      autoComplete="email"
                      value={form.email}
                      onChange={update("email")}
                      error={fieldError("email")}
                    />
                    <p className="text-[12px] text-forest-500/65 leading-snug">
                      We'll email a 6-digit code to verify you own this address.
                    </p>
                  </>
                )}

                {step === 2 && (
                  <>
                    <div className="rounded-2xl bg-cream-100 border border-forest-500/8 px-4 py-3 text-[13px] text-forest-700">
                      <div className="text-[11px] text-forest-500/65 uppercase tracking-wider mb-0.5">
                        Code sent to
                      </div>
                      <div className="font-medium break-all">{form.email}</div>
                    </div>
                    <Field
                      label="6-digit code"
                      icon={KeyRound}
                      type="text"
                      inputMode="numeric"
                      pattern="\d{6}"
                      maxLength={6}
                      placeholder="••••••"
                      autoComplete="one-time-code"
                      value={form.otp}
                      onChange={(e) => {
                        // Strip non-digits so paste with spaces works.
                        const v = e.target.value.replace(/\D/g, "").slice(0, 6);
                        setForm((f) => ({ ...f, otp: v }));
                      }}
                      error={fieldError("code") || fieldError("otp")}
                    />
                    <div className="flex items-center justify-between text-[12px]">
                      <button
                        type="button"
                        onClick={() => { setStep(1); setErrors({}); setGeneralError(""); }}
                        className="inline-flex items-center gap-1 text-forest-500/70 hover:text-forest-700"
                      >
                        <ChevronLeft size={12} /> Back
                      </button>
                      <button
                        type="button"
                        onClick={resendCode}
                        disabled={resendCountdown > 0}
                        className="text-ember-500 hover:text-ember-600 disabled:text-forest-500/45 disabled:cursor-not-allowed font-medium"
                      >
                        {resendCountdown > 0
                          ? `Resend in ${resendCountdown}s`
                          : "Resend code"}
                      </button>
                    </div>
                  </>
                )}

                {step === 3 && (
                  <>
                    <div className="rounded-2xl bg-sage-300/25 border border-sage-300/40 px-4 py-2.5 text-[12.5px] text-forest-700">
                      ✓ Email verified — pick a password to finish.
                    </div>
                    <Field
                      label="Password"
                      icon={Lock}
                      type={showPwd ? "text" : "password"}
                      placeholder="Create a password (min 6 chars)"
                      autoComplete="new-password"
                      value={form.password}
                      onChange={update("password")}
                      error={fieldError("password")}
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
                    <Field
                      label="Confirm password"
                      icon={Lock}
                      type={showPwd ? "text" : "password"}
                      placeholder="Type it again"
                      autoComplete="new-password"
                      value={form.password_confirmation}
                      onChange={update("password_confirmation")}
                      error={fieldError("password_confirmation")}
                    />
                  </>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-2 w-full bg-ember-500 hover:bg-ember-600 disabled:bg-ember-500/60 disabled:cursor-not-allowed text-white py-3.5 rounded-full text-[14px] font-medium transition-all duration-300 shadow-soft hover:shadow-card hover:-translate-y-0.5 inline-flex items-center justify-center gap-2"
                >
                  {submitting
                    ? (step === 1 ? "Sending code…" : step === 2 ? "Verifying…" : "Creating account…")
                    : (step === 1 ? "Send verification code" : step === 2 ? "Verify code" : "Create my account")}
                  {!submitting && <ArrowRight size={15} />}
                </button>
              </form>

              <ScrollReveal delay={0.3}>
                <p className="text-center text-[13px] text-forest-500/70 mt-5">
                  Already have an account?{" "}
                  <Link
                    to="/login"
                    className="text-ember-500 hover:text-ember-600 font-medium"
                  >
                    Log in
                  </Link>
                </p>
              </ScrollReveal>

              {/* Quote testimonial */}
              <ScrollReveal delay={0.38} className="mt-8 bg-cream-50/70 backdrop-blur-sm rounded-3xl p-6 relative overflow-hidden border border-forest-500/10 shadow-soft">
                <div className="absolute top-3 left-4 text-ember-500/40 text-4xl font-serif leading-none">
                  "
                </div>
                <div className="absolute bottom-2 right-5 text-ember-500/30 text-4xl font-serif leading-none rotate-180">
                  "
                </div>
                <p className="text-center text-forest-700 text-[14px] leading-relaxed px-4">
                  CookBook has changed the way I cook, share and connect.
                </p>
                <div className="mt-4 flex items-center justify-center gap-3">
                  <div className="h-9 w-9 rounded-full bg-gradient-to-br from-ember-400 to-forest-500 grid place-items-center text-cream-50 text-[12px] font-semibold">
                    A
                  </div>
                  <div className="text-left">
                    <div className="text-[13px] font-medium text-forest-700">
                      Aarav M.
                    </div>
                    <div className="text-[11px] text-ember-500">Home Cook</div>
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

/* ------------------------------------------------------------------ */
/* Reusable form field                                                */
/* ------------------------------------------------------------------ */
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
  inputMode,
  pattern,
  maxLength,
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
          inputMode={inputMode}
          pattern={pattern}
          maxLength={maxLength}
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

/**
 * Tiny step indicator pill used at the top of the wizard.
 * `done` (past steps) gets a filled ember; `active` is highlighted
 * but not yet checked; the rest are muted.
 */
function StepPill({ n, label, active, done }) {
  return (
    <span className="inline-flex items-center gap-1.5 shrink-0">
      <span
        className={`h-5 w-5 grid place-items-center rounded-full text-[10px] font-semibold transition-colors ${
          done
            ? "bg-ember-500 text-white"
            : active
            ? "bg-ember-500/15 text-ember-600 ring-1 ring-ember-500/40"
            : "bg-forest-500/8 text-forest-500/55"
        }`}
      >
        {done ? "✓" : n}
      </span>
      <span
        className={`uppercase tracking-wider ${
          active || done ? "text-forest-700 font-medium" : "text-forest-500/55"
        }`}
      >
        {label}
      </span>
    </span>
  );
}

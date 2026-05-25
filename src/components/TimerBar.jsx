import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Pause,
  Play,
  X,
  Timer as TimerIcon,
  Trash2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { formatDuration } from "../lib/timerUtils";

/**
 * Cooking timer hub.
 *
 * Mounted once at the App level so the bar survives route changes —
 * leave the recipe page mid-simmer, browse the community feed, the
 * timers keep ticking and chime when they finish.
 *
 * State lives in localStorage so even a hard refresh restores running
 * timers (we recompute remaining time from the original `startedAt`
 * timestamp, so the math stays accurate across reloads).
 *
 * The bar listens for `window.dispatchEvent(new CustomEvent("cookbook:startTimer", { detail: { ms, label, recipeTitle } }))`
 * so any page can trigger a timer without prop-drilling.
 */

const LS_KEY = "cookbook:timers:v1";

let counter = Date.now();
const nextId = () => `t-${++counter}`;

function loadFromLS() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveToLS(timers) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LS_KEY, JSON.stringify(timers));
  } catch {
    // Quota or disabled — silent
  }
}

/** Compute ms remaining for a timer given the current wall clock. */
function remainingFor(t, now) {
  if (t.pausedAt) {
    return Math.max(0, t.duration - t.elapsedAtPause);
  }
  const elapsedSinceResume = now - t.startedAt;
  const totalElapsed = elapsedSinceResume + (t.elapsedAtPause || 0);
  return Math.max(0, t.duration - totalElapsed);
}

export default function TimerBar() {
  const [timers, setTimers] = useState(loadFromLS);
  const [now, setNow] = useState(Date.now());
  const [collapsed, setCollapsed] = useState(false);
  const firedRef = useRef(new Set());

  /* ----- tick the clock every 500ms while any timer is active ----- */
  useEffect(() => {
    if (timers.length === 0) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [timers.length]);

  /* ----- persist on every change ----- */
  useEffect(() => {
    saveToLS(timers);
  }, [timers]);

  /* ----- chime + browser notification when a timer crosses 0 ----- */
  useEffect(() => {
    for (const t of timers) {
      const remaining = remainingFor(t, now);
      if (remaining === 0 && !firedRef.current.has(t.id)) {
        firedRef.current.add(t.id);
        playChime();
        showNotification(t);
      }
    }
  }, [timers, now]);

  /* ----- listen for cookbook:startTimer ---------------------------- */
  useEffect(() => {
    function onStart(e) {
      const { ms, label, recipeTitle, recipeId } = e.detail || {};
      if (!ms || ms <= 0) return;

      // Request notification permission the first time a timer is set
      // (lazy — we never ask out of the blue on page load).
      if (
        "Notification" in window &&
        Notification.permission === "default"
      ) {
        Notification.requestPermission().catch(() => {});
      }

      // Try to wake the Web Audio context as a side-effect of this
      // user gesture, so the chime later doesn't get auto-muted.
      primeAudio();

      setTimers((prev) => [
        ...prev,
        {
          id: nextId(),
          label: label || "Timer",
          recipeTitle: recipeTitle || "",
          recipeId: recipeId || null,
          duration: ms,
          startedAt: Date.now(),
          pausedAt: null,
          elapsedAtPause: 0,
        },
      ]);
      setCollapsed(false);
    }
    window.addEventListener("cookbook:startTimer", onStart);
    return () => window.removeEventListener("cookbook:startTimer", onStart);
  }, []);

  /* ----- actions ------------------------------------------------- */
  const togglePause = useCallback((id) => {
    setTimers((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        if (t.pausedAt) {
          // Resume — reset startedAt to now since elapsedAtPause holds
          // everything before the pause.
          return { ...t, startedAt: Date.now(), pausedAt: null };
        }
        // Pause — freeze the elapsed time so far.
        const elapsed =
          (t.elapsedAtPause || 0) + (Date.now() - t.startedAt);
        return { ...t, pausedAt: Date.now(), elapsedAtPause: elapsed };
      })
    );
  }, []);

  const dismiss = useCallback((id) => {
    setTimers((prev) => prev.filter((t) => t.id !== id));
    firedRef.current.delete(id);
  }, []);

  const clearAll = useCallback(() => {
    setTimers([]);
    firedRef.current.clear();
  }, []);

  if (timers.length === 0) return null;

  return (
    <motion.div
      key="timer-bar"
      initial={{ opacity: 0, y: 30, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="fixed bottom-5 sm:bottom-6 left-1/2 -translate-x-1/2 z-[60] max-w-[95vw]"
    >
      <div className="bg-forest-700 text-cream-50 rounded-[1.5rem] shadow-float border border-cream-50/10 overflow-hidden">
        {/* Header strip — title + collapse + clear all */}
        <div className="flex items-center gap-2 px-4 py-2 border-b border-cream-50/10 bg-forest-700/95">
          <TimerIcon size={13} className="text-butter-300 shrink-0" />
          <span className="text-[11px] uppercase tracking-[0.14em] text-cream-50/80">
            {timers.length} timer{timers.length === 1 ? "" : "s"}
          </span>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand" : "Collapse"}
            className="ml-auto h-7 w-7 grid place-items-center rounded-full text-cream-50/65 hover:text-cream-50 hover:bg-cream-50/10 transition-colors"
          >
            {collapsed ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
          {timers.length > 1 && !collapsed && (
            <button
              type="button"
              onClick={clearAll}
              aria-label="Clear all timers"
              title="Clear all timers"
              className="h-7 w-7 grid place-items-center rounded-full text-cream-50/65 hover:text-ember-400 hover:bg-cream-50/10 transition-colors"
            >
              <Trash2 size={12} />
            </button>
          )}
        </div>

        {/* Active timers */}
        <AnimatePresence initial={false}>
          {!collapsed && (
            <motion.div
              key="body"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="flex items-stretch gap-2.5 px-3 py-3 overflow-x-auto scrollbar-thin">
                {timers.map((t) => (
                  <TimerChip
                    key={t.id}
                    timer={t}
                    remaining={remainingFor(t, now)}
                    onTogglePause={() => togglePause(t.id)}
                    onDismiss={() => dismiss(t.id)}
                  />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Single timer chip with circular progress ring                       */
/* ------------------------------------------------------------------ */
function TimerChip({ timer, remaining, onTogglePause, onDismiss }) {
  const isDone = remaining === 0;
  const isPaused = !!timer.pausedAt;
  const progress = timer.duration > 0 ? 1 - remaining / timer.duration : 1;
  const R = 22;
  const CIRC = 2 * Math.PI * R;
  return (
    <div
      className={`shrink-0 flex items-center gap-2.5 pl-2 pr-2.5 py-1.5 rounded-2xl border transition-colors ${
        isDone
          ? "bg-ember-500/20 border-ember-500/40 animate-[pulse_1.4s_ease-in-out_infinite]"
          : isPaused
          ? "bg-cream-50/5 border-cream-50/10"
          : "bg-cream-50/10 border-cream-50/15"
      }`}
    >
      {/* Circular countdown */}
      <div className="relative h-12 w-12 grid place-items-center shrink-0">
        <svg
          className="absolute inset-0 -rotate-90"
          viewBox="0 0 50 50"
          aria-hidden="true"
        >
          <circle
            cx="25"
            cy="25"
            r={R}
            fill="none"
            stroke="rgba(247,240,222,0.15)"
            strokeWidth="3"
          />
          <circle
            cx="25"
            cy="25"
            r={R}
            fill="none"
            stroke={isDone ? "#EFC34A" : "#D9531E"}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={CIRC}
            strokeDashoffset={CIRC * (1 - progress)}
            className="transition-[stroke-dashoffset] duration-500 ease-linear"
          />
        </svg>
        <span className="relative font-mono text-[10.5px] tabular-nums text-cream-50">
          {isDone ? "done" : formatDuration(remaining)}
        </span>
      </div>

      {/* Label + controls */}
      <div className="leading-tight min-w-0">
        <div className="text-[12px] text-cream-50 truncate max-w-[140px] font-medium">
          {timer.label}
        </div>
        {timer.recipeTitle && (
          <div className="text-[10px] text-cream-50/55 truncate max-w-[140px]">
            {timer.recipeTitle}
          </div>
        )}
        <div className="flex items-center gap-1 mt-1">
          {!isDone && (
            <button
              type="button"
              onClick={onTogglePause}
              aria-label={isPaused ? "Resume" : "Pause"}
              className="h-6 w-6 grid place-items-center rounded-full bg-cream-50/10 text-cream-50/85 hover:bg-cream-50/20 hover:text-cream-50 transition-colors"
            >
              {isPaused ? (
                <Play size={10} fill="currentColor" />
              ) : (
                <Pause size={10} fill="currentColor" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss timer"
            className="h-6 w-6 grid place-items-center rounded-full bg-cream-50/10 text-cream-50/65 hover:bg-ember-500/40 hover:text-cream-50 transition-colors"
          >
            <X size={10} />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Audio + notification helpers                                        */
/* ------------------------------------------------------------------ */

let audioCtx = null;

function primeAudio() {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    // Browsers auto-suspend audio contexts created without user gesture;
    // calling resume inside a user-triggered handler unblocks them.
    if (audioCtx.state === "suspended") audioCtx.resume();
  } catch {
    // No Web Audio → fall back to a silent timer (notification still fires).
  }
}

function playChime() {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();

    // Three-note chime — warm, kitchen-bell vibe.
    const notes = [
      { freq: 880, when: 0.0, dur: 0.32 },
      { freq: 1175, when: 0.18, dur: 0.32 },
      { freq: 1568, when: 0.36, dur: 0.42 },
    ];
    for (const n of notes) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.value = n.freq;
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      const t0 = audioCtx.currentTime + n.when;
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(0.22, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + n.dur);
      osc.start(t0);
      osc.stop(t0 + n.dur + 0.05);
    }
  } catch {
    // ignore
  }
}

function showNotification(t) {
  if (!("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  try {
    const body =
      (t.label || "Timer") +
      (t.recipeTitle ? ` · ${t.recipeTitle}` : "");
    new Notification("⏰ Timer done — CookBook", {
      body,
      tag: `cookbook-timer-${t.id}`,
      silent: false,
    });
  } catch {
    // Notification can throw on iOS Safari etc.
  }
}

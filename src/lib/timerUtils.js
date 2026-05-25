/**
 * Tiny utilities for the cooking timer feature.
 *
 *   parseStepForTimes(text)
 *     Scans step text for duration mentions ("simmer for 15 minutes",
 *     "1 hr", "30 sec") and returns an array of segments — either
 *     plain text or {type: 'time', ms, text} that the renderer turns
 *     into a tap-to-start chip.
 *
 *   formatDuration(ms)
 *     "01:23:45" / "12:34" / "00:42" — the on-screen countdown format.
 */

/** Match a number + unit token. The boundary on the left is
 *  flexible because we sometimes parse mid-word ("Simmer15m" — rare,
 *  but possible in user input). On the right we anchor with `\b`. */
const TIME_REGEX =
  /(\d+(?:\.\d+)?)\s*(seconds?|secs?|minutes?|mins?|hours?|hrs?|s|m|h)\b/gi;

const UNIT_TO_MS = {
  s: 1000,
  sec: 1000,
  secs: 1000,
  second: 1000,
  seconds: 1000,
  m: 60_000,
  min: 60_000,
  mins: 60_000,
  minute: 60_000,
  minutes: 60_000,
  h: 3_600_000,
  hr: 3_600_000,
  hrs: 3_600_000,
  hour: 3_600_000,
  hours: 3_600_000,
};

export function parseStepForTimes(text) {
  if (!text) return [{ type: "text", text: "" }];
  const parts = [];
  let lastIdx = 0;
  TIME_REGEX.lastIndex = 0;
  let m;
  while ((m = TIME_REGEX.exec(text)) !== null) {
    const num = parseFloat(m[1]);
    const unit = m[2].toLowerCase();
    const perUnit = UNIT_TO_MS[unit] ?? 0;
    const ms = num * perUnit;

    // Any positive duration counts — including second-level timers
    // ("stir for 30 seconds", "blanch 10 sec"). We only skip a match
    // if the unit failed to resolve or the math came out non-positive.
    if (!perUnit || ms <= 0) continue;

    // For the BARE single-letter units (s / m / h), require zero
    // whitespace between the number and unit ("30s", "5m", "1h").
    // That filters out the most common false-positive shape — a
    // standalone "5 g" / "5 s" can be ingredient shorthand — while
    // still catching the compact-time pattern people genuinely use.
    if (
      (unit === "s" || unit === "m" || unit === "h") &&
      /\s/.test(m[0])
    ) {
      continue;
    }

    if (m.index > lastIdx) {
      parts.push({ type: "text", text: text.slice(lastIdx, m.index) });
    }
    parts.push({
      type: "time",
      text: m[0],
      ms,
    });
    lastIdx = m.index + m[0].length;
  }
  if (lastIdx < text.length) {
    parts.push({ type: "text", text: text.slice(lastIdx) });
  }
  if (parts.length === 0) {
    return [{ type: "text", text }];
  }
  return parts;
}

/** Format a ms remaining count into a clock string. */
export function formatDuration(ms) {
  if (ms <= 0) return "00:00";
  const totalSec = Math.ceil(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n) => String(n).padStart(2, "0");
  if (h > 0) return `${h}:${pad(m)}:${pad(s)}`;
  return `${pad(m)}:${pad(s)}`;
}

/** Used by the dispatcher when a chip is tapped. The detail payload
 *  shape is intentionally tiny so anything in the app can dispatch
 *  it (e.g. a future "set a 10-min timer" voice command). */
export function startTimer({ ms, label, recipeTitle, recipeId }) {
  if (!ms || ms <= 0) return;
  window.dispatchEvent(
    new CustomEvent("cookbook:startTimer", {
      detail: { ms, label, recipeTitle, recipeId },
    })
  );
}

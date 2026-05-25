import { useEffect, useState } from "react";
import { api } from "../lib/api";

/**
 * "Kitchen tip of the day" — sidebar panel on Home.
 *
 * Hits GET /api/tips/today on mount. When an admin has flipped a tip
 * to active in /admin/tips, this card swaps its body + attribution to
 * match. With no active tip we show a friendly fallback message so the
 * grid slot isn't visually empty.
 *
 * Matches the original panel design: sage swatch with a tiny pot
 * illustration, serif tip body, small avatar + attribution row at the
 * bottom. Designed to live inside a multi-column grid (use the parent
 * `lg:col-span-*` from Home.jsx — we just render the inner card).
 */
export default function TipOfTheDay() {
  const [tip, setTip] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    api
      .getTipOfTheDay()
      .then((res) => alive && setTip(res?.tip || null))
      .catch(() => alive && setTip(null))
      .finally(() => alive && setLoaded(true));
    return () => { alive = false; };
  }, []);

  // Fall back to a soft placeholder when no tip is live so the grid
  // slot keeps its rhythm. The pot illustration carries the visual.
  const body = tip?.body || "A new tip is on the way — check back soon.";
  const attribution = tip?.attribution;

  // Initial for the attribution avatar bubble (gradient since we don't
  // store an avatar URL alongside a tip).
  const initial = (attribution?.[0] || "✦").toUpperCase();

  return (
    <div className="lg:col-span-3 bg-cream-50 rounded-[1.5rem] p-5 border border-forest-500/8 relative overflow-hidden">
      <h3 className="font-serif text-[1.15rem] text-forest-700 mb-3">
        Kitchen tip of the day
      </h3>

      {/* Pot illustration swatch — same artwork as before */}
      <div className="h-32 rounded-2xl bg-sage-200/60 grid place-items-center mb-3 relative overflow-hidden">
        <svg viewBox="0 0 120 120" className="w-24 h-24">
          <ellipse cx="60" cy="98" rx="44" ry="6" fill="#1c3027" opacity="0.18" />
          <path
            d="M 30 50 Q 30 30 60 30 Q 90 30 90 50"
            stroke="#3A5C4C"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
          <rect x="22" y="48" width="76" height="52" rx="10" fill="#A8BE93" />
          <rect x="22" y="48" width="76" height="8" fill="#7D9B6B" />
          <circle cx="46" cy="74" r="4" fill="#2D4A3D" />
          <circle cx="46" cy="74" r="1.5" fill="#EFC34A" />
          <circle cx="74" cy="74" r="4" fill="#2D4A3D" />
          <circle cx="74" cy="74" r="1.5" fill="#EFC34A" />
          {/* steam */}
          <path d="M 50 22 Q 52 14 54 22" stroke="#3A5C4C" strokeWidth="2" fill="none" opacity="0.6" strokeLinecap="round" />
          <path d="M 60 16 Q 62 8 64 16"  stroke="#3A5C4C" strokeWidth="2" fill="none" opacity="0.6" strokeLinecap="round" />
          <path d="M 70 22 Q 72 14 74 22" stroke="#3A5C4C" strokeWidth="2" fill="none" opacity="0.6" strokeLinecap="round" />
          {/* basil */}
          <path d="M 14 60 Q 22 52 28 62" stroke="#3A5C4C" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M 18 58 Q 22 50 26 58 Q 22 64 18 58 Z" fill="#3A5C4C" />
          <path d="M 92 60 Q 100 52 106 62" stroke="#3A5C4C" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M 96 58 Q 100 50 104 58 Q 100 64 96 58 Z" fill="#3A5C4C" />
        </svg>
      </div>

      {/* Tip body — live from /api/tips/today, falls back when no tip active */}
      <p
        className={`font-serif text-[1.05rem] leading-snug ${
          loaded && !tip ? "text-forest-500/65 italic" : "text-forest-700"
        }`}
      >
        {body}
      </p>

      {/* Attribution row — only when admin set one */}
      {attribution && (
        <div className="mt-4 flex items-center gap-2">
          <span className="h-7 w-7 rounded-full bg-gradient-to-br from-ember-400 to-forest-500 grid place-items-center text-cream-50 text-[11px] font-semibold shrink-0">
            {initial}
          </span>
          <span className="text-[12px] text-forest-500/70">– {attribution}</span>
        </div>
      )}
    </div>
  );
}

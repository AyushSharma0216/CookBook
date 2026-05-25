import { motion } from "framer-motion";
import useCountUp from "./useCountUp";

/**
 * Premium dashboard tile.
 *
 *   icon  – Lucide icon component
 *   label – short caption ("Total recipes")
 *   value – primary number (auto-formats over 999 via Intl.NumberFormat)
 *   delta – optional small +/- diff string ("+12 this week")
 *   tone  – "ember" | "sage" | "butter" | "rose" — picks the accent
 *   trend – optional inline children (e.g. a sparkline svg)
 *   hint  – optional one-line subtitle under the number
 */
const TONES = {
  ember:  { ring: "from-ember-400/15  to-ember-500/0",  icon: "text-ember-500  bg-ember-500/10" },
  sage:   { ring: "from-sage-300/25   to-sage-200/0",   icon: "text-forest-700 bg-sage-300/30" },
  butter: { ring: "from-butter-300/25 to-butter-200/0", icon: "text-forest-700 bg-butter-300/30" },
  rose:   { ring: "from-rose-250/25   to-rose-250/0",   icon: "text-ember-600  bg-rose-250/30" },
  forest: { ring: "from-forest-500/15 to-forest-500/0", icon: "text-cream-50   bg-forest-500" },
};

const nf = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

export default function StatCard({
  icon: Icon,
  label,
  value,
  delta,
  tone = "ember",
  trend,
  hint,
}) {
  const t = TONES[tone] || TONES.ember;
  const numeric = typeof value === "number";
  const animated = useCountUp(numeric ? value : 0);
  const display = numeric ? nf.format(Math.round(animated)) : value ?? "—";

  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ type: "spring", stiffness: 300, damping: 22 }}
      className="relative overflow-hidden rounded-3xl bg-cream-50 border border-forest-500/10 shadow-soft hover:shadow-card p-5 transition-shadow"
    >
      <div
        className={`absolute -top-12 -right-12 w-40 h-40 rounded-full bg-gradient-to-br ${t.ring} blur-2xl pointer-events-none`}
      />
      <div className="relative flex items-start gap-3.5">
        {Icon && (
          <div className={`h-10 w-10 rounded-2xl grid place-items-center shrink-0 ${t.icon}`}>
            <Icon size={17} />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="text-[11px] uppercase tracking-[0.12em] text-forest-500/60 font-medium">
            {label}
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-serif text-[2.05rem] leading-none text-forest-700 tabular-nums">
              {display}
            </span>
            {delta && (
              <span className="text-[11.5px] font-medium text-sage-400 truncate">
                {delta}
              </span>
            )}
          </div>
          {hint && (
            <div className="mt-1 text-[11.5px] text-forest-500/55 truncate">{hint}</div>
          )}
        </div>
      </div>
      {trend && <div className="relative mt-3 -mb-1">{trend}</div>}
    </motion.div>
  );
}

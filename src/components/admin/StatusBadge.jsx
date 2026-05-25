/**
 * Small pill — used in tables and timelines.
 *
 *   tone  – "ember" | "sage" | "butter" | "forest" | "muted" | "rose"
 *   size  – "sm" (default) | "xs"
 *   solid – when true uses a filled bg instead of a tint
 */
const TONES = {
  ember:  { bg: "bg-ember-500/10  text-ember-600",  solid: "bg-ember-500  text-white" },
  sage:   { bg: "bg-sage-300/25   text-forest-700", solid: "bg-sage-400   text-forest-800" },
  butter: { bg: "bg-butter-300/25 text-forest-700", solid: "bg-butter-400 text-forest-800" },
  rose:   { bg: "bg-rose-250/25   text-ember-600",  solid: "bg-rose-250   text-ember-700" },
  forest: { bg: "bg-forest-500/8  text-forest-700", solid: "bg-forest-500 text-cream-50"  },
  muted:  { bg: "bg-cream-200     text-forest-500", solid: "bg-cream-300  text-forest-700" },
};

export default function StatusBadge({
  children,
  tone = "muted",
  size = "sm",
  solid = false,
  icon: Icon,
}) {
  const cls = TONES[tone] || TONES.muted;
  const sz = size === "xs"
    ? "text-[10.5px] px-2 py-0.5"
    : "text-[11.5px] px-2.5 py-1";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-medium ${sz} ${
        solid ? cls.solid : cls.bg
      }`}
    >
      {Icon && <Icon size={11} />}
      {children}
    </span>
  );
}

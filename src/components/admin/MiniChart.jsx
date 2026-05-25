/**
 * Hand-rolled SVG charts — no extra dependency.
 *
 *   <Sparkline data={[1,2,4,3,5,8,6]} />
 *   <Bars      data={[{date:'2025-01-01', value:3}, ...]} />
 *
 * Both auto-scale to their parent, use brand tokens, and render a soft
 * gradient under the curve / bars. Designed for the admin dashboard so
 * they read well against cream and dark surfaces.
 */

/* ------------------------------------------------------------------ */
/* Sparkline (line + filled area)                                      */
/* ------------------------------------------------------------------ */
export function Sparkline({
  data = [],
  height = 56,
  stroke = "rgb(var(--c-ember-500))",
  fill = "rgb(var(--c-ember-500) / 0.18)",
  className = "",
}) {
  if (!data.length) {
    return <div className={`h-[${height}px] ${className}`} />;
  }

  const W = 200;
  const H = height;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const span = Math.max(1, max - min);
  const stepX = data.length > 1 ? W / (data.length - 1) : W;

  const points = data.map((v, i) => {
    const x = i * stepX;
    const y = H - 4 - ((v - min) / span) * (H - 12);
    return [x, y];
  });

  const path = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
    .join(" ");
  const areaPath = `${path} L ${W} ${H} L 0 ${H} Z`;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      className={`w-full ${className}`}
      style={{ height }}
    >
      <path d={areaPath} fill={fill} />
      <path
        d={path}
        fill="none"
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Dot on the last value for emphasis */}
      <circle
        cx={points[points.length - 1][0]}
        cy={points[points.length - 1][1]}
        r="3"
        fill={stroke}
      />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Donut chart — categorical mix (e.g. cuisine breakdown)             */
/* ------------------------------------------------------------------ */
const DONUT_PALETTE = [
  "rgb(var(--c-ember-500))",
  "rgb(var(--c-forest-500))",
  "rgb(var(--c-sage-400))",
  "rgb(var(--c-butter-400))",
  "rgb(var(--c-peach-400))",
  "rgb(var(--c-rose-250))",
  "rgb(var(--c-forest-700))",
];

export function Donut({ data = [], size = 180, thickness = 22 }) {
  const total = data.reduce((s, d) => s + (d.value || 0), 0) || 1;
  const r = (size - thickness) / 2;
  const c = size / 2;
  const circ = 2 * Math.PI * r;

  let offset = 0;

  return (
    <div className="flex items-center gap-5">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
        {/* base track */}
        <circle
          cx={c}
          cy={c}
          r={r}
          fill="none"
          stroke="rgb(var(--c-cream-200))"
          strokeWidth={thickness}
        />
        {data.map((d, i) => {
          const frac = (d.value || 0) / total;
          const length = frac * circ;
          const seg = (
            <circle
              key={d.label + i}
              cx={c}
              cy={c}
              r={r}
              fill="none"
              stroke={DONUT_PALETTE[i % DONUT_PALETTE.length]}
              strokeWidth={thickness}
              strokeDasharray={`${length} ${circ - length}`}
              strokeDashoffset={-offset}
              strokeLinecap="butt"
              transform={`rotate(-90 ${c} ${c})`}
              style={{ transition: "stroke-dasharray 400ms ease-out" }}
            />
          );
          offset += length;
          return seg;
        })}

        {/* Center label */}
        <text
          x="50%"
          y="46%"
          textAnchor="middle"
          className="fill-forest-500/65"
          style={{ font: "500 11px Inter, sans-serif" }}
        >
          Total
        </text>
        <text
          x="50%"
          y="60%"
          textAnchor="middle"
          className="fill-forest-700"
          style={{ font: "400 22px 'DM Serif Display', serif" }}
        >
          {total.toLocaleString()}
        </text>
      </svg>

      <ul className="flex-1 min-w-0 space-y-1.5">
        {data.map((d, i) => {
          const pct = total > 0 ? Math.round(((d.value || 0) / total) * 100) : 0;
          return (
            <li key={d.label + i} className="flex items-center gap-2.5 text-[12.5px]">
              <span
                className="h-2.5 w-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: DONUT_PALETTE[i % DONUT_PALETTE.length] }}
              />
              <span className="text-forest-700 truncate flex-1 min-w-0">{d.label}</span>
              <span className="text-forest-500/65 tabular-nums">{pct}%</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Weekday heatmap row — 7 cells colored by intensity                  */
/* ------------------------------------------------------------------ */
export function HeatmapRow({ data = [], label = "" }) {
  const max = Math.max(...data.map((d) => d.value || 0), 1);
  return (
    <div>
      {label && (
        <div className="mb-2 text-[12px] uppercase tracking-wider text-forest-500/60 font-medium">
          {label}
        </div>
      )}
      <div className="grid grid-cols-7 gap-1.5">
        {data.map((d, i) => {
          const t = (d.value || 0) / max; // 0..1
          // Lerp between cream-200 and ember-500
          const opacity = 0.08 + t * 0.92;
          return (
            <div
              key={d.label + i}
              title={`${d.label}: ${d.value}`}
              className="aspect-[3/2] rounded-xl grid place-items-center text-[11px] font-medium relative group transition-colors"
              style={{
                background: `rgb(var(--c-ember-500) / ${opacity})`,
                color:
                  t > 0.5
                    ? "rgb(var(--c-cream-50))"
                    : "rgb(var(--c-forest-700))",
              }}
            >
              <div className="text-center leading-tight">
                <div className="text-[10px] opacity-80">{d.label}</div>
                <div className="tabular-nums">{d.value}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Bars chart with date labels                                         */
/* ------------------------------------------------------------------ */
export function Bars({
  data = [],
  height = 220,
  label = "",
  className = "",
}) {
  if (!data.length) {
    return <div className="text-[13px] text-forest-500/60 py-12 text-center">No data yet.</div>;
  }

  const max = Math.max(...data.map((d) => d.value), 1);
  const labelFmt = (d) => {
    if (!d.date) return "";
    try {
      const [y, m, day] = d.date.split("-");
      return `${day}/${m}`;
    } catch {
      return d.date;
    }
  };
  const showLabel = (i) =>
    data.length <= 7 ? true : i === 0 || i === data.length - 1 || i % Math.ceil(data.length / 7) === 0;

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <div className="mb-2 text-[12px] uppercase tracking-wider text-forest-500/60 font-medium">
          {label}
        </div>
      )}
      <div
        className="flex items-end gap-1.5 sm:gap-2"
        style={{ height }}
      >
        {data.map((d, i) => {
          const h = max > 0 ? Math.max(2, (d.value / max) * (height - 32)) : 2;
          return (
            <div key={i} className="flex-1 flex flex-col items-center min-w-0">
              <div
                className="w-full rounded-t-md bg-gradient-to-t from-ember-500 to-ember-400 hover:from-ember-600 hover:to-ember-500 transition-colors relative group"
                style={{ height: h }}
                title={`${d.date}: ${d.value}`}
              >
                <span className="absolute -top-5 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-forest-700 text-cream-50 text-[10.5px] px-1.5 py-0.5 rounded pointer-events-none whitespace-nowrap">
                  {d.value}
                </span>
              </div>
              <span className="mt-1.5 text-[10px] text-forest-500/55 tabular-nums truncate w-full text-center">
                {showLabel(i) ? labelFmt(d) : ""}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

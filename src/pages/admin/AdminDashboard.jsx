import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  ChefHat,
  Activity,
  Flag,
  Sparkles,
  Heart,
  AlertTriangle,
  TrendingUp,
  ScrollText,
  Megaphone,
  Send,
  RefreshCw,
  Bookmark,
  Film,
  MessageSquare,
  ArrowUpRight,
  ChevronRight,
} from "lucide-react";
import AdminLayout from "../../components/admin/AdminLayout";
import StatCard from "../../components/admin/StatCard";
import StatusBadge from "../../components/admin/StatusBadge";
import {
  Bars,
  Sparkline,
  Donut,
  HeatmapRow,
} from "../../components/admin/MiniChart";
import { api } from "../../lib/api";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
const PERIODS = [
  { value: "24h", label: "24 hours" },
  { value: "7d",  label: "7 days"   },
  { value: "30d", label: "30 days"  },
  { value: "90d", label: "90 days"  },
  { value: "all", label: "All time" },
];

const ACTION_PHRASE = {
  "recipe.delete":      ["deleted a recipe",        "ember"],
  "recipe.feature":     ["featured a recipe",       "butter"],
  "recipe.unfeature":   ["unfeatured a recipe",     "muted"],
  "recipe.pin":         ["pinned a recipe",         "sage"],
  "recipe.unpin":       ["unpinned a recipe",       "muted"],
  "recipe.bulk_delete": ["bulk-deleted recipes",    "ember"],
  "user.ban":           ["banned a user",           "ember"],
  "user.unban":         ["unbanned a user",         "sage"],
  "user.shadow_ban":    ["shadow-banned a user",    "rose"],
  "user.flag":          ["flagged a user",          "butter"],
  "user.warn":          ["warned a user",           "butter"],
  "user.delete":        ["deleted a user",          "ember"],
  "user.note":          ["added a note",            "muted"],
  "user.unflag":        ["unflagged a user",        "muted"],
  "user.unshadow_ban":  ["lifted shadow-ban",       "muted"],
  "community_post.delete": ["removed a community post", "ember"],
  "story.delete":       ["removed a story",         "ember"],
  "platform.announce":  ["broadcast announcement",  "sage"],
};

const timeAgo = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  const s = Math.floor((Date.now() - d.getTime()) / 1000);
  if (s < 60)     return `${s}s ago`;
  if (s < 3600)   return `${Math.floor(s / 60)}m ago`;
  if (s < 86400)  return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

/* ================================================================== */
/* PAGE                                                                */
/* ================================================================== */
export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [period, setPeriod] = useState("7d");
  const [refreshing, setRefreshing] = useState(false);

  // Announcement composer
  const [announceOpen, setAnnounceOpen] = useState(false);
  const [announceText, setAnnounceText] = useState("");
  const [announcing, setAnnouncing] = useState(false);
  const [announceMsg, setAnnounceMsg] = useState("");

  const load = (silent = false) => {
    if (!silent) setLoading(true);
    setRefreshing(true);
    api
      .adminStatsPeriod(period)
      .then((res) => { setData(res); setError(""); })
      .catch(() => setError("Couldn't load analytics."))
      .finally(() => { setLoading(false); setRefreshing(false); });
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [period]);

  const sendAnnouncement = async () => {
    if (!announceText.trim()) return;
    setAnnouncing(true);
    setAnnounceMsg("");
    try {
      const res = await api.adminAnnounce(announceText.trim());
      const n = res?.recipients ?? 0;
      setAnnounceMsg(
        n > 0
          ? `Delivered to ${n.toLocaleString()} user${n === 1 ? "" : "s"}.`
          : "Sent — no eligible recipients."
      );
      setAnnounceText("");
    } catch {
      setAnnounceMsg("Failed to send.");
    } finally {
      setAnnouncing(false);
    }
  };

  const totals         = data?.totals          || {};
  const userGrowth     = data?.user_growth     || [];
  const recipeUploads  = data?.recipe_uploads  || [];
  const cuisineMix     = data?.cuisine_mix     || [];
  const weekdayActivity= data?.weekday_activity|| [];
  const topCreators    = data?.top_creators    || [];

  const generatedAt = data?.generated_at;
  const generatedText = useMemo(() => {
    if (!generatedAt) return "";
    const d = new Date(generatedAt);
    return d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  }, [generatedAt]);

  /* -------------- Actions in header -------------- */
  const headerActions = (
    <div className="flex items-center gap-2">
      <button
        onClick={() => load(true)}
        disabled={refreshing}
        title="Refresh"
        aria-label="Refresh"
        className="h-10 w-10 grid place-items-center rounded-full border border-forest-500/15 text-forest-700 hover:bg-forest-500/5 transition-colors disabled:opacity-60 cursor-pointer"
      >
        <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
      </button>
      <button
        onClick={() => setAnnounceOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 bg-forest-500 hover:bg-forest-600 text-cream-50 px-4 py-2.5 rounded-full text-[13px] font-medium shadow-soft hover:shadow-card transition-all"
      >
        <Megaphone size={14} />
        Announcement
      </button>
    </div>
  );

  return (
    <AdminLayout
      title="Dashboard"
      subtitle={
        generatedText
          ? `Bird's-eye view · refreshed at ${generatedText}`
          : "Bird's-eye view of the kitchen."
      }
      actions={headerActions}
    >
      {/* ============ Period filter chips ============ */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <span className="text-[11.5px] uppercase tracking-wider text-forest-500/60 font-medium mr-1">
          Period
        </span>
        {PERIODS.map((p) => (
          <button
            key={p.value}
            onClick={() => setPeriod(p.value)}
            className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-medium border transition-all cursor-pointer ${
              period === p.value
                ? "bg-forest-500 text-cream-50 border-forest-500 shadow-soft"
                : "bg-cream-50 text-forest-700 border-forest-500/10 hover:border-forest-500/30 hover:-translate-y-0.5"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* ============ Announcement composer ============ */}
      <AnimatePresence>
        {announceOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -8, height: 0 }}
            className="mb-6 overflow-hidden"
          >
            <div className="rounded-3xl bg-cream-50 border border-forest-500/10 shadow-soft p-5">
              <div className="flex items-center gap-2 mb-3">
                <Megaphone size={14} className="text-ember-500" />
                <h3 className="font-serif text-lg text-forest-700">Broadcast a message</h3>
              </div>
              <textarea
                value={announceText}
                onChange={(e) => setAnnounceText(e.target.value)}
                rows={3}
                placeholder="Hi everyone — quick heads-up that…"
                className="w-full px-4 py-3 rounded-2xl bg-cream-100 border border-forest-500/10 focus:border-ember-500/40 focus:bg-cream-50 outline-none text-[14px] text-forest-700 placeholder:text-forest-500/45 resize-none transition-all"
              />
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-[11.5px] text-forest-500/55 italic">
                  Fans out to every active (non-admin, non-banned) user's notification bell.
                </span>
                <button
                  onClick={sendAnnouncement}
                  disabled={announcing || !announceText.trim()}
                  className="inline-flex items-center gap-1.5 bg-ember-500 hover:bg-ember-600 disabled:opacity-60 text-white px-5 py-2.5 rounded-full text-[13px] font-medium transition-all shadow-soft"
                >
                  <Send size={13} /> Send
                </button>
              </div>
              {announceMsg && (
                <div className="mt-3 text-[12.5px] text-sage-400">{announceMsg}</div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <div className="rounded-3xl bg-cream-50 border border-ember-500/20 p-6 text-ember-600 text-[13.5px]">
          {error}
        </div>
      ) : (
        <>
          {/* ============ HEADLINE METRICS ============ */}
          <SectionLabel>Overview</SectionLabel>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              icon={Users}
              label="Total users"
              value={totals.users || 0}
              delta={totals.new_users_week ? `+${totals.new_users_week} this week` : null}
              tone="forest"
              trend={<Sparkline data={userGrowth.map((d) => d.value)} />}
            />
            <StatCard
              icon={Activity}
              label="Active today"
              value={totals.active_today || 0}
              tone="sage"
              hint="last_seen heuristic"
            />
            <StatCard
              icon={ChefHat}
              label="Total recipes"
              value={totals.recipes || 0}
              delta={totals.recipes_week ? `+${totals.recipes_week} this week` : null}
              tone="ember"
              trend={
                <Sparkline
                  data={recipeUploads.map((d) => d.value)}
                  stroke="rgb(var(--c-forest-500))"
                  fill="rgb(var(--c-forest-500) / 0.15)"
                />
              }
            />
            <StatCard
              icon={Sparkles}
              label="Posted today"
              value={totals.recipes_today || 0}
              tone="butter"
            />
          </div>

          {/* ============ ENGAGEMENT ROW ============ */}
          <SectionLabel className="mt-8">Engagement</SectionLabel>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              icon={Heart}
              label="Total likes"
              value={totals.total_likes || 0}
              tone="rose"
            />
            <StatCard
              icon={Bookmark}
              label="Total saves"
              value={totals.total_saves || 0}
              tone="sage"
            />
            <StatCard
              icon={Film}
              label="Stories live"
              value={totals.stories || 0}
              tone="butter"
              hint="auto-expire in 24h"
            />
            <StatCard
              icon={MessageSquare}
              label="Community posts"
              value={totals.community_posts || 0}
              tone="ember"
            />
          </div>

          {/* ============ SAFETY ROW ============ */}
          <SectionLabel className="mt-8">Safety</SectionLabel>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={Flag} label="Pending reports" value={totals.pending_reports || 0} tone="ember" />
            <StatCard icon={AlertTriangle} label="Banned users" value={totals.banned_users || 0} tone="rose" />
            <StatCard icon={TrendingUp} label="Engagement / recipe" value={`${totals.engagement_rate ?? 0}×`} tone="forest" hint="likes + saves" />
            <StatCard icon={Flag} label="Flagged accounts" value={totals.flagged_accounts || 0} tone="butter" />
          </div>

          {/* ============ CHARTS GRID ============ */}
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-4">
            <ChartCard
              title="Recipe uploads"
              subtitle={`Daily new recipes · ${periodLabel(period)}`}
              span={2}
              badge={<StatusBadge tone="ember">{periodLabel(period)}</StatusBadge>}
            >
              <Bars data={recipeUploads} height={220} />
            </ChartCard>

            <ChartCard
              title="User growth"
              subtitle="New sign-ups per day"
              badge={<StatusBadge tone="sage">{periodLabel(period)}</StatusBadge>}
            >
              <Bars data={userGrowth} height={220} />
            </ChartCard>
          </div>

          <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
            <ChartCard title="Cuisine mix" subtitle="Recipes by cuisine">
              {cuisineMix.length > 0 ? (
                <Donut data={cuisineMix} />
              ) : (
                <EmptyChart label="No recipes yet" />
              )}
            </ChartCard>

            <ChartCard
              title="Weekly rhythm"
              subtitle="When people post recipes"
              span={2}
            >
              <HeatmapRow data={weekdayActivity} />
              <p className="mt-3 text-[11.5px] text-forest-500/55 italic">
                Darker = more recipes posted that day of the week. Helps you
                pick when to send announcements.
              </p>
            </ChartCard>
          </div>

          {/* ============ TOP LISTS ============ */}
          <SectionLabel className="mt-8">Leaderboards</SectionLabel>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <TopList
              title="Most liked"
              icon={Heart}
              items={data?.most_liked || []}
              metric="likes_count"
              metricLabel="likes"
            />
            <TopList
              title="Most reported"
              icon={Flag}
              items={data?.most_reported || []}
              metric="report_count"
              metricLabel="reports"
              tone="ember"
            />
            <TopCreators items={topCreators} />
          </div>

          {/* ============ ACTIVITY ============ */}
          <div className="mt-8 rounded-3xl bg-cream-50 border border-forest-500/10 shadow-soft p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <ScrollText size={15} className="text-forest-500/70" />
                <h3 className="font-serif text-lg text-forest-700">Recent admin activity</h3>
              </div>
              <Link
                to="/admin/logs"
                className="inline-flex items-center gap-1 text-[12.5px] text-ember-500 hover:text-ember-600 font-medium group"
              >
                View all <ChevronRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>
            {data?.recent_actions?.length ? (
              <ul className="space-y-1">
                {data.recent_actions.map((a) => {
                  const [phrase, tone] = ACTION_PHRASE[a.action] || [a.action, "muted"];
                  return (
                    <li
                      key={a.id}
                      className="flex items-center gap-3 p-2.5 rounded-2xl hover:bg-cream-100 transition-colors"
                    >
                      <span className="h-2 w-2 rounded-full bg-ember-500/70 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-[13.5px] text-forest-700">
                          <span className="font-medium">{a.admin || "Admin"}</span>{" "}
                          <span className="text-forest-500/75">{phrase}</span>
                        </div>
                        <div className="text-[11px] text-forest-500/55">
                          {a.target} · {timeAgo(a.created_at)}
                        </div>
                      </div>
                      <StatusBadge tone={tone}>{a.action.split(".")[0]}</StatusBadge>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="text-[13px] text-forest-500/60 py-6 text-center">
                Nothing logged yet. Quiet kitchen.
              </div>
            )}
          </div>
        </>
      )}
    </AdminLayout>
  );
}

/* ------------------------------------------------------------------ */
/* Subcomponents                                                       */
/* ------------------------------------------------------------------ */

function SectionLabel({ children, className = "" }) {
  return (
    <div className={`mb-3 text-[11px] uppercase tracking-[0.16em] text-forest-500/55 font-medium ${className}`}>
      {children}
    </div>
  );
}

function ChartCard({ title, subtitle, badge, children, span = 1 }) {
  return (
    <div
      className={`rounded-3xl bg-cream-50 border border-forest-500/10 shadow-soft p-5 ${
        span === 2 ? "lg:col-span-2" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <h3 className="font-serif text-lg text-forest-700 leading-tight">{title}</h3>
          {subtitle && (
            <p className="text-[12px] text-forest-500/60 mt-0.5">{subtitle}</p>
          )}
        </div>
        {badge}
      </div>
      {children}
    </div>
  );
}

function EmptyChart({ label }) {
  return (
    <div className="py-12 text-center text-[13px] text-forest-500/55">{label}</div>
  );
}

function periodLabel(p) {
  return PERIODS.find((x) => x.value === p)?.label || p;
}

function TopList({ title, icon: Icon, items, metric, metricLabel, tone = "sage" }) {
  return (
    <div className="rounded-3xl bg-cream-50 border border-forest-500/10 shadow-soft p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Icon size={15} className="text-forest-500/70" />
          <h3 className="font-serif text-lg text-forest-700">{title}</h3>
        </div>
      </div>
      {items.length === 0 ? (
        <div className="text-[13px] text-forest-500/60 py-6 text-center">Quiet for now.</div>
      ) : (
        <ol className="space-y-1">
          {items.map((r, i) => (
            <li
              key={r.id}
              className="flex items-center gap-3 p-2.5 rounded-2xl hover:bg-cream-100 transition-colors"
            >
              <span className="text-[12px] text-forest-500/55 w-5 tabular-nums">{i + 1}.</span>
              <Link
                to={`/recipes/${r.id}`}
                target="_blank"
                className="min-w-0 flex-1 truncate text-[13.5px] text-forest-700 hover:text-ember-500 transition-colors"
                title={r.title}
              >
                {r.title}
              </Link>
              <StatusBadge tone={tone}>
                {r[metric] || 0} {metricLabel}
              </StatusBadge>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function TopCreators({ items = [] }) {
  return (
    <div className="rounded-3xl bg-cream-50 border border-forest-500/10 shadow-soft p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Users size={15} className="text-forest-500/70" />
          <h3 className="font-serif text-lg text-forest-700">Top creators</h3>
        </div>
      </div>
      {items.length === 0 ? (
        <div className="text-[13px] text-forest-500/60 py-6 text-center">Quiet for now.</div>
      ) : (
        <ol className="space-y-1.5">
          {items.map((u, i) => (
            <li
              key={u.id}
              className="flex items-center gap-3 p-2 rounded-2xl hover:bg-cream-100 transition-colors"
            >
              <span className="text-[12px] text-forest-500/55 w-5 tabular-nums">{i + 1}.</span>
              <div className="h-9 w-9 rounded-full overflow-hidden bg-gradient-to-br from-ember-400 to-forest-500 grid place-items-center text-cream-50 text-[12px] font-semibold shrink-0">
                {u.avatar_url
                  ? <img src={u.avatar_url} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  : (u.username?.[0] || "?").toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <Link
                  to={`/users/${u.username}`}
                  target="_blank"
                  className="block text-[13.5px] font-medium text-forest-700 hover:text-ember-500 truncate"
                >
                  @{u.username}
                </Link>
                <div className="text-[11.5px] text-forest-500/65 tabular-nums">
                  {u.recipes_count} recipe{u.recipes_count === 1 ? "" : "s"}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-[13.5px] font-medium text-forest-700 tabular-nums">
                  {u.followers_count.toLocaleString()}
                </div>
                <div className="text-[10.5px] uppercase tracking-wider text-forest-500/55">
                  followers
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="h-[120px] rounded-3xl bg-cream-50 border border-forest-500/8 shimmer"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 h-64 rounded-3xl bg-cream-50 border border-forest-500/8 shimmer" />
        <div className="h-64 rounded-3xl bg-cream-50 border border-forest-500/8 shimmer" />
      </div>
    </div>
  );
}

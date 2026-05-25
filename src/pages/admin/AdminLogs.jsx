import { useEffect, useState } from "react";
import {
  ChefHat,
  Users,
  Shield,
  Megaphone,
  Activity,
  RefreshCw,
} from "lucide-react";
import AdminLayout from "../../components/admin/AdminLayout";
import StatusBadge from "../../components/admin/StatusBadge";
import { api } from "../../lib/api";

const ACTION_DICT = {
  "recipe.delete":      { phrase: "deleted recipe",        tone: "ember",  icon: ChefHat },
  "recipe.feature":     { phrase: "featured recipe",       tone: "butter", icon: ChefHat },
  "recipe.unfeature":   { phrase: "unfeatured recipe",     tone: "muted",  icon: ChefHat },
  "recipe.pin":         { phrase: "pinned recipe",         tone: "sage",   icon: ChefHat },
  "recipe.unpin":       { phrase: "unpinned recipe",       tone: "muted",  icon: ChefHat },
  "recipe.bulk_delete": { phrase: "bulk-deleted recipes",  tone: "ember",  icon: ChefHat },
  "user.ban":           { phrase: "banned user",           tone: "ember",  icon: Users },
  "user.unban":         { phrase: "unbanned user",         tone: "sage",   icon: Users },
  "user.shadow_ban":    { phrase: "shadow-banned user",    tone: "rose",   icon: Users },
  "user.unshadow_ban":  { phrase: "lifted shadow-ban",     tone: "muted",  icon: Users },
  "user.flag":          { phrase: "flagged user",          tone: "butter", icon: Users },
  "user.unflag":        { phrase: "unflagged user",        tone: "muted",  icon: Users },
  "user.warn":          { phrase: "warned user",           tone: "butter", icon: Users },
  "user.note":          { phrase: "added moderation note", tone: "muted",  icon: Users },
  "user.delete":        { phrase: "deleted user",          tone: "ember",  icon: Users },
  "platform.announce":  { phrase: "broadcast announcement",tone: "sage",   icon: Megaphone },
};

const fmt = (iso) =>
  iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "";

export default function AdminLogs() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api.adminActivity(100)
      .then((res) => setItems(res.items || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  return (
    <AdminLayout
      title="Activity log"
      subtitle="Every meaningful admin action gets a row. This is the audit trail."
      actions={
        <button
          onClick={load}
          className="inline-flex items-center gap-1.5 bg-cream-50 hover:bg-cream-100 text-forest-700 border border-forest-500/15 px-4 py-2.5 rounded-full text-[13px] font-medium transition-colors"
        >
          <RefreshCw size={13} /> Refresh
        </button>
      }
    >
      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-14 rounded-2xl bg-cream-50 border border-forest-500/8 shimmer" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl bg-cream-50 border border-forest-500/10 p-12 text-center">
          <Activity className="mx-auto text-forest-500/60 mb-3" size={28} />
          <h3 className="font-serif text-2xl text-forest-700">Quiet kitchen.</h3>
          <p className="mt-2 text-[13.5px] text-forest-500/70">
            No admin actions logged yet.
          </p>
        </div>
      ) : (
        <ol className="relative">
          {/* timeline rail */}
          <span className="absolute left-[19px] top-2 bottom-2 w-px bg-forest-500/10" aria-hidden="true" />
          <div className="space-y-3">
            {items.map((a) => {
              const meta = ACTION_DICT[a.action] || { phrase: a.action, tone: "muted", icon: Shield };
              const Icon = meta.icon;
              const targetText =
                a.meta?.username ? `@${a.meta.username}` :
                a.meta?.title ? `"${a.meta.title}"` :
                a.meta?.message ? `"${a.meta.message.slice(0, 80)}${a.meta.message.length > 80 ? "…" : ""}"` :
                a.target_id ? `${a.target_type}:${a.target_id.slice(0, 8)}…` : "";

              return (
                <li key={a.id} className="relative pl-12">
                  <span className="absolute left-2 top-3 h-8 w-8 rounded-full bg-cream-50 border border-forest-500/10 grid place-items-center text-forest-700 shadow-soft">
                    <Icon size={14} />
                  </span>
                  <div className="rounded-2xl bg-cream-50 border border-forest-500/10 px-4 py-3 hover:shadow-soft transition-shadow">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[13.5px] text-forest-700">
                        <span className="font-medium">{a.admin_username || "admin"}</span>
                        <span className="text-forest-500/75"> {meta.phrase} </span>
                        {targetText && (
                          <span className="text-forest-700">{targetText}</span>
                        )}
                      </span>
                      <StatusBadge tone={meta.tone} size="xs">{a.action}</StatusBadge>
                      <span className="ml-auto text-[11.5px] text-forest-500/55 tabular-nums">
                        {fmt(a.created_at)}
                      </span>
                    </div>
                    {a.meta?.reason && (
                      <div className="mt-1.5 text-[12px] text-forest-500/70 italic">
                        Reason: {a.meta.reason}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </div>
        </ol>
      )}
    </AdminLayout>
  );
}

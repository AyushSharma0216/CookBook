import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Trash2,
  Filter,
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  Eye,
  Clock,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Type,
  ChefHat,
  X,
} from "lucide-react";
import AdminLayout from "../../components/admin/AdminLayout";
import StatusBadge from "../../components/admin/StatusBadge";
import ConfirmModal from "../../components/admin/ConfirmModal";
import { api } from "../../lib/api";

const POST_KINDS = [
  { value: "",         label: "All" },
  { value: "thought",  label: "Thought" },
  { value: "photo",    label: "Photo" },
  { value: "poll",     label: "Poll" },
  { value: "quote",    label: "Quote" },
  { value: "repost",   label: "Repost" },
];

const STORY_TYPES = [
  { value: "",       label: "All"   },
  { value: "photo",  label: "Photo" },
  { value: "text",   label: "Text"  },
  { value: "recipe", label: "Recipe"},
];

export default function AdminCommunity() {
  const [tab, setTab] = useState("posts"); // 'posts' | 'stories'
  const [toast, setToast] = useState("");

  const flash = (m) => { setToast(m); setTimeout(() => setToast(""), 2500); };

  return (
    <AdminLayout
      title="Community"
      subtitle="Posts, stories, and the rest of the public square."
    >
      <div className="mb-5 inline-flex items-center gap-1 bg-cream-50 border border-forest-500/10 rounded-full p-1 shadow-soft">
        <TabBtn active={tab === "posts"}   onClick={() => setTab("posts")}   label="Posts" />
        <TabBtn active={tab === "stories"} onClick={() => setTab("stories")} label="Stories" />
      </div>

      {tab === "posts"
        ? <PostsPanel onFlash={flash} />
        : <StoriesPanel onFlash={flash} />}

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-forest-700 text-cream-50 px-5 py-2.5 rounded-full text-[13px] shadow-float">
          {toast}
        </div>
      )}
    </AdminLayout>
  );
}

/* ================================================================== */
/* POSTS PANEL                                                         */
/* ================================================================== */
function PostsPanel({ onFlash }) {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage]   = useState(1);
  const [perPage] = useState(20);
  const [q, setQ]       = useState("");
  const [kind, setKind] = useState("");
  const [loading, setLoading] = useState(true);
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () => {
    setLoading(true);
    api.adminCommunityPosts({ q, kind, page, perPage })
      .then((res) => { setRows(res.items || []); setTotal(res.total || 0); })
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [page, kind]);
  useEffect(() => {
    const t = setTimeout(() => { setPage(1); load(); }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [q]);

  const doDelete = async (id) => {
    setBusy(true);
    try {
      await api.adminDeleteCommunityPost(id);
      setRows((rs) => rs.filter((r) => r.id !== id));
      onFlash("Post deleted.");
    } catch { onFlash("Failed."); }
    finally { setBusy(false); setConfirm(null); }
  };

  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return (
    <>
      <Toolbar
        q={q}
        onQ={setQ}
        value={kind}
        onChange={(v) => { setKind(v); setPage(1); }}
        options={POST_KINDS}
        label="Kind"
        placeholder="Search by author or text…"
      />

      {loading ? (
        <CardListSkeleton />
      ) : rows.length === 0 ? (
        <EmptyPanel label="No posts match." />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {rows.map((p) => (
            <motion.article
              key={p.id}
              whileHover={{ y: -3 }}
              className="rounded-3xl bg-cream-50 border border-forest-500/10 shadow-soft overflow-hidden flex flex-col"
            >
              {p.image && (
                <div className="aspect-[16/10] bg-cream-200 overflow-hidden">
                  <img src={p.image} alt="" className="w-full h-full object-cover" loading="lazy" />
                </div>
              )}
              <div className="p-4 flex-1 flex flex-col">
                <div className="flex items-center gap-2 mb-2">
                  <span className="h-7 w-7 rounded-full overflow-hidden bg-gradient-to-br from-ember-400 to-forest-500 grid place-items-center text-cream-50 text-[10px] font-semibold shrink-0">
                    {p.author_avatar_url
                      ? <img src={p.author_avatar_url} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                      : (p.author_username?.[0] || "?").toUpperCase()}
                  </span>
                  <span className="text-[12.5px] font-medium text-forest-700 truncate">
                    @{p.author_username || "—"}
                  </span>
                  <StatusBadge tone="muted" size="xs">{p.kind || "post"}</StatusBadge>
                </div>
                <p className="text-[13px] text-forest-500/85 leading-relaxed line-clamp-3">
                  {p.preview || "(no text)"}
                </p>
                <div className="mt-auto pt-3 flex items-center justify-between text-[11.5px] text-forest-500/65">
                  <span className="inline-flex items-center gap-1">
                    <Heart size={11} className="text-ember-500" /> {p.likes}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageCircle size={11} /> {p.comments}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock size={11} /> {timeAgo(p.created_at)}
                  </span>
                </div>
              </div>
              <div className="flex border-t border-forest-500/5">
                <Link
                  to="/community"
                  target="_blank"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 text-[12.5px] text-forest-700 hover:bg-cream-100 transition-colors"
                >
                  <ExternalLink size={11} /> Open
                </Link>
                <button
                  onClick={() => setConfirm({ id: p.id, label: p.preview?.slice(0, 40) || "(post)" })}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 text-[12.5px] text-ember-600 hover:bg-ember-500/10 transition-colors border-l border-forest-500/5"
                >
                  <Trash2 size={11} /> Remove
                </button>
              </div>
            </motion.article>
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPage={setPage} />

      <ConfirmModal
        open={!!confirm}
        title={`Remove this post?`}
        description="The post will be deleted for everyone. This cannot be undone."
        confirmLabel="Remove post"
        busy={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={() => doDelete(confirm.id)}
      />
    </>
  );
}

/* ================================================================== */
/* STORIES PANEL                                                       */
/* ================================================================== */
function StoriesPanel({ onFlash }) {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [perPage] = useState(20);
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [loading, setLoading] = useState(true);
  const [confirm, setConfirm] = useState(null);
  const [preview, setPreview] = useState(null);  // story being previewed
  const [busy, setBusy] = useState(false);

  const load = () => {
    setLoading(true);
    api.adminStories({ q, type, page, perPage })
      .then((res) => { setRows(res.items || []); setTotal(res.total || 0); })
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [page, type]);
  useEffect(() => {
    const t = setTimeout(() => { setPage(1); load(); }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [q]);

  const doDelete = async (id) => {
    setBusy(true);
    try {
      await api.adminDeleteStory(id);
      setRows((rs) => rs.filter((r) => r.id !== id));
      onFlash("Story removed.");
    } catch { onFlash("Failed."); }
    finally { setBusy(false); setConfirm(null); }
  };

  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return (
    <>
      <Toolbar
        q={q}
        onQ={setQ}
        value={type}
        onChange={(v) => { setType(v); setPage(1); }}
        options={STORY_TYPES}
        label="Type"
        placeholder="Search by author or caption…"
      />

      {loading ? (
        <CardListSkeleton tall />
      ) : rows.length === 0 ? (
        <EmptyPanel label="No stories active." />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {rows.map((s) => (
            <motion.button
              key={s.id}
              type="button"
              whileHover={{ y: -3 }}
              onClick={() => setPreview(s)}
              className="relative rounded-3xl overflow-hidden border border-forest-500/10 shadow-soft bg-cream-50 aspect-[9/14] cursor-pointer text-left focus:outline-none focus:ring-2 focus:ring-ember-500/60"
              title="Click to preview"
            >
              {/* Background */}
              {s.media_type === "photo" && s.media_url ? (
                <img
                  src={s.media_url}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover"
                  loading="lazy"
                />
              ) : s.media_type === "text" ? (
                <div className="absolute inset-0 bg-gradient-to-br from-ember-400 via-forest-500 to-forest-700 grid place-items-center p-3">
                  <p className="text-cream-50 text-[13px] font-serif text-center leading-snug line-clamp-6">
                    {s.text_body || "(no text)"}
                  </p>
                </div>
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-sage-300 via-cream-200 to-butter-300 grid place-items-center">
                  <ChefHat size={28} className="text-forest-700" />
                </div>
              )}

              {/* Overlay scrim for legibility */}
              <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-forest-800/85 via-forest-800/40 to-transparent" />

              {/* Top corner badges */}
              <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1">
                <StatusBadge tone="muted" size="xs" icon={typeIcon(s.media_type)}>
                  {s.media_type || "story"}
                </StatusBadge>
                {s.is_live && <StatusBadge tone="ember" size="xs" solid>live</StatusBadge>}
              </div>

              {/* Footer */}
              <div className="absolute inset-x-0 bottom-0 p-2.5 text-cream-50">
                <div className="text-[12px] font-medium truncate">@{s.author_username || "—"}</div>
                <div className="flex items-center gap-2.5 text-[10.5px] text-cream-50/80 mt-0.5">
                  <span className="inline-flex items-center gap-1">
                    <Eye size={10} /> {s.viewers_count}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Heart size={10} /> {s.reactions_count}
                  </span>
                  <span className="ml-auto inline-flex items-center gap-1">
                    <Clock size={10} /> {timeAgo(s.created_at)}
                  </span>
                </div>
              </div>

              {/* Remove button — floating; stops click bubbling so it
                  doesn't trigger the card's preview opener. */}
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirm({ id: s.id, label: `${s.author_username}'s story` });
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.stopPropagation();
                    e.preventDefault();
                    setConfirm({ id: s.id, label: `${s.author_username}'s story` });
                  }
                }}
                title="Remove story"
                className="absolute top-2 right-2 h-7 w-7 grid place-items-center rounded-full bg-cream-50/90 hover:bg-ember-500 hover:text-white text-forest-700 shadow-soft transition-colors cursor-pointer"
              >
                <Trash2 size={12} />
              </span>
            </motion.button>
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPage={setPage} />

      <ConfirmModal
        open={!!confirm}
        title={`Remove ${confirm?.label || "this story"}?`}
        description="Stories auto-expire after 24h. Removing it now takes it down immediately."
        confirmLabel="Remove"
        busy={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={() => doDelete(confirm.id)}
      />

      <StoryPreviewModal
        story={preview}
        onClose={() => setPreview(null)}
        onDelete={() => {
          setConfirm({ id: preview.id, label: `${preview.author_username}'s story` });
          setPreview(null);
        }}
      />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Shared bits                                                         */
/* ------------------------------------------------------------------ */

function TabBtn({ active, onClick, label }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-1.5 rounded-full text-[12.5px] font-medium transition-colors cursor-pointer ${
        active
          ? "bg-forest-500 text-cream-50 shadow-soft"
          : "text-forest-700 hover:bg-cream-200"
      }`}
    >
      {label}
    </button>
  );
}

function Toolbar({ q, onQ, value, onChange, options, label, placeholder }) {
  return (
    <div className="mb-5 flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-3xl bg-cream-50 border border-forest-500/10 shadow-soft">
      <div className="relative flex-1 max-w-md">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-forest-500/55" />
        <input
          type="text"
          value={q}
          onChange={(e) => onQ(e.target.value)}
          placeholder={placeholder}
          className="w-full pl-10 pr-3 py-2.5 rounded-full bg-cream-100 border border-forest-500/10 focus:border-ember-500/40 focus:bg-cream-50 outline-none text-[13.5px] text-forest-700 placeholder:text-forest-500/45 transition-all"
        />
      </div>
      <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cream-100 border border-forest-500/10 text-[12.5px] cursor-pointer">
        <Filter size={12} className="text-forest-500/65" />
        <span className="text-forest-500/65">{label}:</span>
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="bg-transparent outline-none font-medium text-forest-700 cursor-pointer pr-1"
        >
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </label>
    </div>
  );
}

function Pagination({ page, totalPages, onPage }) {
  if (totalPages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-between px-4 py-3 rounded-full bg-cream-50 border border-forest-500/8 text-[12.5px] text-forest-500/75">
      <span>Page <span className="text-forest-700 font-medium">{page}</span> of {totalPages}</span>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onPage(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="h-8 w-8 grid place-items-center rounded-full hover:bg-cream-200 disabled:opacity-40 transition-colors"
        >
          <ChevronLeft size={14} />
        </button>
        <button
          onClick={() => onPage(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          className="h-8 w-8 grid place-items-center rounded-full hover:bg-cream-200 disabled:opacity-40 transition-colors"
        >
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}

function CardListSkeleton({ tall = false }) {
  return (
    <div className={`grid ${tall ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5" : "sm:grid-cols-2 lg:grid-cols-3"} gap-3`}>
      {Array.from({ length: tall ? 10 : 6 }).map((_, i) => (
        <div key={i} className={`rounded-3xl bg-cream-50 border border-forest-500/8 shimmer ${tall ? "aspect-[9/14]" : "h-48"}`} />
      ))}
    </div>
  );
}

function EmptyPanel({ label }) {
  return (
    <div className="rounded-3xl bg-cream-50 border border-forest-500/10 p-12 text-center">
      <p className="text-[14px] text-forest-500/65">{label}</p>
    </div>
  );
}

function typeIcon(t) {
  return t === "photo" ? ImageIcon : t === "text" ? Type : t === "recipe" ? ChefHat : Film;
}

/* ------------------------------------------------------------------ */
/* Story preview modal — full-bleed look matching the real viewer     */
/* ------------------------------------------------------------------ */
function StoryPreviewModal({ story, onClose, onDelete }) {
  // Close on Escape
  useEffect(() => {
    if (!story) return;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [story, onClose]);

  return (
    <AnimatePresence>
      {story && (
        <motion.div
          key="story-scrim"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[60] grid place-items-center bg-forest-800/80 backdrop-blur-sm px-4 py-6"
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0,  scale: 1 }}
            exit={{    opacity: 0, y: 8,  scale: 0.97 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[400px] aspect-[9/16] rounded-4xl overflow-hidden shadow-float border border-forest-500/15 bg-cream-50"
          >
            {/* Background */}
            {story.media_type === "photo" && story.media_url ? (
              <img
                src={story.media_url}
                alt=""
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : story.media_type === "text" ? (
              <div className="absolute inset-0 bg-gradient-to-br from-ember-400 via-forest-500 to-forest-700 grid place-items-center p-8">
                <p className="text-cream-50 text-[1.4rem] sm:text-[1.65rem] font-serif text-center leading-snug">
                  {story.text_body || "(no text)"}
                </p>
              </div>
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-sage-300 via-cream-200 to-butter-300 grid place-items-center">
                <ChefHat size={64} className="text-forest-700" />
              </div>
            )}

            {/* Caption overlay if photo + caption */}
            {story.media_type === "photo" && story.caption && (
              <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 text-center">
                <p className="text-cream-50 text-[1.1rem] font-serif drop-shadow-lg">
                  {story.caption}
                </p>
              </div>
            )}

            {/* Top header — close + author */}
            <div className="absolute inset-x-0 top-0 p-4 bg-gradient-to-b from-forest-800/85 via-forest-800/40 to-transparent">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-full bg-cream-50 grid place-items-center text-forest-700 text-[12px] font-semibold ring-2 ring-cream-50/30 overflow-hidden shrink-0">
                  {story.author_avatar_url ? (
                    <img src={story.author_avatar_url} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  ) : (
                    (story.author_username?.[0] || "?").toUpperCase()
                  )}
                </div>
                <div className="min-w-0 flex-1 text-cream-50">
                  <div className="text-[13px] font-medium truncate">
                    @{story.author_username || "—"}
                  </div>
                  <div className="text-[11px] text-cream-50/75 flex items-center gap-1.5">
                    <Clock size={10} />
                    {timeAgo(story.created_at)}
                    <span className="text-cream-50/45">·</span>
                    <StatusBadge tone="muted" size="xs" icon={typeIcon(story.media_type)}>
                      {story.media_type || "story"}
                    </StatusBadge>
                    {story.is_live && (
                      <StatusBadge tone="ember" size="xs" solid>live</StatusBadge>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className="h-9 w-9 grid place-items-center rounded-full bg-cream-50/15 hover:bg-cream-50/30 text-cream-50 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Bottom footer — engagement + admin actions */}
            <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-forest-800/90 via-forest-800/50 to-transparent">
              <div className="flex items-center gap-3 mb-3 text-cream-50/85 text-[12px]">
                <span className="inline-flex items-center gap-1.5">
                  <Eye size={12} /> {story.viewers_count} view{story.viewers_count === 1 ? "" : "s"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Heart size={12} /> {story.reactions_count}
                </span>
              </div>
              <button
                type="button"
                onClick={onDelete}
                className="w-full inline-flex items-center justify-center gap-1.5 bg-ember-500 hover:bg-ember-600 text-white px-4 py-2.5 rounded-full text-[13px] font-medium transition-colors shadow-soft"
              >
                <Trash2 size={13} /> Remove this story
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function timeAgo(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const s = Math.floor((Date.now() - d.getTime()) / 1000);
  if (s < 60)    return `${s}s`;
  if (s < 3600)  return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

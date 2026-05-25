import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Ban,
  EyeOff,
  Flag,
  AlertTriangle,
  StickyNote,
  ShieldCheck,
  CheckCircle,
  Bell,
  Send,
  X,
} from "lucide-react";
import AdminLayout from "../../components/admin/AdminLayout";
import StatusBadge from "../../components/admin/StatusBadge";
import ConfirmModal from "../../components/admin/ConfirmModal";
import { api } from "../../lib/api";

const FILTERS = [
  { value: "",        label: "All" },
  { value: "banned",  label: "Banned" },
  { value: "shadow",  label: "Shadow-banned" },
  { value: "flagged", label: "Flagged" },
];

export default function AdminUsers() {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [perPage] = useState(20);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const [confirm, setConfirm] = useState(null);
  const [notify, setNotify]   = useState(null); // user being notified
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState("");
  const [toast, setToast] = useState("");

  const load = () => {
    setLoading(true);
    api
      .adminUsers({ q, filter, page, perPage })
      .then((res) => {
        setRows(res.items || []);
        setTotal(res.total || 0);
      })
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [page, filter]);
  useEffect(() => {
    const t = setTimeout(() => { setPage(1); load(); }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [q]);

  const flash = (msg) => { setToast(msg); setTimeout(() => setToast(""), 2500); };

  const refresh = (id, patch) =>
    setRows((rs) => rs.map((r) => r.id === id ? { ...r, ...patch } : r));

  const doBan = async (id) => {
    setBusy(true);
    try {
      await api.adminBanUser(id, reason);
      refresh(id, { is_banned: true, ban_reason: reason || "Violates community guidelines." });
      flash("User banned.");
    } catch { flash("Failed."); }
    finally { setBusy(false); setConfirm(null); setReason(""); }
  };
  const doUnban = async (u) => {
    try { await api.adminUnbanUser(u.id); refresh(u.id, { is_banned: false, ban_reason: null }); flash("Unbanned."); }
    catch { flash("Failed."); }
  };
  const doShadow = async (u) => {
    try { await api.adminShadowBanUser(u.id); refresh(u.id, { shadow_banned: !u.shadow_banned }); flash(u.shadow_banned ? "Lifted." : "Shadow-banned."); }
    catch { flash("Failed."); }
  };
  const doFlag = async (u) => {
    try { await api.adminFlagUser(u.id); refresh(u.id, { flagged: !u.flagged }); flash(u.flagged ? "Unflagged." : "Flagged."); }
    catch { flash("Failed."); }
  };
  const doWarn = async (id) => {
    try {
      const res = await api.adminWarnUser(id, "Verbal warning issued by admin.");
      refresh(id, { warning_count: res.warning_count });
      flash("Warning issued.");
    } catch { flash("Failed."); }
  };
  const doDelete = async (id) => {
    setBusy(true);
    try {
      await api.adminDeleteUser(id);
      setRows((rs) => rs.filter((r) => r.id !== id));
      flash("User deleted.");
    } catch { flash("Failed."); }
    finally { setBusy(false); setConfirm(null); }
  };

  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return (
    <AdminLayout title="Users" subtitle={`${total.toLocaleString()} accounts`}>
      <div className="mb-5 flex flex-col sm:flex-row gap-3 p-4 rounded-3xl bg-cream-50 border border-forest-500/10 shadow-soft">
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-forest-500/55" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by username or email…"
            className="w-full pl-10 pr-3 py-2.5 rounded-full bg-cream-100 border border-forest-500/10 focus:border-ember-500/40 focus:bg-cream-50 outline-none text-[13.5px] text-forest-700 placeholder:text-forest-500/45 transition-all"
          />
        </div>
        <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cream-100 border border-forest-500/10 text-[12.5px]">
          <Filter size={12} className="text-forest-500/65" />
          <span className="text-forest-500/65">Filter:</span>
          <select
            value={filter}
            onChange={(e) => { setFilter(e.target.value); setPage(1); }}
            className="bg-transparent outline-none font-medium text-forest-700 cursor-pointer pr-1"
          >
            {FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
          </select>
        </label>
      </div>

      <div className="rounded-3xl bg-cream-50 border border-forest-500/10 shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[13.5px]">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider text-forest-500/60 border-b border-forest-500/8 bg-cream-100/60">
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Uploads</th>
                <th className="px-4 py-3">Likes</th>
                <th className="px-4 py-3">Reports</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="border-b border-forest-500/5"><td colSpan={7} className="p-4">
                    <div className="h-7 rounded bg-cream-200 shimmer" />
                  </td></tr>
                ))
              ) : rows.length === 0 ? (
                <tr><td colSpan={7} className="p-10 text-center text-forest-500/60">No users match.</td></tr>
              ) : rows.map((u) => (
                <tr key={u.id} className="border-b border-forest-500/5 last:border-b-0 hover:bg-cream-100/60 transition-colors">
                  <td className="px-4 py-3 min-w-[220px]">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full overflow-hidden bg-gradient-to-br from-ember-400 to-forest-500 grid place-items-center text-cream-50 text-[13px] font-semibold shrink-0">
                        {u.avatar_url ? (
                          <img src={u.avatar_url} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                        ) : (
                          (u.username?.[0] || "?").toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-forest-700 truncate flex items-center gap-1.5">
                          {u.username || "—"}
                          {u.is_admin && <ShieldCheck size={11} className="text-ember-500 shrink-0" />}
                          {u.verified_badge && <CheckCircle size={11} className="text-sage-400 shrink-0" />}
                        </div>
                        <div className="text-[11px] text-forest-500/60 truncate">{u.email || "—"}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 tabular-nums text-forest-700">{u.uploads}</td>
                  <td className="px-4 py-3 tabular-nums text-forest-700">{u.likes_received}</td>
                  <td className="px-4 py-3">
                    {u.reports_received > 0
                      ? <StatusBadge tone="ember" icon={Flag}>{u.reports_received}</StatusBadge>
                      : <span className="text-forest-500/45 text-[12px]">—</span>}
                  </td>
                  <td className="px-4 py-3 text-[12px] text-forest-500/70 tabular-nums whitespace-nowrap">
                    {u.joined ? new Date(u.joined).toLocaleDateString() : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {u.is_banned && <StatusBadge tone="ember" icon={Ban}>banned</StatusBadge>}
                      {u.shadow_banned && <StatusBadge tone="rose" icon={EyeOff}>shadow</StatusBadge>}
                      {u.flagged && <StatusBadge tone="butter" icon={Flag}>flagged</StatusBadge>}
                      {u.warning_count > 0 && <StatusBadge tone="butter" icon={AlertTriangle}>{u.warning_count}× warn</StatusBadge>}
                      {!u.is_banned && !u.shadow_banned && !u.flagged && u.warning_count === 0 &&
                        <StatusBadge tone="sage">active</StatusBadge>}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      {u.is_banned ? (
                        <button
                          onClick={() => doUnban(u)}
                          className="text-[11.5px] px-3 py-1.5 rounded-full bg-sage-300/30 text-forest-700 hover:bg-sage-300/50 transition-colors"
                        >
                          Unban
                        </button>
                      ) : (
                        <IconBtn icon={Ban} onClick={() => setConfirm({ kind: "ban", user: u })} title="Ban" tone="ember" />
                      )}
                      <IconBtn icon={EyeOff} active={u.shadow_banned} onClick={() => doShadow(u)} title="Shadow-ban" tone="rose" />
                      <IconBtn icon={Flag} active={u.flagged} onClick={() => doFlag(u)} title="Flag" tone="butter" />
                      <IconBtn icon={AlertTriangle} onClick={() => doWarn(u.id)} title="Warn" tone="butter" />
                      <IconBtn icon={Bell} onClick={() => setNotify(u)} title="Send notification" tone="forest" />
                      <Link
                        to={`/users/${u.username}`}
                        target="_blank"
                        className="h-8 w-8 grid place-items-center rounded-full text-forest-500/70 hover:bg-cream-200 transition-colors"
                        title="Open profile"
                      >
                        <StickyNote size={13} />
                      </Link>
                      <IconBtn icon={Trash2} onClick={() => setConfirm({ kind: "delete", user: u })} title="Delete" tone="danger" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-4 py-3 bg-cream-100/60 border-t border-forest-500/8 text-[12.5px] text-forest-500/75">
          <span>Page <span className="text-forest-700 font-medium">{page}</span> of {totalPages}</span>
          <div className="flex items-center gap-1">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}
              className="h-8 w-8 grid place-items-center rounded-full hover:bg-cream-200 disabled:opacity-40 transition-colors"><ChevronLeft size={14} /></button>
            <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages}
              className="h-8 w-8 grid place-items-center rounded-full hover:bg-cream-200 disabled:opacity-40 transition-colors"><ChevronRight size={14} /></button>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirm?.kind === "ban"}
        title={`Ban @${confirm?.user?.username}?`}
        description="They'll be locked out of the platform until you unban them. Their content stays visible unless you also remove it."
        confirmLabel="Ban user"
        busy={busy}
        onCancel={() => { setConfirm(null); setReason(""); }}
        onConfirm={() => doBan(confirm.user.id)}
      >
        <label className="block text-[12.5px] font-medium text-forest-700 mb-1.5">
          Reason (visible in audit log)
        </label>
        <input
          type="text"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g. Spam recipes, hate speech, repeated reports…"
          className="w-full px-4 py-2.5 rounded-2xl bg-cream-100 border border-forest-500/10 focus:border-ember-500/40 focus:bg-cream-50 outline-none text-[13.5px] text-forest-700 placeholder:text-forest-500/45 transition-all"
        />
      </ConfirmModal>

      <ConfirmModal
        open={confirm?.kind === "delete"}
        title={`Delete @${confirm?.user?.username}?`}
        description="This wipes the account AND all their recipes. This cannot be undone — prefer ban for reversible action."
        confirmLabel="Delete forever"
        busy={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={() => doDelete(confirm.user.id)}
      />

      <NotifyUserModal
        user={notify}
        onClose={() => setNotify(null)}
        onSent={() => { setNotify(null); flash("Notification delivered."); }}
      />

      <Toast text={toast} />
    </AdminLayout>
  );
}

/* ------------------------------------------------------------------ */
/* NotifyUserModal — send a single direct notification to one user.   */
/* ------------------------------------------------------------------ */
function NotifyUserModal({ user, onClose, onSent }) {
  const [message, setMessage] = useState("");
  const [link, setLink]       = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError]     = useState("");

  // Reset when target changes / closes
  useEffect(() => {
    if (!user) { setMessage(""); setLink(""); setError(""); }
  }, [user]);

  // Close on Escape
  useEffect(() => {
    if (!user) return;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [user, onClose]);

  const send = async () => {
    setError("");
    const msg = message.trim();
    if (msg.length < 3) return setError("Message is too short.");
    if (msg.length > 500) return setError("Keep it under 500 characters.");

    setSending(true);
    try {
      await api.adminNotifyUser(user.id, msg, link.trim() || null);
      onSent();
    } catch (e) {
      setError(e?.message || "Failed to send.");
    } finally {
      setSending(false);
    }
  };

  return (
    <AnimatePresence>
      {user && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[60] grid place-items-center bg-forest-800/55 backdrop-blur-sm px-4 py-6"
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0,  scale: 1 }}
            exit={{    opacity: 0, y: 8,  scale: 0.97 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md bg-cream-50 rounded-[1.75rem] shadow-float border border-forest-500/10 overflow-hidden"
          >
            <div className="flex items-center gap-2 px-5 py-3.5 border-b border-forest-500/8">
              <Bell size={14} className="text-ember-500" />
              <h3 className="font-serif text-lg text-forest-700">Send notification</h3>
              <button
                onClick={onClose}
                aria-label="Close"
                className="ml-auto h-8 w-8 grid place-items-center rounded-full text-forest-500/70 hover:bg-cream-100"
              >
                <X size={14} />
              </button>
            </div>

            <div className="p-5">
              <div className="flex items-center gap-2.5 mb-4 p-3 rounded-2xl bg-cream-100">
                <span className="h-9 w-9 rounded-full overflow-hidden bg-gradient-to-br from-ember-400 to-forest-500 grid place-items-center text-cream-50 text-[12.5px] font-semibold shrink-0">
                  {user.avatar_url
                    ? <img src={user.avatar_url} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    : (user.username?.[0] || "?").toUpperCase()}
                </span>
                <div className="min-w-0">
                  <div className="text-[13.5px] font-medium text-forest-700 truncate">
                    @{user.username || "—"}
                  </div>
                  <div className="text-[11.5px] text-forest-500/65 truncate">
                    {user.email || "no email on file"}
                  </div>
                </div>
              </div>

              <label className="block text-[12.5px] font-medium text-forest-700 mb-1.5">
                Message
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={4}
                placeholder="Hey — just a heads up about your last recipe…"
                autoFocus
                className="w-full px-4 py-3 rounded-2xl bg-cream-100 border border-forest-500/10 focus:border-ember-500/40 focus:bg-cream-50 outline-none text-[14px] text-forest-700 placeholder:text-forest-500/45 resize-none transition-all"
              />
              <div className="mt-1 flex items-center justify-between">
                {error ? (
                  <span className="text-[11.5px] text-ember-600">{error}</span>
                ) : (
                  <span className="text-[11.5px] text-forest-500/55 italic">
                    Lands in their notification bell. They'll see your username as the sender.
                  </span>
                )}
                <span className={`text-[11.5px] tabular-nums ${message.length > 500 ? "text-ember-600" : "text-forest-500/55"}`}>
                  {message.length}/500
                </span>
              </div>

              <label className="block mt-4 text-[12.5px] font-medium text-forest-700 mb-1.5">
                Link <span className="text-forest-500/55 font-normal">(optional · they'll be sent here when they tap the notification)</span>
              </label>
              <input
                type="text"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="/contact or /home"
                className="w-full px-4 py-2.5 rounded-full bg-cream-100 border border-forest-500/10 focus:border-ember-500/40 focus:bg-cream-50 outline-none text-[13.5px] text-forest-700 placeholder:text-forest-500/45 transition-all"
              />
            </div>

            <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-forest-500/8 bg-cream-100/40">
              <button
                onClick={onClose}
                disabled={sending}
                className="px-4 py-2.5 rounded-full text-[13px] font-medium text-forest-700 hover:bg-cream-100 transition-colors disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                onClick={send}
                disabled={sending || !message.trim()}
                className="inline-flex items-center gap-1.5 bg-ember-500 hover:bg-ember-600 disabled:opacity-60 text-white px-5 py-2.5 rounded-full text-[13px] font-medium shadow-soft hover:shadow-card transition-all"
              >
                {sending ? (
                  <>
                    <motion.span
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                      className="h-3.5 w-3.5 rounded-full border-2 border-white/40 border-t-white"
                    />
                    Sending…
                  </>
                ) : (
                  <>
                    <Send size={13} />
                    Send
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function IconBtn({ icon: Icon, onClick, title, tone = "default", active = false }) {
  const cls =
    tone === "danger" ? "text-forest-500/70 hover:text-ember-500 hover:bg-ember-500/10"
    : tone === "ember" ? "text-forest-500/70 hover:bg-ember-500/10 hover:text-ember-500"
    : tone === "butter" ? (active ? "text-butter-400 bg-butter-300/25" : "text-forest-500/70 hover:bg-butter-300/20 hover:text-butter-400")
    : tone === "rose" ? (active ? "text-ember-500 bg-rose-250/25" : "text-forest-500/70 hover:bg-rose-250/20 hover:text-ember-500")
    : tone === "forest" ? "text-forest-500/70 hover:bg-forest-500/10 hover:text-forest-700"
    : "text-forest-500/70 hover:bg-cream-200";
  return (
    <button type="button" onClick={onClick} title={title} aria-label={title}
      className={`h-8 w-8 grid place-items-center rounded-full transition-colors cursor-pointer ${cls}`}>
      <Icon size={13} />
    </button>
  );
}

function Toast({ text }) {
  if (!text) return null;
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-forest-700 text-cream-50 px-5 py-2.5 rounded-full text-[13px] shadow-float">
      {text}
    </div>
  );
}

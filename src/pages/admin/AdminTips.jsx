import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Lightbulb,
  Plus,
  Pencil,
  Trash2,
  CheckCircle,
  EyeOff,
  Save,
  X,
  Sparkles,
} from "lucide-react";
import AdminLayout from "../../components/admin/AdminLayout";
import StatusBadge from "../../components/admin/StatusBadge";
import ConfirmModal from "../../components/admin/ConfirmModal";
import { api } from "../../lib/api";

const MAX_BODY = 280;
const MAX_ATTR = 60;

export default function AdminTips() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");

  // Composer / editor state
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [body, setBody] = useState("");
  const [attribution, setAttribution] = useState("");
  const [makeActive, setMakeActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [confirmDelete, setConfirmDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const flash = (m) => { setToast(m); setTimeout(() => setToast(""), 2500); };

  const load = () => {
    setLoading(true);
    api.adminListTips()
      .then((res) => setItems(res.items || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditingId(null);
    setBody("");
    setAttribution("");
    setMakeActive(true);
    setError("");
    setComposerOpen(true);
  };

  const openEdit = (tip) => {
    setEditingId(tip.id);
    setBody(tip.body || "");
    setAttribution(tip.attribution || "");
    setMakeActive(tip.active);
    setError("");
    setComposerOpen(true);
  };

  const close = () => {
    setComposerOpen(false);
    setEditingId(null);
  };

  const save = async () => {
    setError("");
    const trimmed = body.trim();
    if (trimmed.length < 6) return setError("Tip is too short.");
    if (trimmed.length > MAX_BODY) return setError(`Tip is too long (max ${MAX_BODY}).`);

    setSaving(true);
    try {
      if (editingId) {
        await api.adminUpdateTip(editingId, {
          body: trimmed,
          attribution: attribution.trim() || null,
        });
        // If the user toggled "active" on/off, sync that too
        const currently = items.find((t) => t.id === editingId);
        if (currently && currently.active !== makeActive) {
          await (makeActive ? api.adminActivateTip(editingId) : api.adminDeactivateTip(editingId));
        }
        flash("Tip updated.");
      } else {
        await api.adminCreateTip({
          body: trimmed,
          attribution: attribution.trim() || null,
          active: makeActive,
        });
        flash(makeActive ? "Tip is live." : "Tip saved.");
      }
      close();
      load();
    } catch (e) {
      setError(e?.message || "Failed to save.");
    } finally {
      setSaving(false);
    }
  };

  const setActive = async (tip) => {
    try {
      await api.adminActivateTip(tip.id);
      flash("Tip is live.");
      load();
    } catch { flash("Failed."); }
  };
  const setInactive = async (tip) => {
    try {
      await api.adminDeactivateTip(tip.id);
      flash("Tip taken down.");
      load();
    } catch { flash("Failed."); }
  };

  const doDelete = async (id) => {
    setBusy(true);
    try {
      await api.adminDeleteTip(id);
      setItems((xs) => xs.filter((x) => x.id !== id));
      flash("Tip deleted.");
    } catch { flash("Failed."); }
    finally { setBusy(false); setConfirmDelete(null); }
  };

  const activeTip = items.find((t) => t.active);

  return (
    <AdminLayout
      title="Kitchen tips"
      subtitle="Curate the tip of the day shown on the home feed."
      actions={
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 bg-ember-500 hover:bg-ember-600 text-white px-4 py-2.5 rounded-full text-[13px] font-medium shadow-soft hover:shadow-card transition-all"
        >
          <Plus size={14} /> New tip
        </button>
      }
    >
      {/* Currently live preview */}
      <div className="mb-6 rounded-3xl bg-gradient-to-br from-butter-300/30 via-cream-100 to-ember-400/15 border border-forest-500/10 shadow-soft p-5 sm:p-6 relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-44 h-44 rounded-full bg-butter-300/30 blur-3xl pointer-events-none" />
        <div className="relative flex items-start gap-4">
          <span className="h-12 w-12 rounded-2xl bg-cream-50 grid place-items-center shadow-soft shrink-0">
            <Lightbulb size={20} className="text-ember-500" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="font-hand text-ember-500 text-xl leading-none">
                tip of the day
              </span>
              {activeTip ? (
                <StatusBadge tone="sage" icon={CheckCircle}>live</StatusBadge>
              ) : (
                <StatusBadge tone="muted">none active</StatusBadge>
              )}
            </div>
            {activeTip ? (
              <>
                <p className="font-serif text-[1.25rem] sm:text-[1.45rem] text-forest-700 leading-snug">
                  "{activeTip.body}"
                </p>
                {activeTip.attribution && (
                  <p className="mt-2 text-[12.5px] text-forest-500/70 italic">
                    — {activeTip.attribution}
                  </p>
                )}
              </>
            ) : (
              <p className="text-[14px] text-forest-500/70">
                Nothing's showing on the home feed right now. Write a tip and activate it.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Composer drawer */}
      <AnimatePresence>
        {composerOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -8, height: 0 }}
            className="mb-6 overflow-hidden"
          >
            <div className="rounded-3xl bg-cream-50 border border-forest-500/10 shadow-soft p-5">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles size={14} className="text-ember-500" />
                <h3 className="font-serif text-lg text-forest-700">
                  {editingId ? "Edit tip" : "Write a tip"}
                </h3>
                <button
                  onClick={close}
                  className="ml-auto h-8 w-8 grid place-items-center rounded-full text-forest-500/70 hover:bg-cream-100"
                  aria-label="Close"
                >
                  <X size={14} />
                </button>
              </div>

              <label className="block text-[12.5px] font-medium text-forest-700 mb-1.5">
                Tip
              </label>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={3}
                placeholder="Salt your pasta water until it tastes like the sea — it's the only chance pasta has to season itself."
                className="w-full px-4 py-3 rounded-2xl bg-cream-100 border border-forest-500/10 focus:border-ember-500/40 focus:bg-cream-50 outline-none text-[14px] text-forest-700 placeholder:text-forest-500/45 resize-none transition-all"
              />
              <div className="mt-1.5 flex items-center justify-between gap-3">
                <span className={`text-[11.5px] ${body.length > MAX_BODY ? "text-ember-600" : "text-forest-500/55"}`}>
                  {body.length}/{MAX_BODY}
                </span>
              </div>

              <label className="block mt-4 text-[12.5px] font-medium text-forest-700 mb-1.5">
                Attribution <span className="text-forest-500/55 font-normal">(optional)</span>
              </label>
              <input
                type="text"
                value={attribution}
                onChange={(e) => setAttribution(e.target.value.slice(0, MAX_ATTR))}
                placeholder="Anjali Patel · or leave blank"
                className="w-full px-4 py-2.5 rounded-full bg-cream-100 border border-forest-500/10 focus:border-ember-500/40 focus:bg-cream-50 outline-none text-[13.5px] text-forest-700 placeholder:text-forest-500/45 transition-all"
              />

              <label className="mt-4 inline-flex items-center gap-2 px-3 py-2 rounded-full bg-cream-100 border border-forest-500/10 cursor-pointer">
                <input
                  type="checkbox"
                  checked={makeActive}
                  onChange={(e) => setMakeActive(e.target.checked)}
                  className="accent-ember-500"
                />
                <span className="text-[12.5px] text-forest-700">
                  Make this the live tip (replaces any current one)
                </span>
              </label>

              {error && (
                <div className="mt-3 text-[12.5px] text-ember-600">{error}</div>
              )}

              <div className="mt-4 flex items-center justify-end gap-2">
                <button
                  onClick={close}
                  className="px-4 py-2.5 rounded-full text-[13px] font-medium text-forest-700 hover:bg-cream-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={save}
                  disabled={saving || !body.trim()}
                  className="inline-flex items-center gap-1.5 bg-ember-500 hover:bg-ember-600 disabled:opacity-60 text-white px-5 py-2.5 rounded-full text-[13px] font-medium transition-all shadow-soft"
                >
                  <Save size={13} />
                  {saving ? "Saving…" : editingId ? "Save changes" : "Publish"}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 rounded-3xl bg-cream-50 border border-forest-500/8 shimmer" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl bg-cream-50 border border-forest-500/10 p-12 text-center">
          <Lightbulb className="mx-auto text-forest-500/60 mb-3" size={28} />
          <h3 className="font-serif text-2xl text-forest-700">No tips yet.</h3>
          <p className="mt-2 text-[13.5px] text-forest-500/70">
            Hit <span className="text-ember-500 font-medium">+ New tip</span> to write your first one.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((t) => (
            <li
              key={t.id}
              className={`rounded-3xl border shadow-soft p-5 transition-colors ${
                t.active
                  ? "bg-cream-50 border-ember-500/30"
                  : "bg-cream-50 border-forest-500/10"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    {t.active ? (
                      <StatusBadge tone="sage" icon={CheckCircle}>live</StatusBadge>
                    ) : (
                      <StatusBadge tone="muted" icon={EyeOff}>off</StatusBadge>
                    )}
                    <span className="text-[11.5px] text-forest-500/55">
                      {t.created_at ? new Date(t.created_at).toLocaleDateString() : ""}
                      {t.created_by && ` · by @${t.created_by}`}
                    </span>
                  </div>
                  <p className="font-serif text-[1.1rem] text-forest-700 leading-snug">
                    "{t.body}"
                  </p>
                  {t.attribution && (
                    <p className="mt-1.5 text-[12.5px] text-forest-500/70 italic">
                      — {t.attribution}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {t.active ? (
                    <button
                      onClick={() => setInactive(t)}
                      className="inline-flex items-center gap-1.5 bg-cream-100 hover:bg-cream-200 text-forest-700 px-4 py-2 rounded-full text-[12.5px] font-medium transition-colors"
                    >
                      <EyeOff size={12} /> Take down
                    </button>
                  ) : (
                    <button
                      onClick={() => setActive(t)}
                      className="inline-flex items-center gap-1.5 bg-sage-300/30 hover:bg-sage-300/55 text-forest-700 px-4 py-2 rounded-full text-[12.5px] font-medium transition-colors"
                    >
                      <CheckCircle size={12} /> Make live
                    </button>
                  )}
                  <button
                    onClick={() => openEdit(t)}
                    className="inline-flex items-center gap-1.5 bg-cream-100 hover:bg-cream-200 text-forest-700 px-4 py-2 rounded-full text-[12.5px] font-medium transition-colors"
                  >
                    <Pencil size={12} /> Edit
                  </button>
                  <button
                    onClick={() => setConfirmDelete(t)}
                    className="inline-flex items-center gap-1.5 bg-cream-100 hover:bg-ember-500 hover:text-white text-forest-700 px-4 py-2 rounded-full text-[12.5px] font-medium transition-colors"
                  >
                    <Trash2 size={12} /> Delete
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmModal
        open={!!confirmDelete}
        title={`Delete this tip?`}
        description={confirmDelete?.body ? `"${confirmDelete.body.slice(0, 90)}${confirmDelete.body.length > 90 ? "…" : ""}"` : ""}
        confirmLabel="Delete"
        busy={busy}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => doDelete(confirmDelete.id)}
      />

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-forest-700 text-cream-50 px-5 py-2.5 rounded-full text-[13px] shadow-float">
          {toast}
        </div>
      )}
    </AdminLayout>
  );
}

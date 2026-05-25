import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Trash2,
  Star,
  Pin,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Heart,
  Flag,
  Filter,
  EyeOff,
  RotateCcw,
} from "lucide-react";
import AdminLayout from "../../components/admin/AdminLayout";
import StatusBadge from "../../components/admin/StatusBadge";
import ConfirmModal from "../../components/admin/ConfirmModal";
import { api } from "../../lib/api";

const SORTS = [
  { value: "recent",  label: "Newest"        },
  { value: "likes",   label: "Most liked"    },
  { value: "reports", label: "Most reported" },
];

const STATUSES = [
  { value: "",             label: "All" },
  { value: "active",       label: "Active" },
  { value: "hidden",       label: "Auto-hidden" },
  { value: "admin_hidden", label: "Hidden by admin" },
  { value: "removed",      label: "Removed" },
];

export default function AdminRecipes() {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [perPage] = useState(20);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("recent");
  const [selected, setSelected] = useState(new Set());
  const [loading, setLoading] = useState(true);

  const [confirm, setConfirm] = useState(null);  // { kind, id?, count? }
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");

  const load = () => {
    setLoading(true);
    api
      .adminRecipes({ q, status, sort, page, perPage })
      .then((res) => {
        setRows(res.items || []);
        setTotal(res.total || 0);
      })
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [page, sort, status]);

  // debounce search
  useEffect(() => {
    const t = setTimeout(() => { setPage(1); load(); }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [q]);

  const toggleAll = () => {
    if (selected.size === rows.length && rows.length > 0) setSelected(new Set());
    else setSelected(new Set(rows.map((r) => r.id)));
  };
  const toggleOne = (id) => {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const flash = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  /* --- actions --- */
  const doDelete = async (id) => {
    setBusy(true);
    try {
      await api.adminDeleteRecipe(id);
      setRows((rs) => rs.filter((r) => r.id !== id));
      setSelected((s) => { const n = new Set(s); n.delete(id); return n; });
      flash("Recipe deleted.");
    } catch { flash("Failed to delete."); }
    finally { setBusy(false); setConfirm(null); }
  };
  const doBulkDelete = async () => {
    const ids = Array.from(selected);
    setBusy(true);
    try {
      await api.adminBulkDeleteRecipes(ids);
      setRows((rs) => rs.filter((r) => !selected.has(r.id)));
      setSelected(new Set());
      flash(`Deleted ${ids.length} recipe${ids.length === 1 ? "" : "s"}.`);
    } catch { flash("Bulk delete failed."); }
    finally { setBusy(false); setConfirm(null); }
  };
  const doFeature = async (r) => {
    try {
      const res = await api.adminFeatureRecipe(r.id);
      setRows((rs) => rs.map((x) => x.id === r.id ? { ...x, featured: res.featured } : x));
      flash(res.featured ? "Featured." : "Unfeatured.");
    } catch { flash("Failed."); }
  };
  const doPin = async (r) => {
    try {
      const res = await api.adminPinRecipe(r.id);
      setRows((rs) => rs.map((x) => x.id === r.id ? { ...x, pinned: res.pinned } : x));
      flash(res.pinned ? "Pinned." : "Unpinned.");
    } catch { flash("Failed."); }
  };
  const doHide = async (r) => {
    try {
      await api.hideReportedRecipe(r.id);
      setRows((rs) => rs.map((x) =>
        x.id === r.id ? { ...x, moderation_status: "admin_hidden" } : x
      ));
      flash("Hidden. Author notified.");
    } catch { flash("Failed."); }
  };
  const doRestore = async (r) => {
    try {
      await api.restoreReportedRecipe(r.id);
      setRows((rs) => rs.map((x) =>
        x.id === r.id ? { ...x, moderation_status: "active" } : x
      ));
      flash("Restored. Author notified.");
    } catch { flash("Failed."); }
  };

  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return (
    <AdminLayout
      title="Recipes"
      subtitle={`${total.toLocaleString()} recipes on the platform`}
      actions={
        <>
          {selected.size > 0 && (
            <button
              onClick={() => setConfirm({ kind: "bulk", count: selected.size })}
              className="inline-flex items-center gap-1.5 bg-ember-500 hover:bg-ember-600 text-white px-4 py-2.5 rounded-full text-[13px] font-medium shadow-soft transition-colors"
            >
              <Trash2 size={13} /> Delete {selected.size}
            </button>
          )}
        </>
      }
    >
      {/* Filters bar */}
      <div className="mb-5 flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-3xl bg-cream-50 border border-forest-500/10 shadow-soft">
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-forest-500/55" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by title…"
            className="w-full pl-10 pr-3 py-2.5 rounded-full bg-cream-100 border border-forest-500/10 focus:border-ember-500/40 focus:bg-cream-50 outline-none text-[13.5px] text-forest-700 placeholder:text-forest-500/45 transition-all"
          />
        </div>
        <Pill icon={Filter} label="Status" value={status} onChange={setStatus} options={STATUSES} />
        <Pill label="Sort by" value={sort} onChange={(v) => { setSort(v); setPage(1); }} options={SORTS} />
      </div>

      {/* Table */}
      <div className="rounded-3xl bg-cream-50 border border-forest-500/10 shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[13.5px]">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider text-forest-500/60 border-b border-forest-500/8 bg-cream-100/60">
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={rows.length > 0 && selected.size === rows.length}
                    onChange={toggleAll}
                    className="rounded accent-ember-500 cursor-pointer"
                  />
                </th>
                <th className="px-4 py-3">Recipe</th>
                <th className="px-4 py-3">Author</th>
                <th className="px-4 py-3">Likes</th>
                <th className="px-4 py-3">Reports</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Posted</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="border-b border-forest-500/5">
                    <td colSpan={8} className="p-4">
                      <div className="h-7 rounded bg-cream-200 shimmer" />
                    </td>
                  </tr>
                ))
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-10 text-center text-forest-500/60">
                    No recipes match these filters.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr
                    key={r.id}
                    className="border-b border-forest-500/5 last:border-b-0 hover:bg-cream-100/60 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selected.has(r.id)}
                        onChange={() => toggleOne(r.id)}
                        className="rounded accent-ember-500 cursor-pointer"
                      />
                    </td>
                    <td className="px-4 py-3 min-w-[220px]">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl overflow-hidden bg-cream-200 shrink-0">
                          {r.cover ? (
                            <img src={r.cover} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-cream-200 to-cream-300" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium text-forest-700 truncate flex items-center gap-1.5">
                            {r.title || "Untitled"}
                            {r.featured && <Star size={11} className="text-butter-400 fill-butter-400 shrink-0" />}
                            {r.pinned && <Pin size={11} className="text-ember-500 fill-ember-500 shrink-0" />}
                          </div>
                          <div className="text-[11px] text-forest-500/60 truncate">
                            {r.cuisine || "—"} · {r.difficulty || "—"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-forest-500/80">
                      @{r.author_username || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-forest-700 tabular-nums">
                        <Heart size={11} className="text-ember-500" /> {r.likes_count || 0}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {r.report_count > 0 ? (
                        <StatusBadge tone="ember" icon={Flag}>{r.report_count}</StatusBadge>
                      ) : (
                        <span className="text-forest-500/45 text-[12px]">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={
                        r.moderation_status === "removed"      ? "ember"  :
                        r.moderation_status === "admin_hidden" ? "butter" :
                        r.moderation_status === "hidden"       ? "butter" : "sage"
                      }>
                        {r.moderation_status === "admin_hidden"
                          ? "hidden by admin"
                          : (r.moderation_status || "active")}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-forest-500/70 text-[12px] tabular-nums whitespace-nowrap">
                      {r.created_at ? new Date(r.created_at).toLocaleDateString() : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <IconBtn icon={Star} active={r.featured} onClick={() => doFeature(r)} title="Feature" tone="butter" />
                        <IconBtn icon={Pin} active={r.pinned} onClick={() => doPin(r)} title="Pin" tone="ember" />
                        <Link
                          to={`/recipes/${r.id}`}
                          target="_blank"
                          className="h-8 w-8 grid place-items-center rounded-full text-forest-500/70 hover:bg-cream-200 transition-colors"
                          title="Open in new tab"
                        >
                          <ExternalLink size={13} />
                        </Link>
                        {(r.moderation_status === "admin_hidden" || r.moderation_status === "removed") ? (
                          <IconBtn
                            icon={RotateCcw}
                            onClick={() => doRestore(r)}
                            title="Restore (make visible again)"
                            tone="sage"
                          />
                        ) : (
                          <IconBtn
                            icon={EyeOff}
                            onClick={() => doHide(r)}
                            title="Hide temporarily (reversible)"
                            tone="butter"
                          />
                        )}
                        <IconBtn
                          icon={Trash2}
                          onClick={() => setConfirm({ kind: "single", id: r.id, title: r.title })}
                          title="Delete"
                          tone="danger"
                        />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-4 py-3 bg-cream-100/60 border-t border-forest-500/8 text-[12.5px] text-forest-500/75">
          <span>
            Page <span className="text-forest-700 font-medium">{page}</span> of {totalPages}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="h-8 w-8 grid place-items-center rounded-full hover:bg-cream-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="h-8 w-8 grid place-items-center rounded-full hover:bg-cream-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirm?.kind === "single"}
        title={`Delete "${confirm?.title || "this recipe"}"?`}
        description="This permanently removes the recipe from the database. Users who saved or liked it will lose it. This cannot be undone."
        confirmLabel="Delete recipe"
        busy={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={() => doDelete(confirm.id)}
      />
      <ConfirmModal
        open={confirm?.kind === "bulk"}
        title={`Delete ${confirm?.count} recipes?`}
        description="All selected recipes will be permanently removed. This cannot be undone."
        confirmLabel={`Delete ${confirm?.count}`}
        busy={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={doBulkDelete}
      />

      <Toast text={toast} />
    </AdminLayout>
  );
}

/* ------------------------------------------------------------------ */
function Pill({ icon: Icon, label, value, onChange, options }) {
  return (
    <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cream-100 border border-forest-500/10 text-[12.5px] text-forest-700 cursor-pointer">
      {Icon && <Icon size={12} className="text-forest-500/65" />}
      <span className="text-forest-500/65">{label}:</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-transparent outline-none text-[12.5px] font-medium text-forest-700 cursor-pointer pr-1"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}

function IconBtn({ icon: Icon, onClick, title, tone = "default", active = false }) {
  const cls =
    tone === "danger"
      ? "text-forest-500/70 hover:text-ember-500 hover:bg-ember-500/10"
      : tone === "butter"
        ? active ? "text-butter-400 bg-butter-300/25" : "text-forest-500/70 hover:bg-butter-300/20 hover:text-butter-400"
        : tone === "ember"
          ? active ? "text-ember-500 bg-ember-500/15" : "text-forest-500/70 hover:bg-ember-500/10 hover:text-ember-500"
          : "text-forest-500/70 hover:bg-cream-200";
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className={`h-8 w-8 grid place-items-center rounded-full transition-colors cursor-pointer ${cls}`}
    >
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

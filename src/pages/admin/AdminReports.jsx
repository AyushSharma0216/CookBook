import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Flag, ExternalLink, Check, X, Trash2, EyeOff, RotateCcw } from "lucide-react";
import AdminLayout from "../../components/admin/AdminLayout";
import StatusBadge from "../../components/admin/StatusBadge";
import { api } from "../../lib/api";

const TABS = [
  { value: "pending",   label: "Pending"   },
  { value: "dismissed", label: "Dismissed" },
  { value: "reviewed",  label: "Reviewed"  },
  { value: "all",       label: "All"       },
];

export default function AdminReports() {
  const [tab, setTab] = useState("pending");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");

  const load = () => {
    setLoading(true);
    api.adminReports(tab)
      .then((res) => setItems(res.items || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [tab]);

  const flash = (m) => { setToast(m); setTimeout(() => setToast(""), 2500); };

  const dismiss = async (r) => {
    try { await api.dismissReport(r.id); setItems((xs) => xs.filter((x) => x.id !== r.id)); flash("Dismissed."); }
    catch { flash("Failed."); }
  };
  const removeRecipe = async (r) => {
    if (!r.recipe?.id) return;
    try { await api.removeReportedRecipe(r.recipe.id); setItems((xs) => xs.filter((x) => x.recipe?.id !== r.recipe.id)); flash("Recipe removed. Author notified."); }
    catch { flash("Failed."); }
  };
  const hideRecipe = async (r) => {
    if (!r.recipe?.id) return;
    try { await api.hideReportedRecipe(r.recipe.id); setItems((xs) => xs.filter((x) => x.recipe?.id !== r.recipe.id)); flash("Recipe hidden. Author notified. (Find it under the Reviewed tab to restore.)"); }
    catch { flash("Failed."); }
  };
  const restoreRecipe = async (r) => {
    if (!r.recipe?.id) return;
    try {
      await api.restoreReportedRecipe(r.recipe.id);
      // Update inline so the user can see the status flip back to
      // active — keep the row visible so they can verify the change.
      setItems((xs) =>
        xs.map((x) =>
          x.recipe?.id === r.recipe.id
            ? { ...x, recipe: { ...x.recipe, moderation_status: "active" } }
            : x
        )
      );
      flash("Recipe restored. Author notified.");
    } catch { flash("Failed."); }
  };
  const dismissAll = async (recipeId) => {
    try { await api.dismissAllReportsForRecipe(recipeId); setItems((xs) => xs.filter((x) => x.recipe?.id !== recipeId)); flash("Cleared all reports for that recipe."); }
    catch { flash("Failed."); }
  };

  return (
    <AdminLayout
      title="Reports"
      subtitle="Community-flagged content awaiting review."
    >
      <div className="mb-5 inline-flex items-center gap-1 bg-cream-50 border border-forest-500/10 rounded-full p-1 shadow-soft">
        {TABS.map((t) => (
          <button
            key={t.value}
            onClick={() => setTab(t.value)}
            className={`px-4 py-1.5 rounded-full text-[12.5px] font-medium transition-colors ${
              tab === t.value
                ? "bg-forest-500 text-cream-50 shadow-soft"
                : "text-forest-700 hover:bg-cream-200"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 rounded-3xl bg-cream-50 border border-forest-500/8 shimmer" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl bg-cream-50 border border-forest-500/10 p-12 text-center">
          <Flag className="mx-auto text-sage-400 mb-3" size={28} />
          <h3 className="font-serif text-2xl text-forest-700">All clear.</h3>
          <p className="mt-2 text-[13.5px] text-forest-500/70">
            No {tab === "all" ? "" : tab} reports right now.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((r) => (
            <li
              key={r.id}
              className="rounded-3xl bg-cream-50 border border-forest-500/10 shadow-soft p-4 sm:p-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <StatusBadge tone="ember" icon={Flag}>{r.reason || "report"}</StatusBadge>
                    <StatusBadge tone={r.status === "pending" ? "butter" : "muted"}>{r.status}</StatusBadge>
                    <span className="text-[11.5px] text-forest-500/55">
                      {r.created_at ? new Date(r.created_at).toLocaleString() : ""}
                    </span>
                  </div>
                  <div className="font-medium text-forest-700 text-[14.5px] truncate">
                    {r.recipe?.title || "(recipe deleted)"}
                  </div>
                  <div className="text-[12.5px] text-forest-500/65 mt-0.5">
                    by <span className="text-forest-700">@{r.recipe?.author_username || "—"}</span>
                    {" · reported by "}
                    <span className="text-forest-700">@{r.reporter?.username || "anon"}</span>
                  </div>
                  {r.description && (
                    <p className="mt-2 p-3 rounded-2xl bg-cream-100 text-[13px] text-forest-500/85 leading-relaxed">
                      "{r.description}"
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end shrink-0">
                  {r.recipe?.id && (
                    <Link
                      to={`/recipes/${r.recipe.id}`}
                      target="_blank"
                      className="inline-flex items-center gap-1.5 bg-cream-100 hover:bg-cream-200 text-forest-700 px-4 py-2 rounded-full text-[12.5px] font-medium transition-colors"
                    >
                      <ExternalLink size={12} /> Open recipe
                    </Link>
                  )}
                  {r.status === "pending" && (
                    <>
                      <button
                        onClick={() => dismiss(r)}
                        className="inline-flex items-center gap-1.5 bg-sage-300/30 hover:bg-sage-300/55 text-forest-700 px-4 py-2 rounded-full text-[12.5px] font-medium transition-colors"
                      >
                        <Check size={12} /> Dismiss
                      </button>
                      {r.recipe?.id && (
                        <button
                          onClick={() => dismissAll(r.recipe.id)}
                          className="inline-flex items-center gap-1.5 bg-cream-100 hover:bg-cream-200 text-forest-700 px-4 py-2 rounded-full text-[12.5px] font-medium transition-colors"
                        >
                          <X size={12} /> Clear all on this recipe
                        </button>
                      )}
                      {r.recipe?.id && (
                        <button
                          onClick={() => hideRecipe(r)}
                          className="inline-flex items-center gap-1.5 bg-butter-300/60 hover:bg-butter-300/85 text-forest-700 px-4 py-2 rounded-full text-[12.5px] font-medium transition-colors"
                          title="Hide the recipe from public view. Restore from the Reviewed tab or the Admin recipes panel."
                        >
                          <EyeOff size={12} /> Hide temporarily
                        </button>
                      )}
                      {r.recipe?.id && (
                        <button
                          onClick={() => removeRecipe(r)}
                          className="inline-flex items-center gap-1.5 bg-ember-500 hover:bg-ember-600 text-white px-4 py-2 rounded-full text-[12.5px] font-medium transition-colors shadow-soft"
                        >
                          <Trash2 size={12} /> Remove recipe
                        </button>
                      )}
                    </>
                  )}
                  {/* Restore — surfaced on any non-pending row whose recipe
                      is currently hidden or removed, so the moderator can
                      undo the action from this panel without having to hop
                      to the recipes admin. */}
                  {r.status !== "pending" &&
                    r.recipe?.id &&
                    (r.recipe.moderation_status === "admin_hidden" ||
                      r.recipe.moderation_status === "removed") && (
                      <button
                        onClick={() => restoreRecipe(r)}
                        className="inline-flex items-center gap-1.5 bg-sage-300/40 hover:bg-sage-300/70 text-forest-700 px-4 py-2 rounded-full text-[12.5px] font-medium transition-colors"
                        title="Make this recipe visible to the public again"
                      >
                        <RotateCcw size={12} /> Restore recipe
                      </button>
                    )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-forest-700 text-cream-50 px-5 py-2.5 rounded-full text-[13px] shadow-float">
          {toast}
        </div>
      )}
    </AdminLayout>
  );
}

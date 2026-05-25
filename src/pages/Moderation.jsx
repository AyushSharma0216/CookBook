import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Shield, ChevronLeft, Check, Trash2 } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../lib/auth";
import LoadingPizza from "../components/LoadingPizza";
import { REPORT_REASONS } from "../lib/reportReasons";

const reasonLabel = (id) =>
  REPORT_REASONS.find((r) => r.id === id)?.label || id;

export default function Moderation() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.moderationQueue();
      setItems(data.items || []);
    } catch (err) {
      setItems([]);
      setError(
        err instanceof ApiError && err.status === 403
          ? "You don't have moderator access."
          : "Couldn't load moderation queue."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) navigate("/login", { replace: true });
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (user?.is_moderator) load();
    else if (!authLoading && user) {
      setLoading(false);
      if (!user.is_moderator) setError("You don't have moderator access.");
    }
  }, [user, authLoading, load]);

  async function act(key, fn) {
    setBusy(key);
    try {
      await fn();
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Action failed.");
    } finally {
      setBusy(null);
    }
  }

  if (authLoading || (loading && !items.length && !error)) {
    return (
      <div className="min-h-screen bg-cream-100 grid place-items-center">
        <LoadingPizza size={64} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-100 text-forest-700">
      <header className="sticky top-0 z-40 bg-cream-100/90 backdrop-blur-md border-b border-forest-500/8">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-3">
          <Link
            to="/home"
            className="h-9 w-9 grid place-items-center rounded-full hover:bg-cream-50 border border-forest-500/10"
          >
            <ChevronLeft size={18} />
          </Link>
          <Shield size={20} className="text-forest-600" />
          <h1 className="font-serif text-xl">Moderation</h1>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-4">
        {error && (
          <p className="text-[13px] text-ember-600 bg-ember-500/10 border border-ember-500/20 rounded-xl px-4 py-3">
            {error}
          </p>
        )}

        {!error && items.length === 0 && !loading && (
          <p className="text-center text-forest-500/65 py-16 font-serif text-lg">
            No reported recipes right now — cozy kitchen! 🍲
          </p>
        )}

        {items.map(({ recipe, pending_reports }) => (
          <article
            key={recipe.id}
            className="rounded-2xl border border-forest-500/10 bg-cream-50 shadow-soft p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <Link
                  to={`/recipes/${recipe.id}`}
                  className="font-serif text-lg text-forest-700 hover:text-ember-500"
                >
                  {recipe.title}
                </Link>
                <p className="text-[12px] text-forest-500/65 mt-1">
                  @{recipe.author_username} · {recipe.report_count} report
                  {recipe.report_count === 1 ? "" : "s"} ·{" "}
                  <span className="capitalize">
                    {(recipe.moderation_status || "active").replace(/_/g, " ")}
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!!busy}
                  onClick={() =>
                    act(`dismiss-${recipe.id}`, () =>
                      api.dismissAllReportsForRecipe(recipe.id)
                    )
                  }
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-[12px] border border-forest-500/15 hover:bg-cream-100 disabled:opacity-50"
                >
                  <Check size={14} /> Dismiss all
                </button>
                <button
                  type="button"
                  disabled={!!busy}
                  onClick={() =>
                    act(`remove-${recipe.id}`, () =>
                      api.removeReportedRecipe(recipe.id)
                    )
                  }
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-[12px] bg-forest-600 text-cream-50 hover:bg-forest-700 disabled:opacity-50"
                >
                  <Trash2 size={14} /> Remove
                </button>
              </div>
            </div>

            {pending_reports?.length > 0 && (
              <ul className="mt-4 space-y-2">
                {pending_reports.map((rep) => (
                  <li
                    key={rep.id}
                    className="text-[12.5px] px-3 py-2 rounded-xl bg-cream-100 border border-forest-500/8"
                  >
                    <span className="font-medium text-forest-700">
                      {reasonLabel(rep.reason)}
                    </span>
                    {rep.description && (
                      <p className="mt-1 text-forest-500/75">{rep.description}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </main>
    </div>
  );
}

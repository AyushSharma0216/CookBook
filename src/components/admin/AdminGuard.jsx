import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../lib/auth";
import { isAdmin } from "../../lib/admin";
import LoadingPizza from "../LoadingPizza";

/**
 * Hard gate for admin routes.
 *
 *  - While `/api/auth/me` is in flight, show a spinner instead of
 *    flashing the login redirect (the user might actually be admin).
 *  - Unauthenticated → /login with `from` so they can come back.
 *  - Signed-in non-admin → /home with a friendly toast (and a 404-like
 *    fallback message). We don't reveal that /admin even exists.
 *  - Admin → render children.
 *
 * Defense in depth: the backend re-checks email + is_admin on every
 * /api/admin/* request, so this guard only controls the UI.
 */
export default function AdminGuard({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-cream-100 grid place-items-center">
        <LoadingPizza size={64} />
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate to="/login" replace state={{ from: location.pathname }} />
    );
  }

  if (!isAdmin(user)) {
    // Quietly bounce non-admins to home. Don't show a "you're not admin"
    // toast — the admin surface stays invisible to regular users.
    return <Navigate to="/home" replace />;
  }

  return children;
}

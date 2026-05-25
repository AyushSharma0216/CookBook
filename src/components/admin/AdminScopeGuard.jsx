import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/auth";
import { isAdmin } from "../../lib/admin";

/**
 * Top-level guard mounted once inside <BrowserRouter>.
 *
 * Enforces the platform brief: the admin account is admin-only. If an
 * authenticated admin lands anywhere outside the admin surface, send
 * them straight to /admin. They can sign out via the admin sidebar to
 * stop being admin.
 *
 * Allowed:
 *   - /admin and any /admin/* subroute (the actual admin surface)
 *   - /auth/callback (Google OAuth handshake must complete)
 *   - /login, /signup (so they can hop to another account if needed)
 *
 * Inspection-only allowed (admins MAY view these for moderation; the
 * backend `EnsureNotAdmin` middleware still 403s any writes from an
 * admin session, so they can't pose as a user):
 *   - /community, /community/...
 *   - /recipes/:id  (open a recipe in a new tab from the admin tables)
 *   - /users/:username (open a public profile from the admin tables)
 *
 * Browsing-style routes (/home, /pantry, /collections, /profile, etc.)
 * are NOT on the allowlist — those are personal/feed surfaces that
 * make no sense for an admin to "use."
 */
const ALLOWED_PREFIXES = [
  "/admin",
  "/auth/callback",
  "/login",
  "/signup",
  // Inspection paths — read-only for admins, writes blocked server-side
  "/community",
  "/recipes",
  "/users",
];

export default function AdminScopeGuard() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (!isAdmin(user)) return;

    const path = location.pathname || "/";
    const onAllowed = ALLOWED_PREFIXES.some(
      (p) => path === p || path.startsWith(p + "/") || path === p + "/"
    );
    // /admin exactly matches via startsWith check below
    const onAdmin = path === "/admin" || path.startsWith("/admin/");

    if (!onAllowed && !onAdmin) {
      navigate("/admin", { replace: true });
    }
  }, [user, loading, location.pathname, navigate]);

  return null;
}

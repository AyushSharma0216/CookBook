import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../lib/auth";
import LoadingPizza from "./LoadingPizza";

/**
 * Guards a route — only renders its children when the user is signed in.
 * - While the initial /api/auth/me request is pending, shows a small loader
 *   instead of flashing the protected page.
 * - On 401 (or any failure), redirects to /login and remembers where the
 *   user was trying to go (so we can send them back after they sign in).
 */
export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-cream-100 grid place-items-center">
        <div className="flex flex-col items-center gap-4">
          <LoadingPizza size={64} />
          <p className="text-forest-500/65 text-[13px] font-hand text-lg">
            Checking your kitchen pass…
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return children;
}

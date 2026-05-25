import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { isAdmin } from "../lib/admin";
import LoadingPizza from "../components/LoadingPizza";

export default function AuthCallback() {
  const navigate = useNavigate();
  const { refresh } = useAuth();

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const user = await refresh();
      if (cancelled) return;
      const dest = user
        ? isAdmin(user)
          ? "/admin"
          : "/home"
        : "/login?error=session";
      navigate(dest, { replace: true });
    })();

    return () => {
      cancelled = true;
    };
  }, [navigate, refresh]);

  return (
    <div className="min-h-screen bg-cream-100 grid place-items-center">
      <LoadingPizza size={64} />
    </div>
  );
}

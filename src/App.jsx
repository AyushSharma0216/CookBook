import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./App.css";
import Landing from "./pages/Landing";
import SignUp from "./pages/SignUp";
import Login from "./pages/Login";
import Home from "./pages/Home";
import AddRecipe from "./pages/AddRecipe";
import RecipeDetail from "./pages/RecipeDetail";
import Recipes from "./pages/Recipes";
import Profile from "./pages/Profile";
import PublicProfile from "./pages/PublicProfile";
import Community from "./pages/Community";
import Collections from "./pages/Collections";
import CollectionDetail from "./pages/CollectionDetail";
import ProtectedRoute from "./components/ProtectedRoute";
import AuthCallback from "./pages/AuthCallback";
import Moderation from "./pages/Moderation";
import Pantry from "./pages/Pantry";
import ContactUs from "./pages/ContactUs";
import About from "./pages/About";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminRecipes from "./pages/admin/AdminRecipes";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminCommunity from "./pages/admin/AdminCommunity";
import AdminTips from "./pages/admin/AdminTips";
import AdminReports from "./pages/admin/AdminReports";
import AdminLogs from "./pages/admin/AdminLogs";
import AdminGuard from "./components/admin/AdminGuard";
import AdminScopeGuard from "./components/admin/AdminScopeGuard";
import TimerBar from "./components/TimerBar";
import BannedModal from "./components/BannedModal";
import { useAuth } from "./lib/auth";
import { isAdmin } from "./lib/admin";
import LoadingPizza from "./components/LoadingPizza";

/**
 * Root route — "the first page should be Home for signed-in users".
 * - While auth is being checked, show the loading pizza so we don't flash
 *   the marketing Landing page to a user who's actually signed in.
 * - Authenticated → /home (the in-app recipe feed)
 * - Anonymous     → Landing (the marketing splash)
 */
function RootGate() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-cream-100 grid place-items-center">
        <LoadingPizza size={64} />
      </div>
    );
  }
  // Admin accounts land directly on the admin dashboard — they don't
  // get to use the regular app surface.
  if (user) return <Navigate to={isAdmin(user) ? "/admin" : "/home"} replace />;
  return <Landing />;
}

export default function App() {
  return (
    <BrowserRouter>
      {/* Bounces admin sessions back to /admin if they wander onto a
          regular user route (defense-in-depth — backend write routes
          are also gated by EnsureNotAdmin). */}
      <AdminScopeGuard />
      <BanGate />
      <Routes>
        <Route path="/" element={<RootGate />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/login" element={<Login />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route
          path="/home"
          element={
            <ProtectedRoute>
              <Home />
            </ProtectedRoute>
          }
        />
        <Route
          path="/recipes/new"
          element={
            <ProtectedRoute>
              <AddRecipe />
            </ProtectedRoute>
          }
        />
        <Route
          path="/recipes/:id/edit"
          element={
            <ProtectedRoute>
              <AddRecipe />
            </ProtectedRoute>
          }
        />
        <Route path="/recipes"     element={<Recipes />} />
        <Route path="/recipes/:id" element={<RecipeDetail />} />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />
        <Route path="/users/:username" element={<PublicProfile />} />
        <Route path="/community" element={<Community />} />
        <Route path="/collections" element={<Collections />} />
        <Route path="/collections/:id" element={<CollectionDetail />} />
        <Route
          path="/moderation"
          element={
            <ProtectedRoute>
              <Moderation />
            </ProtectedRoute>
          }
        />
        <Route
          path="/pantry"
          element={
            <ProtectedRoute>
              <Pantry />
            </ProtectedRoute>
          }
        />
        <Route path="/contact" element={<ContactUs />} />
        <Route path="/about"   element={<About />} />

        {/* ============ ADMIN — gated by AdminGuard ============ */}
        <Route path="/admin"          element={<AdminGuard><AdminDashboard /></AdminGuard>} />
        <Route path="/admin/recipes"   element={<AdminGuard><AdminRecipes /></AdminGuard>} />
        <Route path="/admin/community" element={<AdminGuard><AdminCommunity /></AdminGuard>} />
        <Route path="/admin/tips"      element={<AdminGuard><AdminTips /></AdminGuard>} />
        <Route path="/admin/users"     element={<AdminGuard><AdminUsers /></AdminGuard>} />
        <Route path="/admin/reports"   element={<AdminGuard><AdminReports /></AdminGuard>} />
        <Route path="/admin/logs"      element={<AdminGuard><AdminLogs /></AdminGuard>} />
      </Routes>

      {/* Cooking timer hub — mounted once at the root so timers survive
          navigation. Listens for `window` "cookbook:startTimer" events
          dispatched from any recipe page's step chips. */}
      <TimerBar />
    </BrowserRouter>
  );
}

/**
 * Global ban enforcer. If the signed-in user's account got banned
 * mid-session, /api/auth/me brings back `is_banned: true` and we drop
 * a full-screen modal on top of the entire app. The only exit is to
 * sign out — which clears the session so the next visit starts as an
 * anonymous user.
 */
function BanGate() {
  const { user, signOut } = useAuth();
  if (!user?.is_banned) return null;
  return (
    <BannedModal
      reason={user.ban_reason || null}
      signedIn={true}
      onAcknowledge={async () => {
        await signOut();
        window.location.href = "/";
      }}
    />
  );
}

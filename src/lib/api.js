/**
 * Tiny fetch wrapper for the CookBook auth API.
 *
 * - Sends `credentials: 'include'` so the Laravel session cookie is sent
 *   on every request (this is what keeps the user signed in).
 * - Always parses JSON.
 * - Throws an `ApiError` with `.status` and `.errors` so the caller can
 *   show inline validation messages.
 */

/**
 * Resolve the API URL.
 *
 * IMPORTANT: For session cookies to be sent back on cross-fetch calls, the
 * frontend and the API must be on the *same site*. Browsers consider
 * `localhost` and `127.0.0.1` to be DIFFERENT sites, so the safe default is
 * to call the API on whatever hostname the user opened the page with — and
 * just swap the port to 8000.
 *
 * You can override with `VITE_API_URL` in `.env` if you ever need to.
 */
/** Laravel origin for full-page OAuth redirects (not proxied). */
export function laravelOrigin() {
  return (
    import.meta.env.VITE_LARAVEL_URL ||
    (typeof window !== "undefined"
      ? `${window.location.protocol}//${window.location.hostname}:8000`
      : "http://localhost:8000")
  );
}

/**
 * API base URL. In dev, use same origin + Vite proxy so session cookies work.
 */
export function apiBaseUrl() {
  if (import.meta.env.DEV) {
    return "";
  }
  return import.meta.env.VITE_API_URL || laravelOrigin();
}

const BASE_URL = apiBaseUrl();

/** Full-page redirect — same origin as Vite so session cookies stick. */
export function googleAuthUrl() {
  if (typeof window === "undefined") {
    return "http://localhost:5173/api/auth/google/redirect";
  }
  const origin = `${window.location.protocol}//${window.location.host}`;
  return `${origin}/api/auth/google/redirect?origin=${encodeURIComponent(origin)}`;
}

export class ApiError extends Error {
  constructor(message, status, errors, data) {
    super(message);
    this.status = status;
    this.errors = errors || {};
    // Full parsed response body — callers reach in for fields like
    // `banned`, `reason`, `shadow_banned` that aren't pure validation
    // errors but still ride along with non-2xx responses.
    this.data = data || null;
  }
}

async function request(path, { method = "GET", body, headers, signal } = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    credentials: "include",
    signal,
    headers: {
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    // No JSON body
  }

  if (!res.ok) {
    throw new ApiError(
      data?.message || `Request failed with status ${res.status}`,
      res.status,
      data?.errors,
      data
    );
  }
  return data;
}

export const api = {
  // Auth
  register: (payload) =>
    request("/api/auth/register", { method: "POST", body: payload }),
  login: (payload) =>
    request("/api/auth/login", { method: "POST", body: payload }),

  // Email-OTP signup flow.
  sendSignupOtp:   (payload) =>
    request("/api/auth/signup/send-otp",   { method: "POST", body: payload }),
  verifySignupOtp: (payload) =>
    request("/api/auth/signup/verify-otp", { method: "POST", body: payload }),

  // Contact form — sends a message to the inbox configured in
  // backend/.env's CONTACT_TO_ADDRESS.
  sendContactMessage: (payload) =>
    request("/api/contact", { method: "POST", body: payload }),
  me: () => request("/api/auth/me"),
  updateProfile: (payload) =>
    request("/api/auth/me", { method: "PATCH", body: payload }),
  logout: () => request("/api/auth/logout", { method: "POST" }),

  // Recipes
  createRecipe: (payload) =>
    request("/api/recipes", { method: "POST", body: payload }),
  updateRecipe: (id, payload) =>
    request(`/api/recipes/${id}`, { method: "PATCH", body: payload }),
  listRecipes: () => request("/api/recipes"),
  // Personalized "For You" feed — backend scores recipes against the
  // signed-in user's evolving preference profile (saves, likes,
  // searches, etc.). Returns an array of recipes each annotated with
  // a `reason` string ("Because you love paneer", "From @ravi…", etc.)
  // and a `personalized: false` flag for users with too little signal.
  forYouRecipes: () => request("/api/recipes/for-you"),

  // "Cook from your pantry" — recipes whose ingredients you mostly
  // have at home, sorted by absolute matches. Each recipe carries
  // `pantry_matched`, `pantry_total`, `pantry_coverage`, `pantry_missing[]`.
  fromPantryRecipes: () => request("/api/recipes/from-pantry"),

  // Pantry CRUD
  getPantry:    () => request("/api/pantry"),
  addToPantry:  (ingredients) =>
    request("/api/pantry", { method: "POST", body: { ingredients } }),
  removeFromPantry: (ingredient) =>
    request(`/api/pantry/${encodeURIComponent(ingredient)}`, {
      method: "DELETE",
    }),
  myRecipes: () => request("/api/recipes/mine"),
  savedRecipes: () => request("/api/recipes/saved"),
  getRecipe: (id) => request(`/api/recipes/${id}`),
  toggleSave: (id) =>
    request(`/api/recipes/${id}/save`, { method: "POST" }),
  toggleLike: (id) =>
    request(`/api/recipes/${id}/like`, { method: "POST" }),
  rateRecipe: (id, score) =>
    request(`/api/recipes/${id}/rate`, { method: "POST", body: { score } }),

  // Recipe comments — public read, auth write. The recipe document
  // itself also includes a `comments` array, but this endpoint is the
  // light-payload path we poll for live updates.
  listRecipeComments: (id) =>
    request(`/api/recipes/${id}/comments`),
  addRecipeComment: (id, payload) =>
    request(`/api/recipes/${id}/comments`, { method: "POST", body: payload }),

  recipeReportStatus: (id) => request(`/api/recipes/${id}/report-status`),
  reportRecipe: (id, payload) =>
    request(`/api/recipes/${id}/report`, { method: "POST", body: payload }),

  // Moderation (moderators only)
  moderationQueue: () => request("/api/moderation/recipes"),
  dismissReport: (reportId) =>
    request(`/api/moderation/reports/${reportId}/dismiss`, { method: "POST" }),
  dismissAllReportsForRecipe: (recipeId) =>
    request(`/api/moderation/recipes/${recipeId}/dismiss-all`, {
      method: "POST",
    }),
  removeReportedRecipe: (recipeId) =>
    request(`/api/moderation/recipes/${recipeId}/remove`, { method: "POST" }),
  hideReportedRecipe: (recipeId) =>
    request(`/api/moderation/recipes/${recipeId}/hide`, { method: "POST" }),
  restoreReportedRecipe: (recipeId) =>
    request(`/api/moderation/recipes/${recipeId}/restore`, { method: "POST" }),

  // Users (public profiles + follow)
  getUser: (username) => request(`/api/users/${encodeURIComponent(username)}`),
  toggleFollow: (username) =>
    request(`/api/users/${encodeURIComponent(username)}/follow`, {
      method: "POST",
    }),

  // Live-search autocomplete. Accepts an AbortSignal so we can cancel
  // older in-flight requests when the user keeps typing.
  suggest: (q, signal) =>
    request(`/api/search/suggest?q=${encodeURIComponent(q)}`, { signal }),

  // ----------------------------------------------------------------
  // Collections — user-curated cookbook shelves
  // ----------------------------------------------------------------
  listCollections: () => request("/api/collections"),
  myCollections:   () => request("/api/collections/mine"),
  getCollection:   (id) => request(`/api/collections/${id}`),
  createCollection: (payload) =>
    request("/api/collections", { method: "POST", body: payload }),
  updateCollection: (id, payload) =>
    request(`/api/collections/${id}`, { method: "PATCH", body: payload }),
  deleteCollection: (id) =>
    request(`/api/collections/${id}`, { method: "DELETE" }),
  addRecipeToCollection: (collectionId, recipeId) =>
    request(`/api/collections/${collectionId}/recipes/${recipeId}`, {
      method: "POST",
    }),
  removeRecipeFromCollection: (collectionId, recipeId) =>
    request(`/api/collections/${collectionId}/recipes/${recipeId}`, {
      method: "DELETE",
    }),
  toggleFollowCollection: (id) =>
    request(`/api/collections/${id}/follow`, { method: "POST" }),

  // Per-recipe collection state — used by the SaveToCollectionModal to
  // show which of the user's collections already contain this recipe.
  collectionsForRecipe: (recipeId) =>
    request(`/api/recipes/${recipeId}/collections-state`),

  // Public collections by username — used on PublicProfile.
  userCollections: (username) =>
    request(`/api/users/${encodeURIComponent(username)}/collections`),

  // ----------------------------------------------------------------
  // Stories — 24h auto-expiring cooking moments
  // ----------------------------------------------------------------
  listStories:  () => request("/api/stories"),
  getStory:     (id) => request(`/api/stories/${id}`),
  createStory:  (payload) =>
    request("/api/stories", { method: "POST", body: payload }),
  viewStory:    (id) => request(`/api/stories/${id}/view`, { method: "POST" }),
  deleteStory:  (id) => request(`/api/stories/${id}`, { method: "DELETE" }),

  // Community
  communityFeed: () => request("/api/community/feed"),
  followingPreview: () => request("/api/community/following-preview"),
  createCommunityPost: (payload) =>
    request("/api/community/posts", { method: "POST", body: payload }),
  togglePostLike: (id) =>
    request(`/api/community/posts/${id}/like`, { method: "POST" }),
  addPostComment: (id, payload) =>
    request(`/api/community/posts/${id}/comments`, {
      method: "POST",
      body: payload,
    }),

  // ----------------------------------------------------------------
  // Admin — gated server-side by `EnsureAdmin` middleware. The frontend
  // also gates the UI via `isAdmin(user)` but every endpoint will 403
  // independently if the caller isn't on the allowlist + `is_admin`.
  // ----------------------------------------------------------------
  adminStats:     () => request("/api/admin/stats"),
  adminActivity:  (limit = 50) => request(`/api/admin/activity?limit=${limit}`),
  adminAnnounce:  (message) => request("/api/admin/announce", { method: "POST", body: { message } }),

  adminRecipes: ({ q = "", status = "", sort = "recent", page = 1, perPage = 20 } = {}) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (status) p.set("status", status);
    if (sort) p.set("sort", sort);
    p.set("page", String(page));
    p.set("per_page", String(perPage));
    return request(`/api/admin/recipes?${p.toString()}`);
  },
  adminDeleteRecipe:     (id) => request(`/api/admin/recipes/${id}`, { method: "DELETE" }),
  adminBulkDeleteRecipes:(ids) => request("/api/admin/recipes/bulk-delete", { method: "POST", body: { ids } }),
  adminFeatureRecipe:    (id) => request(`/api/admin/recipes/${id}/feature`, { method: "POST" }),
  adminPinRecipe:        (id) => request(`/api/admin/recipes/${id}/pin`,     { method: "POST" }),

  adminUsers: ({ q = "", filter = "", page = 1, perPage = 20 } = {}) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (filter) p.set("filter", filter);
    p.set("page", String(page));
    p.set("per_page", String(perPage));
    return request(`/api/admin/users?${p.toString()}`);
  },
  adminBanUser:        (id, reason) => request(`/api/admin/users/${id}/ban`,        { method: "POST", body: { reason } }),
  adminUnbanUser:      (id) =>          request(`/api/admin/users/${id}/unban`,      { method: "POST" }),
  adminShadowBanUser:  (id) =>          request(`/api/admin/users/${id}/shadow-ban`, { method: "POST" }),
  adminFlagUser:       (id) =>          request(`/api/admin/users/${id}/flag`,       { method: "POST" }),
  adminWarnUser:       (id, message) => request(`/api/admin/users/${id}/warn`,       { method: "POST", body: { message } }),
  adminNoteUser:       (id, message) => request(`/api/admin/users/${id}/note`,       { method: "POST", body: { message } }),
  adminNotifyUser:     (id, message, link) =>
                       request(`/api/admin/users/${id}/notify`, { method: "POST", body: { message, link } }),
  adminDeleteUser:     (id) =>          request(`/api/admin/users/${id}`,            { method: "DELETE" }),

  adminReports: (status = "pending") => request(`/api/admin/reports?status=${encodeURIComponent(status)}`),

  adminStatsPeriod: (period = "7d") => request(`/api/admin/stats?period=${encodeURIComponent(period)}`),

  adminCommunityPosts: ({ q = "", kind = "", page = 1, perPage = 20 } = {}) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (kind) p.set("kind", kind);
    p.set("page", String(page));
    p.set("per_page", String(perPage));
    return request(`/api/admin/community/posts?${p.toString()}`);
  },
  adminDeleteCommunityPost: (id) =>
    request(`/api/admin/community/posts/${id}`, { method: "DELETE" }),

  adminStories: ({ q = "", type = "", page = 1, perPage = 20 } = {}) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (type) p.set("type", type);
    p.set("page", String(page));
    p.set("per_page", String(perPage));
    return request(`/api/admin/community/stories?${p.toString()}`);
  },
  adminDeleteStory: (id) =>
    request(`/api/admin/community/stories/${id}`, { method: "DELETE" }),

  // Kitchen tips — admin CRUD + public "tip of the day" read
  adminListTips:        () =>          request("/api/admin/tips"),
  adminCreateTip:       (payload) =>   request("/api/admin/tips",                 { method: "POST",   body: payload }),
  adminUpdateTip:       (id, payload)=>request(`/api/admin/tips/${id}`,           { method: "PATCH",  body: payload }),
  adminActivateTip:     (id) =>        request(`/api/admin/tips/${id}/activate`,   { method: "POST" }),
  adminDeactivateTip:   (id) =>        request(`/api/admin/tips/${id}/deactivate`, { method: "POST" }),
  adminDeleteTip:       (id) =>        request(`/api/admin/tips/${id}`,            { method: "DELETE" }),

  /** Public — returns `{ tip: { body, attribution, ... } | null }`. */
  getTipOfTheDay:       () =>          request("/api/tips/today"),

  // Notifications
  listNotifications: () => request("/api/notifications"),
  markNotificationRead: (id) =>
    request(`/api/notifications/${id}/read`, { method: "PATCH" }),
  markAllNotificationsRead: () =>
    request("/api/notifications/read-all", { method: "POST" }),
};

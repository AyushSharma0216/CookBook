/**
 * Frontend admin gate — mirrors backend `config/admin.php`.
 *
 * The backend is the source of truth. This file exists so the React
 * router can decide whether to show the admin nav and route or redirect.
 * If somebody bypasses the frontend guard, every /api/admin/* call will
 * still 403 because EnsureAdmin re-checks the email + is_admin flag.
 */
export const ADMIN_EMAILS = ["cookbook016002@gmail.com"];

/**
 * Returns true if the given user object passes the same checks the
 * backend would: email is in the allowlist AND `is_admin` is truthy.
 */
export function isAdmin(user) {
  if (!user) return false;
  const email = String(user.email || "").trim().toLowerCase();
  const inList = ADMIN_EMAILS.map((e) => e.toLowerCase()).includes(email);
  return inList && Boolean(user.is_admin);
}

import { Ban } from "lucide-react";

/**
 * Full-screen blocker shown to banned accounts.
 *
 * Renders on top of everything (z-[100]) and explicitly intercepts
 * clicks behind it so the user can't interact with any of the app
 * surface beneath. There's only one path out: sign out / acknowledge.
 *
 * Used in two places:
 *   1. Login page — when the credentials check out but the account is
 *      banned, the server returns `banned: true` and we surface this
 *      instead of letting the user into /home.
 *   2. AuthProvider — if /api/auth/me returns an already-signed-in
 *      banned user (their account got banned mid-session), we still
 *      render the app, then drop this modal over the top.
 */
export default function BannedModal({ reason, onAcknowledge, signedIn = false }) {
  return (
    <div className="fixed inset-0 z-[100] bg-forest-700/85 backdrop-blur-sm grid place-items-center px-6">
      <div className="w-full max-w-md bg-cream-50 rounded-3xl shadow-float overflow-hidden">
        <div className="px-6 pt-8 pb-6 text-center">
          <div className="mx-auto h-16 w-16 rounded-full bg-ember-500/15 grid place-items-center mb-4">
            <Ban size={28} className="text-ember-500" />
          </div>
          <h2 className="font-serif text-2xl text-forest-700 mb-2">
            Your account has been banned
          </h2>
          <p className="text-[13.5px] text-forest-500/75 leading-relaxed">
            {signedIn
              ? "An administrator has restricted this account. You won't be able to publish recipes, post in the community, or comment."
              : "An administrator has restricted this account. You won't be able to sign in."}
          </p>
          {reason && (
            <div className="mt-4 mx-auto max-w-sm rounded-2xl bg-cream-100 border border-forest-500/10 px-4 py-3 text-left">
              <div className="text-[10.5px] uppercase tracking-wider text-forest-500/60 mb-1">
                Reason
              </div>
              <p className="text-[13px] text-forest-700">{reason}</p>
            </div>
          )}
        </div>
        <div className="px-6 pb-6">
          <button
            type="button"
            onClick={onAcknowledge}
            className="w-full inline-flex items-center justify-center bg-ember-500 hover:bg-ember-600 text-white px-5 py-3 rounded-full text-[14px] font-medium transition-colors"
          >
            {signedIn ? "Sign out" : "Got it"}
          </button>
        </div>
      </div>
    </div>
  );
}

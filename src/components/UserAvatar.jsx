import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export function isValidAvatarUrl(url) {
  if (!url || typeof url !== "string") return false;
  const s = url.trim();
  return (
    s.startsWith("http://") ||
    s.startsWith("https://") ||
    s.startsWith("data:image/")
  );
}

/**
 * Circular avatar with gradient initial fallback when the image is
 * missing, invalid, or fails to load.
 */
export default function UserAvatar({
  src,
  name,
  username,
  size = "h-11 w-11",
  textSize = "text-lg",
  to,
  className = "",
  onClick,
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const initial = (name?.[0] || username?.[0] || "?").toUpperCase();
  const showImg = isValidAvatarUrl(src) && !failed;

  const inner = showImg ? (
    <img
      src={src}
      alt=""
      draggable={false}
      loading="lazy"
      // Google's avatar CDN (lh3.googleusercontent.com) refuses requests
      // that carry a Referer header from another origin — without this
      // OAuth profile photos silently 403. Harmless for other CDNs.
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover pointer-events-none"
    />
  ) : (
    <div
      className={`w-full h-full grid place-items-center bg-gradient-to-br from-ember-400 to-forest-500 text-cream-50 font-serif ${textSize}`}
    >
      {initial}
    </div>
  );

  const ring = `${size} rounded-full overflow-hidden ring-1 ring-forest-500/8 bg-cream-200 shrink-0 block hover:ring-forest-500/30 transition-all ${className}`;

  if (to) {
    return (
      <Link
        to={to}
        onClick={onClick}
        className={ring}
        aria-label={`View ${username || name || "user"} profile`}
      >
        {inner}
      </Link>
    );
  }

  return <div className={ring}>{inner}</div>;
}

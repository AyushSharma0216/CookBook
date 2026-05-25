import { useEffect, useState } from "react";

/**
 * Cinematic recipe photo slider — cross-fades through a list of photos
 * either always (autoplay) or on hover (autoplayOnHover).
 *
 * The component is dumb on purpose:
 *   <RecipePhotoSlider photos={recipe.photos} fallback={cuisineCover} ... />
 *
 * If `photos` is empty/missing, it falls back to `fallback` so older
 * recipes that pre-date the photos field still render fine.
 *
 * The wrapping `<div className={className}>` is positioned by the
 * caller — the slider just fills it absolutely. So you can use it
 * inside any aspect-locked container.
 */
export default function RecipePhotoSlider({
  photos,
  fallback,
  alt = "",
  className = "",
  intervalMs = 2500,
  autoplay = false,
  autoplayOnHover = false,
  rounded = false,
}) {
  // Build the final slide list — uploaded photos first; if none, use the
  // single fallback so the card still has *something* to show.
  const slides =
    Array.isArray(photos) && photos.length > 0
      ? photos
      : fallback
      ? [fallback]
      : [];
  const [idx, setIdx] = useState(0);
  const [hovering, setHovering] = useState(false);

  // Reset to the first slide whenever the underlying list changes
  // (e.g. user navigates to a different recipe card).
  useEffect(() => {
    setIdx(0);
  }, [slides.length, slides[0]]);

  // Auto-advance.
  useEffect(() => {
    if (slides.length < 2) return;
    const shouldPlay = autoplay || (autoplayOnHover && hovering);
    if (!shouldPlay) return;
    const id = setInterval(() => {
      setIdx((i) => (i + 1) % slides.length);
    }, intervalMs);
    return () => clearInterval(id);
  }, [autoplay, autoplayOnHover, hovering, intervalMs, slides.length]);

  if (slides.length === 0) {
    return <div className={className} />;
  }

  // If the caller positioned us absolutely (e.g. `absolute inset-0` for
  // a hero overlay), we mustn't add our own `relative` — that would
  // conflict in Tailwind's stylesheet order and the inner <img>s would
  // have no positioned ancestor to anchor to, collapsing to 0 size.
  const positionedByCaller = /\babsolute\b|\bfixed\b/.test(className);
  const positionClass = positionedByCaller ? "" : "relative w-full h-full";

  return (
    <div
      className={`${positionClass} overflow-hidden ${className}`}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      {slides.map((src, i) => (
        <img
          key={i}
          src={src}
          alt={alt}
          loading={i === 0 ? "eager" : "lazy"}
          draggable={false}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 pointer-events-none ${
            rounded ? "rounded-inherit" : ""
          } ${i === idx ? "opacity-100" : "opacity-0"}`}
        />
      ))}

      {/* Tiny dot indicator row — bottom-center, only when there's more
          than one photo. Subtle enough to coexist with existing card
          badges in the top corners. */}
      {slides.length > 1 && (
        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1 z-10 pointer-events-none">
          {slides.map((_, i) => (
            <span
              key={i}
              className={`h-1 rounded-full transition-all duration-300 ${
                i === idx ? "w-4 bg-cream-50" : "w-1.5 bg-cream-50/55"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

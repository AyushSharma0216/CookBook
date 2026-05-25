export default function Logo({ className = "", color = "#2D4A3D" }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <svg width="34" height="34" viewBox="0 0 40 40" fill="none">
        <circle cx="20" cy="22" r="14" fill="#D9531E" />
        <path
          d="M6 22 C 6 14, 13 8, 20 8 C 27 8, 34 14, 34 22"
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="13" cy="20" r="1.6" fill="#F4D472" />
        <circle cx="22" cy="22" r="1.6" fill="#BFD0AE" />
        <circle cx="27" cy="19" r="1.4" fill="#FBF6EA" />
      </svg>
      <span
        className="font-serif text-xl tracking-tight"
        style={{ color }}
      >
        CookBook
      </span>
    </div>
  );
}

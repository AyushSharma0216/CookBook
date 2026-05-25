import { Link } from "react-router-dom";
import Logo from "./Logo";

const columns = [
  {
    title: "Cook",
    items: [
      { label: "Browse recipes", to: "/home" },
      { label: "Submit a recipe", to: "/recipes/new" },
      { label: "Pantry", to: "/pantry" },
      { label: "Collections", to: "/collections" },
    ],
  },
  {
    title: "Community",
    items: [
      { label: "Community feed", to: "/community" },
      { label: "Your profile", to: "/profile" },
    ],
  },
  {
    title: "Company",
    items: [
      { label: "About", to: "/about" },
      { label: "Contact", to: "/contact" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="relative bg-forest-700 text-cream-50/90">
      {/* Wavy top — cream cascading down into the dark green footer */}
      <svg
        className="absolute -top-px left-0 w-full pointer-events-none"
        viewBox="0 0 1440 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{ height: "80px" }}
      >
        <path
          d="M0,60 C180,15 360,90 580,50 C800,10 1020,90 1240,55 C1340,38 1400,60 1440,48 L1440,0 L0,0 Z"
          fill="rgb(var(--c-cream-100))"
        />
        {/* faint highlight ridge along the wave crest */}
        <path
          d="M0,60 C180,15 360,90 580,50 C800,10 1020,90 1240,55 C1340,38 1400,60 1440,48"
          stroke="#3A5C4C"
          strokeOpacity="0.25"
          strokeWidth="1.5"
          fill="none"
        />
      </svg>

      <div className="relative mx-auto max-w-7xl px-6 pt-24 pb-16 grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5">
          <Logo color="#FBF6EA" />
          <p className="mt-4 text-cream-50/65 text-[14px] max-w-xs leading-relaxed">
            A community for home cooks, by home cooks. Made with too much love,
            somewhere in India.
          </p>
        </div>

        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
          {columns.map((c) => (
            <div key={c.title}>
              <h4 className="font-serif text-cream-50 text-lg mb-4">
                {c.title}
              </h4>
              <ul className="space-y-2.5 text-[14px]">
                {c.items.map((it) => (
                  <li key={it.label}>
                    <Link
                      to={it.to}
                      className="text-cream-50/65 hover:text-ember-400 transition-colors"
                    >
                      {it.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-cream-50/10">
        <div className="mx-auto max-w-7xl px-6 py-6 text-[12px] text-cream-50/55">
          <p>© 2026 CookBook. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

import { motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import Logo from "./Logo";
import SearchButton from "./SearchButton";
import ThemeToggle from "./ThemeToggle";

const links = [
  { label: "Recipes", href: "#recipes", active: true },
  { label: "Community", href: "#community" },
  { label: "About", href: "#about" },
  { label: "Contact us", href: "#contact" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <motion.header
      initial={{ y: -30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="relative z-50 px-4 sm:px-6 pt-4"
    >
      <nav className="mx-auto max-w-7xl rounded-full bg-cream-50/90 backdrop-blur-md border border-forest-500/10 shadow-soft px-4 sm:px-6 py-3 flex items-center justify-between">
        <Logo />

        <ul className="hidden lg:flex items-center gap-7 text-[15px]">
          {links.map((l) => (
            <li key={l.label}>
              {/* On the marketing Landing page every nav link is a funnel
                  into signup — visitors can't actually browse anything
                  until they have an account. */}
              <Link
                to="/signup"
                className={`relative transition-colors duration-300 ${
                  l.active
                    ? "text-ember-500"
                    : "text-forest-700 hover:text-ember-500"
                }`}
              >
                {l.label}
                {l.active && (
                  <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 h-[2px] w-5 bg-ember-500 rounded-full" />
                )}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <SearchButton className="hidden sm:flex h-10 w-10 items-center justify-center rounded-full border border-forest-500/20 text-forest-700 hover:bg-forest-500 hover:text-cream-50 transition-all duration-300" />
          <ThemeToggle className="hidden sm:grid" />

          <Link
            to="/signup"
            className="hidden sm:inline-flex items-center bg-ember-500 hover:bg-ember-600 text-white px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-300 shadow-soft hover:shadow-card hover:-translate-y-0.5"
          >
            Join the kitchen
          </Link>

          <button
            aria-label="Menu"
            onClick={() => setOpen((o) => !o)}
            className="lg:hidden h-10 w-10 flex items-center justify-center rounded-full border border-forest-500/20 text-forest-700"
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      {open && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:hidden mx-auto max-w-7xl mt-3 rounded-3xl bg-cream-50 border border-forest-500/10 p-5 shadow-soft"
        >
          <ul className="flex flex-col gap-3 text-forest-700">
            {links.map((l) => (
              <li key={l.label}>
                <Link
                  to="/signup"
                  onClick={() => setOpen(false)}
                  className={`block py-2 ${
                    l.active ? "text-ember-500" : "hover:text-ember-500"
                  }`}
                >
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                to="/signup"
                onClick={() => setOpen(false)}
                className="mt-2 inline-flex bg-ember-500 text-white px-5 py-2 rounded-full text-sm"
              >
                Join the kitchen
              </Link>
            </li>
          </ul>
        </motion.div>
      )}
    </motion.header>
  );
}

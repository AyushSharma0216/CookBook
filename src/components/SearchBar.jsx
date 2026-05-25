import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";

/**
 * Landing-page "fridge" search bar.
 *
 * On the marketing splash, the user isn't signed in yet — search results
 * would just be a dead end. So both the input AND the "Find recipes"
 * button funnel into /signup. After they create an account they get the
 * real live-search experience in `SearchOverlay`.
 */
export default function SearchBar() {
  const navigate = useNavigate();
  const goSignup = () => navigate("/signup");

  return (
    <section className="relative -mt-32 sm:-mt-36 px-4 sm:px-6 z-30">
      <div className="mx-auto max-w-5xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="bg-cream-50 rounded-full shadow-float border border-forest-500/10 p-2 pl-5 sm:pl-6 flex items-center gap-3"
        >
          <Search size={18} className="text-forest-500/60 shrink-0" />
          <input
            type="text"
            readOnly
            placeholder="What's in your fridge? Try paneer, tomato, onion…"
            onMouseDown={(e) => {
              // Prevent focus on the readOnly input so we don't show a
              // keyboard cursor on a non-functional field.
              e.preventDefault();
              goSignup();
            }}
            className="flex-1 bg-transparent outline-none text-forest-700 placeholder:text-forest-500/50 text-sm sm:text-[15px] py-3 cursor-pointer"
          />
          <button
            type="button"
            onClick={goSignup}
            className="bg-ember-500 hover:bg-ember-600 text-white px-5 sm:px-6 py-3 rounded-full text-sm font-medium transition-all duration-300 shadow-soft whitespace-nowrap"
          >
            Find recipes
          </button>
        </motion.div>
      </div>
    </section>
  );
}

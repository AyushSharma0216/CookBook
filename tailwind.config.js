/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  // Class strategy so we can flip themes by toggling `dark` on <html>.
  darkMode: "class",
  theme: {
    extend: {
      /**
       * Every brand token is now wired to a CSS variable defined in
       * `src/index.css`. The `:root` block holds the light values; the
       * `.dark` block overrides them with a premium dark palette. This
       * means existing utilities like `bg-cream-100` / `text-forest-700`
       * automatically adapt across themes — no per-component rewrites.
       */
      colors: {
        cream: {
          50:  "rgb(var(--c-cream-50) / <alpha-value>)",
          100: "rgb(var(--c-cream-100) / <alpha-value>)",
          200: "rgb(var(--c-cream-200) / <alpha-value>)",
          300: "rgb(var(--c-cream-300) / <alpha-value>)",
        },
        forest: {
          50:  "rgb(var(--c-forest-50)  / <alpha-value>)",
          400: "rgb(var(--c-forest-400) / <alpha-value>)",
          500: "rgb(var(--c-forest-500) / <alpha-value>)",
          600: "rgb(var(--c-forest-600) / <alpha-value>)",
          700: "rgb(var(--c-forest-700) / <alpha-value>)",
          800: "rgb(var(--c-forest-800) / <alpha-value>)",
        },
        ember: {
          400: "rgb(var(--c-ember-400) / <alpha-value>)",
          500: "rgb(var(--c-ember-500) / <alpha-value>)",
          600: "rgb(var(--c-ember-600) / <alpha-value>)",
          700: "rgb(var(--c-ember-700) / <alpha-value>)",
        },
        sage: {
          200: "rgb(var(--c-sage-200) / <alpha-value>)",
          300: "rgb(var(--c-sage-300) / <alpha-value>)",
          400: "rgb(var(--c-sage-400) / <alpha-value>)",
        },
        peach: {
          200: "rgb(var(--c-peach-200) / <alpha-value>)",
          300: "rgb(var(--c-peach-300) / <alpha-value>)",
          400: "rgb(var(--c-peach-400) / <alpha-value>)",
        },
        butter: {
          200: "rgb(var(--c-butter-200) / <alpha-value>)",
          300: "rgb(var(--c-butter-300) / <alpha-value>)",
          400: "rgb(var(--c-butter-400) / <alpha-value>)",
        },
        rose: {
          250: "rgb(var(--c-rose-250) / <alpha-value>)",
        },
      },
      fontFamily: {
        serif: ['"DM Serif Display"', '"Playfair Display"', "Georgia", "serif"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
        hand: ['"Caveat"', "cursive"],
      },
      /**
       * Shadows use a CSS variable for their tint so they go from warm
       * forest-tinted shadows in light mode to deep cool shadows + an
       * optional glow in dark mode.
       */
      boxShadow: {
        soft:  "0 8px 30px -8px rgb(var(--shadow-rgb) / var(--shadow-a-soft))",
        card:  "0 12px 40px -16px rgb(var(--shadow-rgb) / var(--shadow-a-card))",
        float: "0 20px 50px -20px rgb(var(--shadow-rgb) / var(--shadow-a-float))",
        // Premium dark-mode glow for active/hover states — light mode resets
        // these to invisible so you can apply `shadow-glow` everywhere.
        glow:     "0 0 0 1px rgb(var(--c-ember-500) / var(--glow-ring)), 0 0 24px -4px rgb(var(--c-ember-500) / var(--glow-spread))",
        glowSage: "0 0 0 1px rgb(var(--c-sage-300)  / var(--glow-ring)), 0 0 24px -4px rgb(var(--c-sage-300)  / var(--glow-spread))",
      },
      borderRadius: {
        "4xl": "2rem",
        "5xl": "2.5rem",
        "6xl": "3rem",
        blob: "62% 38% 55% 45% / 50% 60% 40% 50%",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
        floatSlow: {
          "0%, 100%": { transform: "translateY(0px) rotate(0deg)" },
          "50%": { transform: "translateY(-14px) rotate(2deg)" },
        },
        spinSlow: {
          from: { transform: "rotate(0deg)" },
          to: { transform: "rotate(360deg)" },
        },
      },
      animation: {
        float: "float 5s ease-in-out infinite",
        floatSlow: "floatSlow 7s ease-in-out infinite",
        spinSlow: "spinSlow 30s linear infinite",
      },
    },
  },
  plugins: [],
};

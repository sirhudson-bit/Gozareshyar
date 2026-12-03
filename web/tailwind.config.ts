import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "Tahoma", "sans-serif"]
      },
      colors: {
        canvas: "var(--canvas)",
        surface: {
          DEFAULT: "var(--surface)",
          2: "var(--surface-2)",
          3: "var(--surface-3)"
        },
        ink: {
          DEFAULT: "var(--ink)",
          2: "var(--ink-2)",
          3: "var(--ink-3)",
          4: "var(--ink-4)"
        },
        line: "var(--line)",
        brand: {
          DEFAULT: "var(--brand)",
          ink: "var(--brand-ink)",
          soft: "var(--brand-soft)",
          deep: "var(--brand-deep)"
        },
        accent: "var(--accent)",
        danger: "var(--danger)",
        warn: "var(--warn)",
        ok: "var(--ok)"
      },
      borderRadius: {
        xl: "14px",
        "2xl": "18px",
        "3xl": "24px"
      },
      boxShadow: {
        card: "0 1px 2px rgb(9 20 16 / 0.04), 0 8px 24px -12px rgb(9 20 16 / 0.16)",
        pop: "0 18px 44px -18px rgb(9 20 16 / 0.35)"
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "none" }
        },
        shimmer: {
          "100%": { transform: "translateX(-100%)" }
        }
      },
      animation: {
        "fade-up": "fade-up .4s ease both"
      }
    }
  },
  plugins: []
};

export default config;

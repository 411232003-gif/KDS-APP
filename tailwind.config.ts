import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["variant", "&:where(.dark, .dark *, .cowok, .cowok *)"],
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/features/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        fam: {
          pink: "var(--pink)",
          softpink: "var(--soft-pink)",
          lavender: "var(--lavender)",
          purple: "var(--purple)",
          peach: "var(--peach)",
          cream: "var(--cream)",
          ink: "var(--ink)",
          dark: "var(--dark)",
        },
        background: "var(--background)",
        foreground: "var(--foreground)",
        card: "var(--card)",
        "card-foreground": "var(--card-foreground)",
        muted: "var(--muted)",
        "muted-foreground": "var(--muted-foreground)",
        border: "var(--border)",
        primary: "var(--primary)",
        "primary-foreground": "var(--primary-foreground)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        "4xl": "2rem",
        "5xl": "2.75rem",
      },
      boxShadow: {
        puffy: "0 6px 0 rgba(73,58,74,0.10), 0 18px 34px -14px rgba(182,154,232,0.45)",
        "puffy-sm": "0 3px 0 rgba(73,58,74,0.10), 0 10px 20px -10px rgba(246,169,199,0.5)",
        glow: "0 0 0 4px rgba(246,169,199,0.35), 0 0 26px rgba(182,154,232,0.6)",
        soft: "0 12px 32px -14px rgba(73,58,74,0.22)",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        "float-slow": {
          "0%, 100%": { transform: "translateY(0) rotate(-3deg)" },
          "50%": { transform: "translateY(-14px) rotate(3deg)" },
        },
        wave: {
          "0%, 100%": { transform: "scaleY(0.4)" },
          "50%": { transform: "scaleY(1)" },
        },
        pop: {
          "0%": { transform: "scale(0.8)", opacity: "0" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
      },
      animation: {
        float: "float 4s ease-in-out infinite",
        "float-slow": "float-slow 6s ease-in-out infinite",
        wave: "wave 1s ease-in-out infinite",
        pop: "pop 0.2s ease-out",
      },
    },
  },
  plugins: [],
};
export default config;

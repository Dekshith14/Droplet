/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}", "./features/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "rgb(var(--c-primary) / <alpha-value>)",
          soft: "rgb(var(--c-primary-soft) / <alpha-value>)",
          border: "rgb(var(--c-primary-border) / <alpha-value>)",
          foreground: "#ffffff",
        },
        aqua: {
          DEFAULT: "#67e8f9",
          soft: "rgb(var(--c-aqua-soft) / <alpha-value>)",
          ink: "#0e7490",
        },
        background: "rgb(var(--c-background) / <alpha-value>)",
        surface: "rgb(var(--c-surface) / <alpha-value>)",
        foreground: "rgb(var(--c-foreground) / <alpha-value>)",
        secondary: "rgb(var(--c-secondary) / <alpha-value>)",
        card: "rgb(var(--c-card) / <alpha-value>)",
        "card-foreground": "rgb(var(--c-foreground) / <alpha-value>)",
        border: "rgb(var(--c-border) / <alpha-value>)",
        "border-strong": "rgb(var(--c-border-strong) / <alpha-value>)",
        muted: "rgb(var(--c-muted) / <alpha-value>)",
        "muted-foreground": "rgb(var(--c-muted-foreground) / <alpha-value>)",
        destructive: "#dc2626",
        "destructive-soft": "rgb(var(--c-destructive-soft) / <alpha-value>)",
        "destructive-border": "rgb(var(--c-destructive-border) / <alpha-value>)",
        "destructive-foreground": "#ffffff",
      },
      fontFamily: {
        sans: ["System"],
        serif: ["Merriweather", "Georgia", "serif"],
      },
    },
  },
  plugins: [],
};

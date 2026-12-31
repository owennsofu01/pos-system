/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#f0f3f2",
        surface: "#ffffff",
        ink: "#14211f",
        muted: "#53615e",
        divider: "#d3dad8",
        accent: { DEFAULT: "#17605c", 100: "#e3efed", 200: "#c7dfdb", 300: "#9cc6c0", 700: "#114c49", 800: "#0d3b39" },
        danger: { DEFAULT: "#b3261e", 100: "#fbeae8", 700: "#8f1d17" },
        warn: { DEFAULT: "#805000", 100: "#fbefd8" },
        good: { DEFAULT: "#1b6b3a", 100: "#e3f2e7" }
      },
      fontFamily: { body: ["Barlow", "system-ui", "sans-serif"] },
      boxShadow: { overlay: "0 12px 32px rgba(20,33,31,0.22)" },
      keyframes: {
        rise: { from: { opacity: "0", transform: "translateY(8px)" }, to: { opacity: "1", transform: "none" } }
      },
      animation: { rise: "rise 160ms ease-out" }
    }
  },
  plugins: []
};

import { palette } from "./src/theme.ts";

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: palette,
      fontFamily: { body: ["Barlow", "system-ui", "sans-serif"] },
      boxShadow: { overlay: "0 12px 32px rgba(20,33,31,0.22)" },
      keyframes: {
        rise: { from: { opacity: "0", transform: "translateY(8px)" }, to: { opacity: "1", transform: "none" } },
        growX: { from: { transform: "scaleX(0)" } },
        growY: { from: { transform: "scaleY(0)" } },
        draw: { from: { strokeDashoffset: "1" }, to: { strokeDashoffset: "0" } },
        fade: { from: { opacity: "0" } }
      },
      animation: {
        rise: "rise 160ms ease-out",
        growX: "growX 700ms cubic-bezier(0.22,1,0.36,1) backwards",
        growY: "growY 700ms cubic-bezier(0.22,1,0.36,1) backwards",
        draw: "draw 1100ms ease-in-out backwards",
        fade: "fade 500ms ease-out backwards"
      }
    }
  },
  plugins: []
};

// Every colour in the app. Tailwind (tailwind.config.js) and the Excel and Word
// exports both read from here, so nothing else should contain a colour code.
export const palette = {
  bg: "#f0f3f2",
  surface: "#ffffff",
  ink: "#14211f",
  // light: only for hint text inside empty fields
  muted: { DEFAULT: "#53615e", light: "#6b7976" },
  // strong: field borders under the pointer, and the comparison line in charts
  divider: { DEFAULT: "#d3dad8", strong: "#86948f" },
  // The brand colour: main actions, links and whatever is currently selected
  accent: { DEFAULT: "#17605c", 100: "#e3efed", 200: "#c7dfdb", 300: "#9cc6c0", 400: "#4f938d", 700: "#114c49", 800: "#0d3b39" },
  // Only ever for meaning, never decoration
  good: { DEFAULT: "#1b6b3a", 100: "#e3f2e7" },
  warn: { DEFAULT: "#805000", 100: "#fbefd8" },
  danger: { DEFAULT: "#b3261e", 100: "#fbeae8", 700: "#8f1d17" },
  // Payment methods. Checked for colour-blind separation as a set.
  method: { cash: "#008a78", card: "#d9701a", mobile: "#6a4ce2" }
};

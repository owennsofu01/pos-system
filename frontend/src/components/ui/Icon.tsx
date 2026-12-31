const PATHS = {
  pos: "M4 4h16v7H4zM4 15h3M10.5 15h3M17 15h3M4 20h3M10.5 20h3M17 20h3",
  dashboard: "M4 20V10M10 20V4M16 20v-7M21 20H3",
  products: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9",
  transactions: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
  inventory: "M3 9l9-5 9 5v11H3zM8 20v-7h8v7",
  customers: "M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c0-4 3-6 7-6s7 2 7 6M16 3.5a4 4 0 010 7M18 15.5c2.500.7 4 2.500 4 5.500",
  reports: "M5 3h10l4 4v14H5zM9 17v-3M12 17v-6M15 17v-4",
  messages: "M4 4h16v12H9l-5 4z",
  assistant: "M12 21a9 9 0 10-8-5l-1 5zM9.700 9.500a2.400 2.400 0 114 1.800c-.9.700-1.700 1.100-1.700 2.200M12 16.500h.01",
  settings: "M4 7h9M17 7h3M4 17h3M11 17h9M15 9a2 2 0 100-4 2 2 0 000 4zM9 19a2 2 0 100-4 2 2 0 000 4z",
  cashup: "M3 11h18v9H3zM6 11V4h12v7M9 7.500h6M10 15.500h4",
  analytics: "M3 20h18M4 15l5-5 4 3 7-8M15 5h5v5",
  activity: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7.500V12l3 2",
  forward: "M9 5l7 7-7 7",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  bell: "M6 16V10a6 6 0 0112 0v6l2 2H4zM10 21h4",
  close: "M6 6l12 12M18 6L6 18",
  back: "M15 5l-7 7 7 7",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l5 5",
  check: "M5 12.500l4.500 4.500L19 7.500",
  alert: "M12 7v6M12 17h.01M12 22a10 10 0 100-20 10 10 0 000 20z"
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={name === "more" ? 3 : 1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none">
      <path d={PATHS[name]} />
    </svg>
  );
}

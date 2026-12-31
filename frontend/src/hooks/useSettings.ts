import { useEffect } from "react";
import { create } from "zustand";
import { settingsService } from "../services/settings.service";
import { Settings } from "../types/domain";

const FALLBACK: Settings = {
  businessName: "Meridian Supply", businessType: "Retail", taxRate: 8.5, currency: "USD",
  lowStockThreshold: 6, pointsPerUnit: 1, receiptFooter: ""
};

// Shared, so saving in Settings updates the sidebar, prices and tax at once.
export const useSettingsStore = create<{ settings: Settings }>(() => ({ settings: FALLBACK }));

let inflight: Promise<void> | null = null;

function refresh() {
  inflight ??= settingsService.get()
    .then(settings => useSettingsStore.setState({ settings }))
    .catch(() => { /* keep the last known settings; the server still prices every sale */ })
    .finally(() => { inflight = null; });
}

export function useSettings() {
  const settings = useSettingsStore(s => s.settings);
  useEffect(refresh, []);
  return { settings };
}

import { settingsRepository } from "../repositories/settingsRepository";
import { activityService, Actor } from "./activityService";
import { EmailSettings, Settings } from "../types/domain";

const LABELS: Record<keyof Settings, string> = {
  businessName: "business name", businessType: "business type", taxRate: "tax rate", currency: "currency",
  lowStockThreshold: "low stock level", pointsPerUnit: "loyalty points", receiptFooter: "receipt footer"
};

async function note(by: Actor, before: Settings, after: Settings, labels: typeof LABELS) {
  const changes = (Object.keys(labels) as Array<keyof Settings>).filter(k => before[k] !== after[k])
    .map(k => (k === "receiptFooter" ? labels[k] : `${labels[k]} from ${before[k]} to ${after[k]}`));
  if (changes.length) await activityService.record(by, "settings", `Changed ${changes.join(", ")}`);
}

export const settingsService = {
  get: (): Promise<Settings> => settingsRepository.get(),
  async update(by: Actor, data: Settings): Promise<Settings> {
    const before = await settingsRepository.get();
    const saved = await settingsRepository.update(data);
    await note(by, before, saved, LABELS);
    return saved;
  },
  getEmail: (): Promise<EmailSettings> => settingsRepository.getEmail(),
  async updateEmail(by: Actor, data: EmailSettings): Promise<EmailSettings> {
    const before = await settingsRepository.getEmail();
    const saved = await settingsRepository.updateEmail(data);
    if (JSON.stringify(before) !== JSON.stringify(saved)) await activityService.record(by, "settings", "Changed the email receipt settings");
    return saved;
  }
};

import { PaymentMethod } from "../types/domain";

export const METHOD_LABELS: Record<PaymentMethod, string> = { cash: "Cash", card: "Card", mobile_money: "Mobile money" };

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

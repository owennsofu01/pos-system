import { api, unwrap } from "./api";
import { CashSession } from "../types/domain";

export const cashService = {
  current: () => unwrap<CashSession | null>(api.get("/cash/current")),
  history: () => unwrap<CashSession[]>(api.get("/cash/history")),
  open: (openingCash: number) => unwrap<CashSession>(api.post("/cash/open", { openingCash })),
  close: (id: number, countedCash: number, note: string) => unwrap<CashSession>(api.post(`/cash/${id}/close`, { countedCash, note }))
};

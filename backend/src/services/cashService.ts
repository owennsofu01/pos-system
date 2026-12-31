import { pool } from "../config/db";
import { cashRepository } from "../repositories/cashRepository";
import { AuthPayload } from "../middleware/verifyToken";
import { CashSession } from "../types/domain";
import { ROLE_SCREENS } from "../types/roles";
import { activityService } from "./activityService";
import { AppError } from "../utils/AppError";
import { localDateTime } from "../utils/dates";
import { round2 } from "../utils/money";

const seesEveryone = (user: AuthPayload) => ROLE_SCREENS[user.role].includes("settings");

export const cashService = {
  current: (user: AuthPayload): Promise<CashSession | null> => cashRepository.findOpen(user.id),

  history: (user: AuthPayload): Promise<CashSession[]> => cashRepository.recent(seesEveryone(user) ? null : user.id),

  async open(user: AuthPayload, openingCash: number): Promise<CashSession> {
    try {
      await cashRepository.open(user.id, user.name, round2(openingCash), localDateTime(new Date()));
    } catch (err) {
      if ((err as { code?: string }).code === "ER_DUP_ENTRY") throw AppError.conflict("Your till is already open.");
      throw err;
    }
    return (await cashRepository.findOpen(user.id))!;
  },

  // Managers can close a till someone else left open.
  async close(user: AuthPayload, id: number, countedCash: number, note: string): Promise<CashSession> {
    const session = await cashRepository.findById(id);
    if (!session || (session.staffId !== user.id && !seesEveryone(user))) throw AppError.notFound("That till wasn’t found.");

    const money = await activityService.money();
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      if ((await cashRepository.lockOpenIdTx(conn, session.staffId)) !== id) throw AppError.conflict("That till is already closed.");
      const { sales, refunds } = await cashRepository.totalsTx(conn, id);
      await cashRepository.closeTx(conn, id, { at: localDateTime(new Date()), by: user.name, sales, refunds, counted: round2(countedCash), note });
      const difference = round2(countedCash - (session.openingCash + sales - refunds));
      const whose = session.staffId === user.id ? "their till" : `${session.staffName}’s till`;
      await activityService.record(user, "till", `Closed ${whose}: ${difference === 0 ? "exact" : `${money(Math.abs(difference))} ${difference < 0 ? "short" : "over"}`}`, conn);
      await conn.commit();
      return (await cashRepository.findById(id, conn))!;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }
};

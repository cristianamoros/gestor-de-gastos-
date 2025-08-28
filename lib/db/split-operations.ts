import { db } from "./dexie"
import type { TicketSplit } from "@/lib/types"
import { v4 as uuidv4 } from "uuid"

export async function getExpenseSplits(gastoId: string): Promise<TicketSplit[]> {
  return await db.ticket_splits.where("gasto_id").equals(gastoId).toArray()
}

export async function createExpenseSplits(splits: Omit<TicketSplit, "id">[]): Promise<TicketSplit[]> {
  const splitsWithIds = splits.map((split) => ({
    id: uuidv4(),
    ...split,
  }))

  await db.ticket_splits.bulkAdd(splitsWithIds)
  return splitsWithIds
}

export async function updateExpenseSplit(id: string, updates: Partial<TicketSplit>): Promise<void> {
  await db.ticket_splits.update(id, updates)
}

export async function deleteExpenseSplits(gastoId: string): Promise<void> {
  await db.ticket_splits.where("gasto_id").equals(gastoId).delete()
}

export async function getMyPortionFromSplits(gastoId: string): Promise<number> {
  const splits = await getExpenseSplits(gastoId)
  const myPortion = splits.find((split) => split.es_mi_parte)
  return myPortion?.monto || 0
}

export async function validateSplitTotal(splits: Omit<TicketSplit, "id">[], totalAmount: number): Promise<boolean> {
  const totalSplit = splits.reduce((sum, split) => sum + split.monto, 0)
  const totalPercentage = splits.reduce((sum, split) => sum + split.porcentaje, 0)

  // Allow small rounding differences (0.01)
  return Math.abs(totalSplit - totalAmount) < 0.01 && Math.abs(totalPercentage - 100) < 0.01
}

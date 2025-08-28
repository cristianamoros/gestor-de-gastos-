import { db } from "./dexie"
import type { Budget, BudgetStatus } from "@/lib/types"
import { v4 as uuidv4 } from "uuid"

export async function getBudgets(): Promise<Budget[]> {
  return await db.presupuestos.orderBy("periodo").reverse().toArray()
}

export async function createBudget(budgetData: Omit<Budget, "id">): Promise<Budget> {
  const budget: Budget = {
    id: uuidv4(),
    ...budgetData,
  }

  await db.presupuestos.add(budget)
  return budget
}

export async function updateBudget(id: string, updates: Partial<Budget>): Promise<void> {
  await db.presupuestos.update(id, updates)
}

export async function deleteBudget(id: string): Promise<void> {
  await db.presupuestos.delete(id)
}

export async function getBudgetStatus(periodo: string): Promise<BudgetStatus[]> {
  const budgets = await db.presupuestos.where("periodo").equals(periodo).toArray()
  const startDate = `${periodo}-01`
  const endDate = `${periodo}-31`

  const budgetStatuses: BudgetStatus[] = []

  for (const budget of budgets) {
    // Get expenses for this category/subcategory in the period
    let query = db.gastos
      .where("fecha")
      .between(startDate, endDate, true, true)
      .and((expense) => expense.categoria === budget.categoria)

    if (budget.subcategoria) {
      query = query.and((expense) => expense.subcategoria === budget.subcategoria)
    }

    const expenses = await query.toArray()

    // Calculate total spent including splits
    let totalSpent = 0
    for (const expense of expenses) {
      const splits = await db.ticket_splits.where("gasto_id").equals(expense.id).toArray()
      if (splits.length > 0) {
        const myPortion = splits.find((split) => split.es_mi_parte)
        totalSpent += myPortion?.monto || 0
      } else {
        totalSpent += expense.total
      }
    }

    const porcentaje = (totalSpent / budget.monto_max) * 100
    let estado: "normal" | "warning" | "exceeded" = "normal"

    if (porcentaje >= 100) {
      estado = "exceeded"
    } else if (porcentaje >= 80) {
      estado = "warning"
    }

    budgetStatuses.push({
      categoria: budget.categoria,
      subcategoria: budget.subcategoria,
      monto_max: budget.monto_max,
      consumido: totalSpent,
      porcentaje,
      estado,
    })
  }

  return budgetStatuses
}

export async function getCurrentPeriod(): Promise<string> {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, "0")
  return `${year}-${month}`
}

export async function getBudgetForCategory(
  periodo: string,
  categoria: string,
  subcategoria?: string,
): Promise<Budget | null> {
  let query = db.presupuestos
    .where("periodo")
    .equals(periodo)
    .and((budget) => budget.categoria === categoria)

  if (subcategoria) {
    query = query.and((budget) => budget.subcategoria === subcategoria)
  } else {
    query = query.and((budget) => !budget.subcategoria)
  }

  return (await query.first()) || null
}

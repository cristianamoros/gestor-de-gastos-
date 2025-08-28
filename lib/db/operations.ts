import { v4 as uuidv4 } from "uuid"
import { db } from "./dexie"
import type { Expense, Category, Settings, OutboxItem } from "@/lib/types"
import { eventBus } from "@/lib/events"

// Expense operations
export async function createExpense(expenseData: Omit<Expense, "id" | "created_at" | "updated_at">) {
  const now = new Date().toISOString()
  const expense: Expense = {
    ...expenseData,
    id: uuidv4(),
    created_at: now,
    updated_at: now,
    sync_status: "pending",
  }

  try {
    await db.gastos.add(expense)

    // Add to outbox for sync
    await addToOutbox(expense.id, "create", expense)

    eventBus.emit("expense:created", expense.id)
    return expense
  } catch (error) {
    console.error("Error creating expense:", error)
    throw error
  }
}

export async function updateExpense(id: string, updates: Partial<Expense>) {
  try {
    const updatedData = {
      ...updates,
      updated_at: new Date().toISOString(),
      sync_status: "pending" as const,
    }

    await db.gastos.update(id, updatedData)

    const expense = await db.gastos.get(id)
    if (expense) {
      await addToOutbox(id, "update", expense)
      eventBus.emit("expense:updated", id)
    }

    return expense
  } catch (error) {
    console.error("Error updating expense:", error)
    throw error
  }
}

export async function deleteExpense(id: string) {
  try {
    const expense = await db.gastos.get(id)
    if (expense) {
      await db.gastos.delete(id)
      await addToOutbox(id, "delete", expense)
      eventBus.emit("expense:deleted", id)
    }
  } catch (error) {
    console.error("Error deleting expense:", error)
    throw error
  }
}

export async function getExpenses(filters?: {
  fechaInicio?: string
  fechaFin?: string
  tipo?: string
  categoria?: string
  subcategoria?: string
  proveedor?: string
  texto?: string
  etiquetas?: string[]
}) {
  try {
    const query = db.gastos.orderBy("fecha").reverse()

    if (filters) {
      const expenses = await query.toArray()
      return expenses.filter((expense) => {
        if (filters.fechaInicio && expense.fecha < filters.fechaInicio) return false
        if (filters.fechaFin && expense.fecha > filters.fechaFin) return false
        if (filters.tipo && expense.tipo !== filters.tipo) return false
        if (filters.categoria && expense.categoria !== filters.categoria) return false
        if (filters.subcategoria && expense.subcategoria !== filters.subcategoria) return false
        if (filters.proveedor && !expense.proveedor.toLowerCase().includes(filters.proveedor.toLowerCase()))
          return false
        if (filters.texto) {
          const searchText = filters.texto.toLowerCase()
          return (
            expense.proveedor.toLowerCase().includes(searchText) ||
            expense.categoria.toLowerCase().includes(searchText) ||
            expense.subcategoria.toLowerCase().includes(searchText) ||
            expense.notas.toLowerCase().includes(searchText) ||
            expense.etiquetas.some((tag) => tag.toLowerCase().includes(searchText))
          )
        }
        if (filters.etiquetas && filters.etiquetas.length > 0) {
          const expenseTags = expense.etiquetas.map((tag) => tag.toLowerCase())
          return filters.etiquetas.every((filterTag) =>
            expenseTags.some((expenseTag) => expenseTag.includes(filterTag.toLowerCase())),
          )
        }
        return true
      })
    }

    return await query.toArray()
  } catch (error) {
    console.error("Error getting expenses:", error)
    return []
  }
}

// Category operations
export async function getCategories(): Promise<Category[]> {
  try {
    return await db.categorias.toArray()
  } catch (error) {
    console.error("Error getting categories:", error)
    return []
  }
}

export async function addCategory(category: Omit<Category, "id">) {
  try {
    const newCategory: Category = {
      ...category,
      id: uuidv4(),
    }
    await db.categorias.add(newCategory)
    return newCategory
  } catch (error) {
    console.error("Error adding category:", error)
    throw error
  }
}

export async function updateCategory(id: string, updates: Partial<Category>) {
  try {
    await db.categorias.update(id, updates)
    return await db.categorias.get(id)
  } catch (error) {
    console.error("Error updating category:", error)
    throw error
  }
}

export async function deleteCategory(id: string) {
  try {
    await db.categorias.delete(id)
  } catch (error) {
    console.error("Error deleting category:", error)
  }
}

// Settings operations
export async function getSettings(): Promise<Settings | null> {
  try {
    return (await db.settings.get("main")) || null
  } catch (error) {
    console.error("Error getting settings:", error)
    return null
  }
}

export async function updateSettings(updates: Partial<Settings>) {
  try {
    await db.settings.update("main", updates)
    return await db.settings.get("main")
  } catch (error) {
    console.error("Error updating settings:", error)
    throw error
  }
}

// Outbox operations
export async function addToOutbox(expenseId: string, action: "create" | "update" | "delete", data: Expense) {
  try {
    const outboxItem: OutboxItem = {
      id: uuidv4(),
      expense_id: expenseId,
      action,
      data,
      created_at: new Date().toISOString(),
      retries: 0,
    }
    await db.outbox.add(outboxItem)
  } catch (error) {
    console.error("Error adding to outbox:", error)
  }
}

export async function getOutboxItems(): Promise<OutboxItem[]> {
  try {
    return await db.outbox.orderBy("created_at").toArray()
  } catch (error) {
    console.error("Error getting outbox items:", error)
    return []
  }
}

export async function removeFromOutbox(id: string) {
  try {
    await db.outbox.delete(id)
  } catch (error) {
    console.error("Error removing from outbox:", error)
  }
}

export async function updateOutboxRetries(id: string, retries: number) {
  try {
    await db.outbox.update(id, { retries })
  } catch (error) {
    console.error("Error updating outbox retries:", error)
  }
}

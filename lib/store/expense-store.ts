import { create } from "zustand"
import type {
  Expense,
  Category,
  Settings,
  ExpenseTemplate,
  ProviderAlias,
  TicketSplit,
  Budget,
  BudgetStatus,
} from "@/lib/types"
import {
  createExpense,
  updateExpense,
  deleteExpense,
  getExpenses,
  getCategories,
  getSettings,
  updateSettings,
} from "@/lib/db/operations"
import {
  getExpenseTemplates,
  createExpenseTemplate,
  updateExpenseTemplate,
  deleteExpenseTemplate,
  getProviderAliases,
  createProviderAlias,
  updateProviderAlias,
  deleteProviderAlias,
  findProviderAlias,
} from "@/lib/db/template-operations"
import {
  getExpenseSplits,
  createExpenseSplits,
  deleteExpenseSplits,
  getMyPortionFromSplits,
} from "@/lib/db/split-operations"
import { getBudgets, createBudget, updateBudget, deleteBudget, getBudgetStatus } from "@/lib/db/budget-operations"

interface ExpenseStore {
  expenses: Expense[]
  categories: Category[]
  settings: Settings | null
  templates: ExpenseTemplate[]
  aliases: ProviderAlias[]
  budgets: Budget[]
  budgetStatuses: BudgetStatus[]
  loading: boolean

  // Actions
  loadExpenses: (filters?: any) => Promise<void>
  addExpense: (expense: Omit<Expense, "id" | "created_at" | "updated_at">) => Promise<void>
  editExpense: (id: string, updates: Partial<Expense>) => Promise<void>
  removeExpense: (id: string) => Promise<void>

  loadCategories: () => Promise<void>
  loadSettings: () => Promise<void>
  saveSettings: (updates: Partial<Settings>) => Promise<void>

  loadTemplates: () => Promise<void>
  addTemplate: (template: Omit<ExpenseTemplate, "id">) => Promise<void>
  editTemplate: (id: string, updates: Partial<ExpenseTemplate>) => Promise<void>
  removeTemplate: (id: string) => Promise<void>

  loadAliases: () => Promise<void>
  addAlias: (alias: Omit<ProviderAlias, "id">) => Promise<void>
  editAlias: (id: string, updates: Partial<ProviderAlias>) => Promise<void>
  removeAlias: (id: string) => Promise<void>
  findAlias: (providerText: string) => Promise<ProviderAlias | null>

  loadBudgets: () => Promise<void>
  addBudget: (budget: Omit<Budget, "id">) => Promise<void>
  editBudget: (id: string, updates: Partial<Budget>) => Promise<void>
  removeBudget: (id: string) => Promise<void>
  loadBudgetStatus: (periodo: string) => Promise<void>

  getExpenseSplits: (gastoId: string) => Promise<TicketSplit[]>
  saveExpenseSplits: (gastoId: string, splits: Omit<TicketSplit, "id" | "gasto_id">[]) => Promise<void>
  getMyPortion: (gastoId: string) => Promise<number>
}

export const useExpenseStore = create<ExpenseStore>((set, get) => ({
  expenses: [],
  categories: [],
  settings: null,
  templates: [],
  aliases: [],
  budgets: [],
  budgetStatuses: [],
  loading: false,

  loadExpenses: async (filters) => {
    set({ loading: true })
    try {
      const expenses = await getExpenses(filters)
      set({ expenses })
    } catch (error) {
      console.error("Error loading expenses:", error)
    } finally {
      set({ loading: false })
    }
  },

  addExpense: async (expenseData) => {
    try {
      await createExpense(expenseData)
      // Reload expenses to get updated list
      await get().loadExpenses()
    } catch (error) {
      console.error("Error adding expense:", error)
      throw error
    }
  },

  editExpense: async (id, updates) => {
    try {
      await updateExpense(id, updates)
      await get().loadExpenses()
    } catch (error) {
      console.error("Error editing expense:", error)
      throw error
    }
  },

  removeExpense: async (id) => {
    try {
      await deleteExpense(id)
      await get().loadExpenses()
    } catch (error) {
      console.error("Error removing expense:", error)
      throw error
    }
  },

  loadCategories: async () => {
    try {
      const categories = await getCategories()
      set({ categories })
    } catch (error) {
      console.error("Error loading categories:", error)
    }
  },

  loadSettings: async () => {
    try {
      const settings = await getSettings()
      set({ settings })
    } catch (error) {
      console.error("Error loading settings:", error)
    }
  },

  saveSettings: async (updates) => {
    try {
      const settings = await updateSettings(updates)
      set({ settings })
    } catch (error) {
      console.error("Error saving settings:", error)
      throw error
    }
  },

  loadTemplates: async () => {
    try {
      const templates = await getExpenseTemplates()
      set({ templates })
    } catch (error) {
      console.error("Error loading templates:", error)
    }
  },

  addTemplate: async (templateData) => {
    try {
      await createExpenseTemplate(templateData)
      await get().loadTemplates()
    } catch (error) {
      console.error("Error adding template:", error)
      throw error
    }
  },

  editTemplate: async (id, updates) => {
    try {
      await updateExpenseTemplate(id, updates)
      await get().loadTemplates()
    } catch (error) {
      console.error("Error editing template:", error)
      throw error
    }
  },

  removeTemplate: async (id) => {
    try {
      await deleteExpenseTemplate(id)
      await get().loadTemplates()
    } catch (error) {
      console.error("Error removing template:", error)
      throw error
    }
  },

  loadAliases: async () => {
    try {
      const aliases = await getProviderAliases()
      set({ aliases })
    } catch (error) {
      console.error("Error loading aliases:", error)
    }
  },

  addAlias: async (aliasData) => {
    try {
      await createProviderAlias(aliasData)
      await get().loadAliases()
    } catch (error) {
      console.error("Error adding alias:", error)
      throw error
    }
  },

  editAlias: async (id, updates) => {
    try {
      await updateProviderAlias(id, updates)
      await get().loadAliases()
    } catch (error) {
      console.error("Error editing alias:", error)
      throw error
    }
  },

  removeAlias: async (id) => {
    try {
      await deleteProviderAlias(id)
      await get().loadAliases()
    } catch (error) {
      console.error("Error removing alias:", error)
      throw error
    }
  },

  findAlias: async (providerText) => {
    try {
      return await findProviderAlias(providerText)
    } catch (error) {
      console.error("Error finding alias:", error)
      return null
    }
  },

  loadBudgets: async () => {
    try {
      const budgets = await getBudgets()
      set({ budgets })
    } catch (error) {
      console.error("Error loading budgets:", error)
    }
  },

  addBudget: async (budgetData) => {
    try {
      await createBudget(budgetData)
      await get().loadBudgets()
    } catch (error) {
      console.error("Error adding budget:", error)
      throw error
    }
  },

  editBudget: async (id, updates) => {
    try {
      await updateBudget(id, updates)
      await get().loadBudgets()
    } catch (error) {
      console.error("Error editing budget:", error)
      throw error
    }
  },

  removeBudget: async (id) => {
    try {
      await deleteBudget(id)
      await get().loadBudgets()
    } catch (error) {
      console.error("Error removing budget:", error)
      throw error
    }
  },

  loadBudgetStatus: async (periodo) => {
    try {
      const budgetStatuses = await getBudgetStatus(periodo)
      set({ budgetStatuses })
    } catch (error) {
      console.error("Error loading budget status:", error)
    }
  },

  getExpenseSplits: async (gastoId) => {
    try {
      return await getExpenseSplits(gastoId)
    } catch (error) {
      console.error("Error getting expense splits:", error)
      return []
    }
  },

  saveExpenseSplits: async (gastoId, splits) => {
    try {
      // Delete existing splits first
      await deleteExpenseSplits(gastoId)

      // Create new splits
      const splitsWithGastoId = splits.map((split) => ({
        ...split,
        gasto_id: gastoId,
      }))

      await createExpenseSplits(splitsWithGastoId)
    } catch (error) {
      console.error("Error saving expense splits:", error)
      throw error
    }
  },

  getMyPortion: async (gastoId) => {
    try {
      return await getMyPortionFromSplits(gastoId)
    } catch (error) {
      console.error("Error getting my portion:", error)
      return 0
    }
  },
}))

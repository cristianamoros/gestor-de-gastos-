import { db } from "./dexie"
import type { ExpenseTemplate, ProviderAlias } from "@/lib/types"
import { v4 as uuidv4 } from "uuid"

// Template operations
export async function getExpenseTemplates(): Promise<ExpenseTemplate[]> {
  return await db.plantillas_gasto.orderBy("nombre").toArray()
}

export async function createExpenseTemplate(templateData: Omit<ExpenseTemplate, "id">): Promise<ExpenseTemplate> {
  const template: ExpenseTemplate = {
    id: uuidv4(),
    ...templateData,
  }

  await db.plantillas_gasto.add(template)
  return template
}

export async function updateExpenseTemplate(id: string, updates: Partial<ExpenseTemplate>): Promise<void> {
  await db.plantillas_gasto.update(id, updates)
}

export async function deleteExpenseTemplate(id: string): Promise<void> {
  await db.plantillas_gasto.delete(id)
}

// Provider alias operations
export async function getProviderAliases(): Promise<ProviderAlias[]> {
  return await db.alias_proveedor.orderBy("texto").toArray()
}

export async function createProviderAlias(aliasData: Omit<ProviderAlias, "id">): Promise<ProviderAlias> {
  const alias: ProviderAlias = {
    id: uuidv4(),
    ...aliasData,
  }

  await db.alias_proveedor.add(alias)
  return alias
}

export async function updateProviderAlias(id: string, updates: Partial<ProviderAlias>): Promise<void> {
  await db.alias_proveedor.update(id, updates)
}

export async function deleteProviderAlias(id: string): Promise<void> {
  await db.alias_proveedor.delete(id)
}

export async function findProviderAlias(providerText: string): Promise<ProviderAlias | null> {
  const aliases = await db.alias_proveedor.toArray()
  const normalizedProvider = providerText.toLowerCase().trim()

  return aliases.find((alias) => normalizedProvider.includes(alias.texto.toLowerCase())) || null
}

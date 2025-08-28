import Dexie, { type EntityTable } from "dexie"
import type {
  Expense,
  Category,
  Settings,
  OutboxItem,
  ProviderAlias,
  ExpenseTemplate,
  Budget,
  TicketSplit,
} from "@/lib/types"

class ExpenseDatabase extends Dexie {
  gastos!: EntityTable<Expense, "id">
  categorias!: EntityTable<Category, "id">
  settings!: EntityTable<Settings, "id">
  outbox!: EntityTable<OutboxItem, "id">
  alias_proveedor!: EntityTable<ProviderAlias, "id">
  plantillas_gasto!: EntityTable<ExpenseTemplate, "id">
  presupuestos!: EntityTable<Budget, "id">
  ticket_splits!: EntityTable<TicketSplit, "id">

  constructor() {
    super("ExpenseTrackerDB")

    this.version(2).stores({
      gastos: "id, fecha, tipo, categoria, subcategoria, proveedor, total, sync_status, created_at",
      categorias: "id, categoria, usuario",
      settings: "id",
      outbox: "id, expense_id, action, created_at",
      alias_proveedor: "id, texto, categoria, subcategoria, usuario",
      plantillas_gasto: "id, nombre, categoria, subcategoria, usuario",
      presupuestos: "id, periodo, categoria, subcategoria, usuario",
      ticket_splits: "id, gasto_id, participante, es_mi_parte",
    })

    this.version(3).stores({
      gastos: "id, fecha, tipo, categoria, subcategoria, proveedor, total, sync_status, created_at, origen, ocr_text",
      categorias: "id, categoria, usuario",
      settings: "id",
      outbox: "id, expense_id, action, created_at",
      alias_proveedor: "id, texto, categoria, subcategoria, usuario",
      plantillas_gasto: "id, nombre, categoria, subcategoria, usuario",
      presupuestos: "id, periodo, categoria, subcategoria, usuario",
      ticket_splits: "id, gasto_id, participante, es_mi_parte",
    })

    this.version(4).stores({
      gastos: "id, fecha, tipo, categoria, subcategoria, proveedor, total, sync_status, created_at, origen, ocr_text",
      categorias: "id, categoria, usuario",
      settings: "id",
      outbox: "id, created_at, attempts",
      alias_proveedor: "id, texto, categoria, subcategoria, usuario",
      plantillas_gasto: "id, nombre, categoria, subcategoria, usuario",
      presupuestos: "id, periodo, categoria, subcategoria, usuario",
      ticket_splits: "id, gasto_id, participante, es_mi_parte",
    })

    this.version(3).upgrade((tx) => {
      console.log("Upgrading database to version 3 with OCR fields")
    })

    this.version(4).upgrade((tx) => {
      console.log("Upgrading database to version 4 with photo upload support")
    })
  }
}

export const db = new ExpenseDatabase()

// Initialize default data
export async function initializeDatabase() {
  try {
    // Check if settings exist
    const existingSettings = await db.settings.toArray()

    if (existingSettings.length === 0) {
      const defaultCategories: Category[] = [
        {
          id: "cat-1",
          categoria: "Alimentación",
          subcategorias: ["Supermercado", "Restaurantes", "Comida rápida", "Café"],
          usuario: "default",
          updated_at: new Date().toISOString(),
        },
        {
          id: "cat-2",
          categoria: "Transporte",
          subcategorias: ["Gasolina", "Transporte público", "Taxi/Uber", "Mantenimiento"],
          usuario: "default",
          updated_at: new Date().toISOString(),
        },
        {
          id: "cat-3",
          categoria: "Servicios",
          subcategorias: ["Electricidad", "Agua", "Internet", "Teléfono", "Gas"],
          usuario: "default",
          updated_at: new Date().toISOString(),
        },
        {
          id: "cat-4",
          categoria: "Entretenimiento",
          subcategorias: ["Cine", "Streaming", "Deportes", "Libros"],
          usuario: "default",
          updated_at: new Date().toISOString(),
        },
        {
          id: "cat-5",
          categoria: "Salud",
          subcategorias: ["Médico", "Medicinas", "Dentista", "Seguro médico"],
          usuario: "default",
          updated_at: new Date().toISOString(),
        },
        {
          id: "cat-6",
          categoria: "Oficina",
          subcategorias: ["Material de oficina", "Software", "Equipos", "Servicios"],
          usuario: "default",
          updated_at: new Date().toISOString(),
        },
      ]

      await db.categorias.bulkAdd(defaultCategories)

      await db.settings.add({
        id: "main",
        usuario: "default",
        categories: defaultCategories,
      })

      const defaultTemplates: ExpenseTemplate[] = [
        {
          id: "template-1",
          nombre: "Gasolina",
          categoria: "Transporte",
          subcategoria: "Gasolina",
          metodo_pago: "Tarjeta",
          etiquetas: ["combustible"],
          moneda: "MXN",
          tipo_default: "personal",
          usuario: "default",
        },
        {
          id: "template-2",
          nombre: "Comida de trabajo",
          categoria: "Alimentación",
          subcategoria: "Restaurantes",
          metodo_pago: "Efectivo",
          etiquetas: ["trabajo", "comida"],
          moneda: "MXN",
          tipo_default: "empresarial",
          usuario: "default",
        },
      ]

      await db.plantillas_gasto.bulkAdd(defaultTemplates)

      const defaultAliases: ProviderAlias[] = [
        {
          id: "alias-1",
          texto: "oxxo",
          categoria: "Alimentación",
          subcategoria: "Comida rápida",
          usuario: "default",
        },
        {
          id: "alias-2",
          texto: "pemex",
          categoria: "Transporte",
          subcategoria: "Gasolina",
          usuario: "default",
        },
      ]

      await db.alias_proveedor.bulkAdd(defaultAliases)
    }
  } catch (error) {
    console.error("Error initializing database:", error)
  }
}

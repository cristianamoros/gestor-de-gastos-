export type Currency = "MXN" | "USD" | "EUR"
export type ExpenseType = "personal" | "empresarial"
export type ExpenseOrigin = "manual" | "ticket"
export type SyncStatus = "pending" | "synced" | "error"

export interface Expense {
  id: string
  origen: ExpenseOrigin
  fecha: string // ISO date string
  tipo: ExpenseType
  categoria: string
  subcategoria: string
  proveedor: string
  moneda: Currency
  total: number
  metodo_pago: string
  etiquetas: string[]
  notas: string
  url_imagen?: string
  url_imagen_local?: string // Added for local blob URLs from OCR
  url_pdf?: string
  url_xml?: string
  ocr_text?: string // Added OCR extracted text
  ocr_conf?: number // Added OCR confidence score (0-1)
  ocr_version?: string // Added OCR engine version
  created_at: string
  updated_at: string
  sync_status?: SyncStatus
}

export interface Category {
  id: string
  categoria: string
  subcategorias: string[]
  usuario: string
  updated_at: string
}

export interface Settings {
  id: string
  usuario: string
  categories: Category[]
}

export interface OutboxItem {
  id: string
  expense_id: string
  action: "create" | "update" | "delete"
  data: Expense
  created_at: string
  retries: number
}

export interface ProviderAlias {
  id: string
  texto: string
  categoria: string
  subcategoria: string
  usuario: string
}

export interface ExpenseTemplate {
  id: string
  nombre: string
  categoria: string
  subcategoria: string
  metodo_pago: string
  etiquetas: string[]
  moneda: Currency
  tipo_default: ExpenseType
  usuario: string
}

export interface Budget {
  id: string
  periodo: string // YYYY-MM format
  categoria: string
  subcategoria?: string
  monto_max: number
  usuario: string
}

export interface TicketSplit {
  id: string
  gasto_id: string
  participante: string
  porcentaje: number
  monto: number
  es_mi_parte: boolean
  reembolsable: boolean
}

export interface BudgetStatus {
  categoria: string
  subcategoria?: string
  monto_max: number
  consumido: number
  porcentaje: number
  estado: "normal" | "warning" | "exceeded"
}

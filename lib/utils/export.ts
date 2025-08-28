import type { Expense } from "@/lib/types"
import { db } from "@/lib/db/dexie"

export async function exportExpensesToCSV(expenses: Expense[]): Promise<void> {
  const headers = [
    "ID",
    "Origen",
    "Fecha",
    "Tipo",
    "Categoría",
    "Subcategoría",
    "Proveedor",
    "Moneda",
    "Total",
    "Mi Parte",
    "Método de Pago",
    "Etiquetas",
    "Notas",
    "URL Imagen",
    "URL PDF",
    "URL XML",
    "Fecha Creación",
    "Fecha Actualización",
    "Estado Sync",
    "Tiene Split",
    "Es Reembolsable",
  ]

  const csvRows = await Promise.all(
    expenses.map(async (expense) => {
      // Get split information
      const splits = await db.ticket_splits.where("gasto_id").equals(expense.id).toArray()
      const myPortion = splits.find((split) => split.es_mi_parte)
      const hasReimbursable = splits.some((split) => split.reembolsable)
      const miParte = myPortion ? myPortion.monto : expense.total

      return [
        expense.id,
        expense.origen,
        expense.fecha,
        expense.tipo,
        expense.categoria,
        expense.subcategoria,
        expense.proveedor,
        expense.moneda,
        expense.total.toString(),
        miParte.toString(),
        expense.metodo_pago,
        expense.etiquetas.join("; "),
        expense.notas.replace(/"/g, '""'), // Escape quotes
        expense.url_imagen || "",
        expense.url_pdf || "",
        expense.url_xml || "",
        expense.created_at,
        expense.updated_at,
        expense.sync_status || "local",
        splits.length > 0 ? "Sí" : "No",
        hasReimbursable ? "Sí" : "No",
      ]
    }),
  )

  // Combine headers and rows
  const csvContent = [headers, ...csvRows]
    .map((row) => row.map((field) => `"${String(field).replace(/"/g, '""')}"`).join(","))
    .join("\n")

  // Add BOM for proper UTF-8 encoding in Excel
  const BOM = "\uFEFF"
  const csvWithBOM = BOM + csvContent

  // Create and download file
  const blob = new Blob([csvWithBOM], { type: "text/csv;charset=utf-8;" })
  const link = document.createElement("a")
  const url = URL.createObjectURL(blob)

  link.setAttribute("href", url)
  link.setAttribute("download", `gastos_${new Date().toISOString().split("T")[0]}.csv`)
  link.style.visibility = "hidden"

  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  // Clean up
  URL.revokeObjectURL(url)
}

export async function exportExpensesToJSON(expenses: Expense[]): Promise<void> {
  const enhancedExpenses = await Promise.all(
    expenses.map(async (expense) => {
      const splits = await db.ticket_splits.where("gasto_id").equals(expense.id).toArray()
      return {
        ...expense,
        splits: splits.length > 0 ? splits : undefined,
      }
    }),
  )

  const jsonContent = JSON.stringify(enhancedExpenses, null, 2)

  const blob = new Blob([jsonContent], { type: "application/json;charset=utf-8;" })
  const link = document.createElement("a")
  const url = URL.createObjectURL(blob)

  link.setAttribute("href", url)
  link.setAttribute("download", `gastos_${new Date().toISOString().split("T")[0]}.json`)
  link.style.visibility = "hidden"

  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  URL.revokeObjectURL(url)
}

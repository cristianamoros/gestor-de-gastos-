"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, Download, FileJson } from "lucide-react"
import { useExpenseStore } from "@/lib/store/expense-store"
import { exportExpensesToCSV, exportExpensesToJSON } from "@/lib/utils/export"
import Link from "next/link"

export default function ExportarPage() {
  const { expenses, loadExpenses } = useExpenseStore()
  const [isExporting, setIsExporting] = React.useState(false)

  React.useEffect(() => {
    loadExpenses()
  }, [loadExpenses])

  const handleExportCSV = async () => {
    setIsExporting(true)
    try {
      exportExpensesToCSV(expenses)
    } catch (error) {
      console.error("Error exporting CSV:", error)
    } finally {
      setIsExporting(false)
    }
  }

  const handleExportJSON = async () => {
    setIsExporting(true)
    try {
      exportExpensesToJSON(expenses)
    } catch (error) {
      console.error("Error exporting JSON:", error)
    } finally {
      setIsExporting(false)
    }
  }

  const totalAmount = expenses.reduce((sum, expense) => sum + expense.total, 0)
  const syncedCount = expenses.filter((e) => e.sync_status === "synced").length
  const pendingCount = expenses.filter((e) => e.sync_status === "pending").length

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-md mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <h1 className="text-2xl font-bold">Exportar Datos</h1>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Resumen de Datos</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Total de Gastos</p>
                <p className="text-2xl font-bold">{expenses.length}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Monto Total</p>
                <p className="text-2xl font-bold">
                  {new Intl.NumberFormat("es-MX", {
                    style: "currency",
                    currency: "MXN",
                  }).format(totalAmount)}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Tipos de Gasto</p>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>Personal: {expenses.filter((e) => e.tipo === "personal").length}</div>
                <div>Empresarial: {expenses.filter((e) => e.tipo === "empresarial").length}</div>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Estado de Sincronización</p>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>Sincronizados: {syncedCount}</div>
                <div>Pendientes: {pendingCount}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Exportar a CSV</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Descarga todos tus gastos en formato CSV para usar en Excel u otras aplicaciones.
              </p>
              <Button onClick={handleExportCSV} disabled={isExporting || expenses.length === 0} className="w-full">
                <Download className="h-4 w-4 mr-2" />
                {isExporting ? "Exportando..." : "Descargar CSV"}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Exportar a JSON</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Descarga todos tus gastos en formato JSON para respaldo completo o migración.
              </p>
              <Button
                onClick={handleExportJSON}
                disabled={isExporting || expenses.length === 0}
                variant="outline"
                className="w-full bg-transparent"
              >
                <FileJson className="h-4 w-4 mr-2" />
                {isExporting ? "Exportando..." : "Descargar JSON"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

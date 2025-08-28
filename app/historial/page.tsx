"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ExpenseTable } from "@/components/expense-table"
import { ExpenseFilters } from "@/components/expense-filters"
import { ExpenseForm } from "@/components/expense-form"
import { SyncStatus } from "@/components/sync-status"
import { BudgetAlerts } from "@/components/budget-alerts"
import { ArrowLeft, Plus, Users } from "lucide-react"
import { useExpenseStore } from "@/lib/store/expense-store"
import type { Expense, TicketSplit } from "@/lib/types"
import Link from "next/link"

export default function HistorialPage() {
  const { expenses, loadExpenses, editExpense, removeExpense, getExpenseSplits, getMyPortion } = useExpenseStore()
  const [selectedExpense, setSelectedExpense] = React.useState<Expense | null>(null)
  const [expenseSplits, setExpenseSplits] = React.useState<TicketSplit[]>([])
  const [myPortion, setMyPortion] = React.useState<number>(0)
  const [viewMode, setViewMode] = React.useState<"list" | "edit" | "view">("list")
  const [filters, setFilters] = React.useState({})

  React.useEffect(() => {
    loadExpenses(filters)
  }, [loadExpenses, filters])

  React.useEffect(() => {
    if (selectedExpense && viewMode === "view") {
      const loadSplits = async () => {
        const splits = await getExpenseSplits(selectedExpense.id)
        const portion = await getMyPortion(selectedExpense.id)
        setExpenseSplits(splits)
        setMyPortion(portion)
      }
      loadSplits()
    }
  }, [selectedExpense, viewMode, getExpenseSplits, getMyPortion])

  const handleEdit = (expense: Expense) => {
    setSelectedExpense(expense)
    setViewMode("edit")
  }

  const handleView = (expense: Expense) => {
    setSelectedExpense(expense)
    setViewMode("view")
  }

  const handleDelete = async (expense: Expense) => {
    if (confirm("¿Estás seguro de que quieres eliminar este gasto?")) {
      await removeExpense(expense.id)
    }
  }

  const handleEditSubmit = async (data: any) => {
    if (selectedExpense) {
      await editExpense(selectedExpense.id, data)
      setViewMode("list")
      setSelectedExpense(null)
    }
  }

  const handleCancel = () => {
    setViewMode("list")
    setSelectedExpense(null)
    setExpenseSplits([])
    setMyPortion(0)
  }

  if (viewMode === "edit" && selectedExpense) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-md mx-auto">
          <div className="flex items-center gap-4 mb-6">
            <Button variant="ghost" size="sm" onClick={handleCancel}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <h1 className="text-2xl font-bold">Editar Gasto</h1>
          </div>
          <ExpenseForm expense={selectedExpense} onSubmit={handleEditSubmit} onCancel={handleCancel} />
        </div>
      </div>
    )
  }

  if (viewMode === "view" && selectedExpense) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-md mx-auto">
          <div className="flex items-center gap-4 mb-6">
            <Button variant="ghost" size="sm" onClick={handleCancel}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <h1 className="text-2xl font-bold">Detalle del Gasto</h1>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                {selectedExpense.proveedor}
                {expenseSplits.length > 0 && (
                  <Badge variant="outline">
                    <Users className="h-3 w-3 mr-1" />
                    Split
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Fecha</p>
                  <p className="font-medium">{new Date(selectedExpense.fecha).toLocaleDateString("es-MX")}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Tipo</p>
                  <Badge variant={selectedExpense.tipo === "empresarial" ? "default" : "secondary"}>
                    {selectedExpense.tipo}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Categoría</p>
                  <p className="font-medium">{selectedExpense.categoria}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Subcategoría</p>
                  <p className="font-medium">{selectedExpense.subcategoria}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total</p>
                  <p className="font-medium font-mono">
                    {new Intl.NumberFormat("es-MX", {
                      style: "currency",
                      currency: selectedExpense.moneda,
                    }).format(selectedExpense.total)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Método de Pago</p>
                  <p className="font-medium">{selectedExpense.metodo_pago}</p>
                </div>
              </div>

              {myPortion > 0 && (
                <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <p className="text-sm text-blue-600 font-medium">Mi parte del gasto</p>
                  <p className="text-lg font-bold text-blue-700">
                    {new Intl.NumberFormat("es-MX", {
                      style: "currency",
                      currency: selectedExpense.moneda,
                    }).format(myPortion)}
                  </p>
                </div>
              )}

              {expenseSplits.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">División del gasto</p>
                  <div className="space-y-2">
                    {expenseSplits.map((split) => (
                      <div key={split.id} className="flex items-center justify-between p-2 bg-muted rounded">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{split.participante}</span>
                          {split.es_mi_parte && (
                            <Badge variant="secondary" className="text-xs">
                              Yo
                            </Badge>
                          )}
                          {split.reembolsable && (
                            <Badge variant="outline" className="text-xs">
                              Reembolsable
                            </Badge>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="font-mono text-sm">
                            {new Intl.NumberFormat("es-MX", {
                              style: "currency",
                              currency: selectedExpense.moneda,
                            }).format(split.monto)}
                          </p>
                          <p className="text-xs text-muted-foreground">{split.porcentaje.toFixed(1)}%</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedExpense.etiquetas.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Etiquetas</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedExpense.etiquetas.map((tag, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {selectedExpense.notas && (
                <div>
                  <p className="text-sm text-muted-foreground">Notas</p>
                  <p className="text-sm">{selectedExpense.notas}</p>
                </div>
              )}

              {selectedExpense.url_imagen && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Imagen</p>
                  <img
                    src={selectedExpense.url_imagen || "/placeholder.svg"}
                    alt="Ticket"
                    className="w-full max-w-sm rounded-md border"
                  />
                </div>
              )}

              <div className="flex gap-2 pt-4">
                <Button onClick={() => setViewMode("edit")} className="flex-1">
                  Editar
                </Button>
                <Button variant="outline" onClick={handleCancel} className="flex-1 bg-transparent">
                  Cerrar
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <h1 className="text-2xl font-bold">Historial de Gastos</h1>
          </div>
          <div className="flex items-center gap-4">
            <SyncStatus />
            <Link href="/nuevo">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Nuevo
              </Button>
            </Link>
          </div>
        </div>

        <BudgetAlerts />

        <ExpenseFilters onFiltersChange={setFilters} />

        <ExpenseTable expenses={expenses} onView={handleView} onEdit={handleEdit} onDelete={handleDelete} />
      </div>
    </div>
  )
}

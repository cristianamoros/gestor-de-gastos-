"use client"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Eye, Edit, Trash2, Users } from "lucide-react"
import { useExpenseStore } from "@/lib/store/expense-store"
import type { Expense } from "@/lib/types"
import * as React from "react"

interface ExpenseTableProps {
  expenses: Expense[]
  onView: (expense: Expense) => void
  onEdit: (expense: Expense) => void
  onDelete: (expense: Expense) => void
}

export function ExpenseTable({ expenses, onView, onEdit, onDelete }: ExpenseTableProps) {
  const { getMyPortion } = useExpenseStore()
  const [expensePortions, setExpensePortions] = React.useState<Record<string, number>>({})

  React.useEffect(() => {
    const loadPortions = async () => {
      const portions: Record<string, number> = {}
      for (const expense of expenses) {
        const portion = await getMyPortion(expense.id)
        if (portion > 0) {
          portions[expense.id] = portion
        }
      }
      setExpensePortions(portions)
    }
    loadPortions()
  }, [expenses, getMyPortion])

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency: currency,
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("es-MX")
  }

  const getSyncStatusBadge = (status?: string) => {
    switch (status) {
      case "synced":
        return <Badge variant="secondary">Subido</Badge>
      case "pending":
        return <Badge variant="outline">Pendiente</Badge>
      case "error":
        return <Badge variant="destructive">Error</Badge>
      default:
        return <Badge variant="outline">Local</Badge>
    }
  }

  const totalAmount = expenses.reduce((sum, expense) => {
    const portion = expensePortions[expense.id]
    return sum + (portion > 0 ? portion : expense.total)
  }, 0)

  const myPortionTotal = expenses.reduce((sum, expense) => {
    const portion = expensePortions[expense.id]
    return sum + (portion || 0)
  }, 0)

  if (expenses.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <p>No hay gastos registrados</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center p-4 bg-muted/50 rounded-lg">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">Total filtrado</p>
          <p className="text-lg font-semibold">{formatCurrency(totalAmount, "MXN")}</p>
        </div>
        {myPortionTotal > 0 && (
          <div className="space-y-1 text-right">
            <p className="text-sm text-muted-foreground">Mi parte (splits)</p>
            <p className="text-lg font-semibold text-blue-600">{formatCurrency(myPortionTotal, "MXN")}</p>
          </div>
        )}
        <div className="space-y-1 text-right">
          <p className="text-sm text-muted-foreground">Gastos</p>
          <p className="text-lg font-semibold">{expenses.length}</p>
        </div>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fecha</TableHead>
              <TableHead>Proveedor</TableHead>
              <TableHead>Categoría</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="w-[120px]">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {expenses.map((expense) => {
              const hasSplit = expensePortions[expense.id] > 0
              const myPortion = expensePortions[expense.id]

              return (
                <TableRow key={expense.id}>
                  <TableCell>{formatDate(expense.fecha)}</TableCell>
                  <TableCell className="font-medium">
                    <div className="space-y-1">
                      <div>{expense.proveedor}</div>
                      {expense.etiquetas && expense.etiquetas.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {expense.etiquetas.slice(0, 3).map((tag) => (
                            <Badge key={tag} variant="outline" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                          {expense.etiquetas.length > 3 && (
                            <Badge variant="outline" className="text-xs">
                              +{expense.etiquetas.length - 3}
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <div className="text-sm">{expense.categoria}</div>
                      <div className="text-xs text-muted-foreground">{expense.subcategoria}</div>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono">
                    <div className="space-y-1">
                      <div>{formatCurrency(expense.total, expense.moneda)}</div>
                      {hasSplit && (
                        <div className="text-xs text-blue-600">
                          Mi parte: {formatCurrency(myPortion, expense.moneda)}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <Badge variant={expense.tipo === "empresarial" ? "default" : "secondary"}>{expense.tipo}</Badge>
                      {hasSplit && (
                        <Badge variant="outline" className="text-xs">
                          <Users className="h-3 w-3 mr-1" />
                          Split
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{getSyncStatusBadge(expense.sync_status)}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => onView(expense)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => onEdit(expense)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => onDelete(expense)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

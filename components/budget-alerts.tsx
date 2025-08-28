"use client"

import * as React from "react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { useExpenseStore } from "@/lib/store/expense-store"

export function BudgetAlerts() {
  const { budgetStatuses, loadBudgetStatus } = useExpenseStore()

  React.useEffect(() => {
    const now = new Date()
    const currentPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
    loadBudgetStatus(currentPeriod)
  }, [loadBudgetStatus])

  const warningBudgets = budgetStatuses.filter((status) => status.estado === "warning")
  const exceededBudgets = budgetStatuses.filter((status) => status.estado === "exceeded")

  if (warningBudgets.length === 0 && exceededBudgets.length === 0) {
    return null
  }

  return (
    <div className="space-y-2">
      {exceededBudgets.map((status, index) => (
        <Alert key={`exceeded-${index}`} variant="destructive">
          <AlertDescription className="flex items-center justify-between">
            <span>
              <strong>{status.categoria}</strong>
              {status.subcategoria && ` → ${status.subcategoria}`} ha excedido el presupuesto
            </span>
            <Badge variant="destructive">{status.porcentaje.toFixed(1)}%</Badge>
          </AlertDescription>
        </Alert>
      ))}

      {warningBudgets.map((status, index) => (
        <Alert key={`warning-${index}`}>
          <AlertDescription className="flex items-center justify-between">
            <span>
              <strong>{status.categoria}</strong>
              {status.subcategoria && ` → ${status.subcategoria}`} cerca del límite
            </span>
            <Badge variant="secondary">{status.porcentaje.toFixed(1)}%</Badge>
          </AlertDescription>
        </Alert>
      ))}
    </div>
  )
}

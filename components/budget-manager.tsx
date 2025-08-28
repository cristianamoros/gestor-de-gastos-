"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectItem } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { useExpenseStore } from "@/lib/store/expense-store"
import type { Budget } from "@/lib/types"

interface BudgetManagerProps {
  onClose: () => void
}

export function BudgetManager({ onClose }: BudgetManagerProps) {
  const { categories, budgets, budgetStatuses, loadBudgets, addBudget, editBudget, removeBudget, loadBudgetStatus } =
    useExpenseStore()
  const [showForm, setShowForm] = React.useState(false)
  const [editingBudget, setEditingBudget] = React.useState<Budget | null>(null)
  const [selectedPeriod, setSelectedPeriod] = React.useState(() => {
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, "0")
    return `${year}-${month}`
  })

  const [formData, setFormData] = React.useState({
    periodo: selectedPeriod,
    categoria: "",
    subcategoria: "",
    monto_max: "",
  })

  React.useEffect(() => {
    loadBudgets()
    loadBudgetStatus(selectedPeriod)
  }, [loadBudgets, loadBudgetStatus, selectedPeriod])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const budgetData = {
      periodo: formData.periodo,
      categoria: formData.categoria,
      subcategoria: formData.subcategoria || undefined,
      monto_max: Number.parseFloat(formData.monto_max),
      usuario: "default",
    }

    try {
      if (editingBudget) {
        await editBudget(editingBudget.id, budgetData)
      } else {
        await addBudget(budgetData)
      }

      setFormData({
        periodo: selectedPeriod,
        categoria: "",
        subcategoria: "",
        monto_max: "",
      })
      setShowForm(false)
      setEditingBudget(null)
      loadBudgetStatus(selectedPeriod)
    } catch (error) {
      console.error("Error saving budget:", error)
    }
  }

  const handleEdit = (budget: Budget) => {
    setEditingBudget(budget)
    setFormData({
      periodo: budget.periodo,
      categoria: budget.categoria,
      subcategoria: budget.subcategoria || "",
      monto_max: budget.monto_max.toString(),
    })
    setShowForm(true)
  }

  const handleDelete = async (id: string) => {
    if (confirm("¿Estás seguro de eliminar este presupuesto?")) {
      try {
        await removeBudget(id)
        loadBudgetStatus(selectedPeriod)
      } catch (error) {
        console.error("Error deleting budget:", error)
      }
    }
  }

  const selectedCategory = categories.find((cat) => cat.categoria === formData.categoria)
  const currentBudgets = budgets.filter((budget) => budget.periodo === selectedPeriod)

  const generatePeriodOptions = () => {
    const options = []
    const now = new Date()

    for (let i = -6; i <= 6; i++) {
      const date = new Date(now.getFullYear(), now.getMonth() + i, 1)
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, "0")
      const periodo = `${year}-${month}`
      const label = date.toLocaleDateString("es-ES", { year: "numeric", month: "long" })
      options.push({ value: periodo, label })
    }

    return options
  }

  if (showForm) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            {editingBudget ? "Editar Presupuesto" : "Nuevo Presupuesto"}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setShowForm(false)
                setEditingBudget(null)
              }}
            >
              ✕
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="periodo">Período</Label>
              <Select
                value={formData.periodo}
                onValueChange={(value) => setFormData((prev) => ({ ...prev, periodo: value }))}
              >
                {generatePeriodOptions().map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="categoria">Categoría</Label>
              <Select
                value={formData.categoria}
                onValueChange={(value) => setFormData((prev) => ({ ...prev, categoria: value, subcategoria: "" }))}
              >
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.categoria}>
                    {category.categoria}
                  </SelectItem>
                ))}
              </Select>
            </div>

            {selectedCategory && (
              <div className="space-y-2">
                <Label htmlFor="subcategoria">Subcategoría (opcional)</Label>
                <Select
                  value={formData.subcategoria}
                  onValueChange={(value) => setFormData((prev) => ({ ...prev, subcategoria: value }))}
                >
                  <SelectItem value="all">Toda la categoría</SelectItem>
                  {selectedCategory.subcategorias.map((sub) => (
                    <SelectItem key={sub} value={sub}>
                      {sub}
                    </SelectItem>
                  ))}
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="monto_max">Monto Máximo</Label>
              <Input
                id="monto_max"
                type="number"
                step="0.01"
                value={formData.monto_max}
                onChange={(e) => setFormData((prev) => ({ ...prev, monto_max: e.target.value }))}
                placeholder="0.00"
                required
              />
            </div>

            <div className="flex gap-2 pt-4">
              <Button type="submit" className="flex-1">
                {editingBudget ? "Actualizar" : "Crear"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowForm(false)
                  setEditingBudget(null)
                }}
                className="flex-1"
              >
                Cancelar
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          Presupuestos
          <Button variant="ghost" size="sm" onClick={onClose}>
            ✕
          </Button>
        </CardTitle>
        <div className="flex items-center gap-4">
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            {generatePeriodOptions().map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </Select>
          <Button onClick={() => setShowForm(true)}>+ Nuevo</Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {budgetStatuses.length === 0 && currentBudgets.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">No hay presupuestos para este período</p>
        ) : (
          <div className="space-y-4">
            {budgetStatuses.map((status, index) => {
              const budget = currentBudgets.find(
                (b) => b.categoria === status.categoria && b.subcategoria === status.subcategoria,
              )

              return (
                <div key={index} className="p-4 border rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <h4 className="font-medium">
                        {status.categoria}
                        {status.subcategoria && ` → ${status.subcategoria}`}
                      </h4>
                      <p className="text-sm text-muted-foreground">
                        ${status.consumido.toFixed(2)} de ${status.monto_max.toFixed(2)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          status.estado === "exceeded"
                            ? "destructive"
                            : status.estado === "warning"
                              ? "secondary"
                              : "default"
                        }
                      >
                        {status.porcentaje.toFixed(1)}%
                      </Badge>
                      {budget && (
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" onClick={() => handleEdit(budget)}>
                            ✏️
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleDelete(budget.id)}>
                            🗑️
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                  <Progress
                    value={Math.min(status.porcentaje, 100)}
                    className={`h-2 ${
                      status.estado === "exceeded"
                        ? "bg-red-100"
                        : status.estado === "warning"
                          ? "bg-yellow-100"
                          : "bg-green-100"
                    }`}
                  />
                  {status.estado === "exceeded" && (
                    <p className="text-xs text-red-600 mt-1">
                      Excedido por ${(status.consumido - status.monto_max).toFixed(2)}
                    </p>
                  )}
                  {status.estado === "warning" && (
                    <p className="text-xs text-yellow-600 mt-1">
                      Quedan ${(status.monto_max - status.consumido).toFixed(2)}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

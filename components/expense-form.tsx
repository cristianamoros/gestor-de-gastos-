"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectItem } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useExpenseStore } from "@/lib/store/expense-store"
import { TemplateSelector } from "./template-selector"
import { ExpenseSplitModal } from "./expense-split-modal"
import type { Expense, ExpenseType, Currency, ExpenseTemplate, TicketSplit } from "@/lib/types"

interface ExpenseFormProps {
  expense?: Expense
  onSubmit: (data: any) => void
  onCancel: () => void
}

export function ExpenseForm({ expense, onSubmit, onCancel }: ExpenseFormProps) {
  const { categories, findAlias, getExpenseSplits, saveExpenseSplits } = useExpenseStore()
  const [showTemplates, setShowTemplates] = React.useState(false)
  const [showSplitModal, setShowSplitModal] = React.useState(false)
  const [splits, setSplits] = React.useState<TicketSplit[]>([])
  const [aliasApplied, setAliasApplied] = React.useState<string | null>(null)

  const [formData, setFormData] = React.useState({
    fecha: expense?.fecha || new Date().toISOString().split("T")[0],
    tipo: expense?.tipo || ("personal" as ExpenseType),
    categoria: expense?.categoria || "",
    subcategoria: expense?.subcategoria || "",
    proveedor: expense?.proveedor || "",
    moneda: expense?.moneda || ("MXN" as Currency),
    total: expense?.total?.toString() || "",
    metodo_pago: expense?.metodo_pago || "",
    notas: expense?.notas || "",
    etiquetas: expense?.etiquetas?.join(", ") || "",
  })

  const selectedCategory = categories.find((cat) => cat.categoria === formData.categoria)

  const handleTemplateSelect = (template: ExpenseTemplate) => {
    setFormData((prev) => ({
      ...prev,
      categoria: template.categoria,
      subcategoria: template.subcategoria,
      metodo_pago: template.metodo_pago,
      moneda: template.moneda,
      tipo: template.tipo_default,
      etiquetas: template.etiquetas.join(", "),
    }))
    setShowTemplates(false)
  }

  const handleProviderChange = async (value: string) => {
    setFormData((prev) => ({ ...prev, proveedor: value }))

    if (value.trim().length > 2) {
      const alias = await findAlias(value)
      if (alias && !aliasApplied) {
        setFormData((prev) => ({
          ...prev,
          categoria: alias.categoria,
          subcategoria: alias.subcategoria,
        }))
        setAliasApplied(`Alias aplicado: ${alias.texto}`)
        setTimeout(() => setAliasApplied(null), 3000)
      }
    }
  }

  React.useEffect(() => {
    if (expense?.id) {
      getExpenseSplits(expense.id).then(setSplits)
    }
  }, [expense?.id, getExpenseSplits])

  const handleSplitSave = (newSplits: Omit<TicketSplit, "id" | "gasto_id">[]) => {
    const splitsWithIds = newSplits.map((split, index) => ({
      id: `temp-${index}`,
      gasto_id: expense?.id || "temp",
      ...split,
    }))
    setSplits(splitsWithIds)
    setShowSplitModal(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const data = {
      ...formData,
      total: Number.parseFloat(formData.total),
      etiquetas: formData.etiquetas
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      origen: "manual" as const,
    }

    try {
      await onSubmit(data)

      if (splits.length > 0 && expense?.id) {
        const splitsToSave = splits.map(({ id, gasto_id, ...split }) => split)
        await saveExpenseSplits(expense.id, splitsToSave)
      }
    } catch (error) {
      console.error("Error saving expense with splits:", error)
    }
  }

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
      ...(field === "categoria" && { subcategoria: "" }),
    }))

    if (field === "categoria" && aliasApplied) {
      setAliasApplied(null)
    }
  }

  if (showTemplates) {
    return <TemplateSelector onSelectTemplate={handleTemplateSelect} onClose={() => setShowTemplates(false)} />
  }

  if (showSplitModal) {
    return (
      <ExpenseSplitModal
        totalAmount={Number.parseFloat(formData.total) || 0}
        existingSplits={splits}
        onSave={handleSplitSave}
        onClose={() => setShowSplitModal(false)}
      />
    )
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          {expense ? "Editar Gasto" : "Nuevo Gasto"}
          {!expense && (
            <Button type="button" variant="outline" size="sm" onClick={() => setShowTemplates(true)}>
              Plantillas
            </Button>
          )}
        </CardTitle>
        {aliasApplied && (
          <Badge variant="secondary" className="text-xs">
            {aliasApplied}
          </Badge>
        )}
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fecha">Fecha</Label>
            <Input
              id="fecha"
              type="date"
              value={formData.fecha}
              onChange={(e) => handleChange("fecha", e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="tipo">Tipo</Label>
            <Select value={formData.tipo} onValueChange={(value) => handleChange("tipo", value)}>
              <SelectItem value="personal">Personal</SelectItem>
              <SelectItem value="empresarial">Empresarial</SelectItem>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="proveedor">Proveedor</Label>
            <Input
              id="proveedor"
              value={formData.proveedor}
              onChange={(e) => handleProviderChange(e.target.value)}
              placeholder="Nombre del proveedor"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="total">Total</Label>
              <Input
                id="total"
                type="number"
                step="0.01"
                value={formData.total}
                onChange={(e) => handleChange("total", e.target.value)}
                placeholder="0.00"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="moneda">Moneda</Label>
              <Select value={formData.moneda} onValueChange={(value) => handleChange("moneda", value)}>
                <SelectItem value="MXN">MXN</SelectItem>
                <SelectItem value="USD">USD</SelectItem>
                <SelectItem value="EUR">EUR</SelectItem>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="categoria">Categoría</Label>
            <Select value={formData.categoria} onValueChange={(value) => handleChange("categoria", value)}>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.categoria}>
                  {category.categoria}
                </SelectItem>
              ))}
            </Select>
          </div>

          {selectedCategory && (
            <div className="space-y-2">
              <Label htmlFor="subcategoria">Subcategoría</Label>
              <Select value={formData.subcategoria} onValueChange={(value) => handleChange("subcategoria", value)}>
                {selectedCategory.subcategorias.map((sub) => (
                  <SelectItem key={sub} value={sub}>
                    {sub}
                  </SelectItem>
                ))}
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="metodo_pago">Método de Pago</Label>
            <Input
              id="metodo_pago"
              value={formData.metodo_pago}
              onChange={(e) => handleChange("metodo_pago", e.target.value)}
              placeholder="Efectivo, Tarjeta, etc."
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="etiquetas">Etiquetas (separadas por comas)</Label>
            <Input
              id="etiquetas"
              value={formData.etiquetas}
              onChange={(e) => handleChange("etiquetas", e.target.value)}
              placeholder="trabajo, viaje, urgente"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notas">Notas</Label>
            <Textarea
              id="notas"
              value={formData.notas}
              onChange={(e) => handleChange("notas", e.target.value)}
              placeholder="Notas adicionales..."
              rows={3}
            />
          </div>

          <div className="flex gap-2 pt-4">
            <Button type="submit" className="flex-1">
              {expense ? "Actualizar" : "Guardar"}
            </Button>
            {formData.total && Number.parseFloat(formData.total) > 0 && (
              <Button type="button" variant="outline" onClick={() => setShowSplitModal(true)} className="px-3">
                Dividir
                {splits.length > 0 && (
                  <Badge variant="secondary" className="ml-1 text-xs">
                    {splits.length}
                  </Badge>
                )}
              </Button>
            )}
            <Button type="button" variant="outline" onClick={onCancel} className="flex-1 bg-transparent">
              Cancelar
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

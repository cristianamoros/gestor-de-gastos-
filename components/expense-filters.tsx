"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectItem } from "@/components/ui/select"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { X } from "lucide-react"
import { useExpenseStore } from "@/lib/store/expense-store"

interface ExpenseFiltersProps {
  onFiltersChange: (filters: any) => void
}

export function ExpenseFilters({ onFiltersChange }: ExpenseFiltersProps) {
  const { categories } = useExpenseStore()
  const [filters, setFilters] = React.useState({
    fechaInicio: "",
    fechaFin: "",
    tipo: "all",
    categoria: "all",
    subcategoria: "all",
    proveedor: "",
    texto: "",
    etiquetas: [] as string[],
    etiquetaInput: "",
  })

  const selectedCategory = categories.find((cat) => cat.categoria === filters.categoria)
  const availableSubcategories = selectedCategory?.subcategorias || []

  const [availableTags, setAvailableTags] = React.useState<string[]>([])

  React.useEffect(() => {
    // Load available tags from expenses
    const loadTags = async () => {
      try {
        const { expenses } = useExpenseStore.getState()
        const allTags = expenses.flatMap((expense) => expense.etiquetas || [])
        const uniqueTags = Array.from(new Set(allTags)).sort()
        setAvailableTags(uniqueTags)
      } catch (error) {
        console.error("Error loading tags:", error)
      }
    }
    loadTags()
  }, [])

  const handleFilterChange = (field: string, value: string) => {
    const newFilters = { ...filters, [field]: value }

    if (field === "categoria") {
      newFilters.subcategoria = "all"
    }

    setFilters(newFilters)

    // Remove empty filters and convert "all" to empty
    const cleanFilters = Object.fromEntries(
      Object.entries(newFilters)
        .filter(([key, v]) => {
          if (key === "etiquetas") return (v as string[]).length > 0
          if (key === "etiquetaInput") return false
          return v !== "" && v !== "all"
        })
        .map(([key, value]) => [key, value]),
    )

    onFiltersChange(cleanFilters)
  }

  const handleTagInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && filters.etiquetaInput.trim()) {
      e.preventDefault()
      const newTag = filters.etiquetaInput.trim().toLowerCase()
      if (!filters.etiquetas.includes(newTag)) {
        const newFilters = {
          ...filters,
          etiquetas: [...filters.etiquetas, newTag],
          etiquetaInput: "",
        }
        setFilters(newFilters)
        handleFilterChange("etiquetas", newFilters.etiquetas as any)
      } else {
        setFilters((prev) => ({ ...prev, etiquetaInput: "" }))
      }
    }
  }

  const removeTag = (tagToRemove: string) => {
    const newFilters = {
      ...filters,
      etiquetas: filters.etiquetas.filter((tag) => tag !== tagToRemove),
    }
    setFilters(newFilters)
    handleFilterChange("etiquetas", newFilters.etiquetas as any)
  }

  const addSuggestedTag = (tag: string) => {
    if (!filters.etiquetas.includes(tag.toLowerCase())) {
      const newFilters = {
        ...filters,
        etiquetas: [...filters.etiquetas, tag.toLowerCase()],
      }
      setFilters(newFilters)
      handleFilterChange("etiquetas", newFilters.etiquetas as any)
    }
  }

  const clearFilters = () => {
    const clearedFilters = {
      fechaInicio: "",
      fechaFin: "",
      tipo: "all",
      categoria: "all",
      subcategoria: "all",
      proveedor: "",
      texto: "",
      etiquetas: [] as string[],
      etiquetaInput: "",
    }
    setFilters(clearedFilters)
    onFiltersChange({})
  }

  const suggestedTags = availableTags
    .filter(
      (tag) =>
        !filters.etiquetas.includes(tag.toLowerCase()) &&
        tag.toLowerCase().includes(filters.etiquetaInput.toLowerCase()),
    )
    .slice(0, 5)

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="fechaInicio">Fecha Inicio</Label>
            <Input
              id="fechaInicio"
              type="date"
              value={filters.fechaInicio}
              onChange={(e) => handleFilterChange("fechaInicio", e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="fechaFin">Fecha Fin</Label>
            <Input
              id="fechaFin"
              type="date"
              value={filters.fechaFin}
              onChange={(e) => handleFilterChange("fechaFin", e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="tipo">Tipo</Label>
            <Select value={filters.tipo} onValueChange={(value) => handleFilterChange("tipo", value)}>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="personal">Personal</SelectItem>
              <SelectItem value="empresarial">Empresarial</SelectItem>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="categoria">Categoría</Label>
            <Select value={filters.categoria} onValueChange={(value) => handleFilterChange("categoria", value)}>
              <SelectItem value="all">Todas</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.categoria}>
                  {category.categoria}
                </SelectItem>
              ))}
            </Select>
          </div>

          {filters.categoria !== "all" && availableSubcategories.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="subcategoria">Subcategoría</Label>
              <Select value={filters.subcategoria} onValueChange={(value) => handleFilterChange("subcategoria", value)}>
                <SelectItem value="all">Todas</SelectItem>
                {availableSubcategories.map((sub) => (
                  <SelectItem key={sub} value={sub}>
                    {sub}
                  </SelectItem>
                ))}
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="proveedor">Proveedor</Label>
            <Input
              id="proveedor"
              value={filters.proveedor}
              onChange={(e) => handleFilterChange("proveedor", e.target.value)}
              placeholder="Buscar proveedor..."
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="texto">Búsqueda General</Label>
            <Input
              id="texto"
              value={filters.texto}
              onChange={(e) => handleFilterChange("texto", e.target.value)}
              placeholder="Buscar en notas, proveedor..."
            />
          </div>

          <div className="space-y-2 md:col-span-2 lg:col-span-3">
            <Label htmlFor="etiquetas">Etiquetas</Label>
            <div className="space-y-2">
              <Input
                id="etiquetas"
                value={filters.etiquetaInput}
                onChange={(e) => setFilters((prev) => ({ ...prev, etiquetaInput: e.target.value }))}
                onKeyDown={handleTagInput}
                placeholder="Escribir etiqueta y presionar Enter..."
              />

              {/* Selected tags */}
              {filters.etiquetas.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {filters.etiquetas.map((tag) => (
                    <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                      {tag}
                      <X className="h-3 w-3 cursor-pointer" onClick={() => removeTag(tag)} />
                    </Badge>
                  ))}
                </div>
              )}

              {/* Suggested tags */}
              {filters.etiquetaInput && suggestedTags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  <span className="text-xs text-muted-foreground">Sugerencias:</span>
                  {suggestedTags.map((tag) => (
                    <Badge
                      key={tag}
                      variant="outline"
                      className="cursor-pointer hover:bg-muted"
                      onClick={() => addSuggestedTag(tag)}
                    >
                      + {tag}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end mt-4">
          <Button variant="outline" onClick={clearFilters}>
            Limpiar Filtros
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

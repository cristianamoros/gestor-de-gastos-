"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useExpenseStore } from "@/lib/store/expense-store"
import type { ExpenseTemplate } from "@/lib/types"

interface TemplateSelectorProps {
  onSelectTemplate: (template: ExpenseTemplate) => void
  onClose: () => void
}

export function TemplateSelector({ onSelectTemplate, onClose }: TemplateSelectorProps) {
  const { templates, loadTemplates } = useExpenseStore()

  React.useEffect(() => {
    loadTemplates()
  }, [loadTemplates])

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          Seleccionar Plantilla
          <Button variant="ghost" size="sm" onClick={onClose}>
            ✕
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {templates.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No hay plantillas disponibles</p>
          ) : (
            templates.map((template) => (
              <div
                key={template.id}
                className="p-3 border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => onSelectTemplate(template)}
              >
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium">{template.nombre}</h4>
                  <Badge variant={template.tipo_default === "empresarial" ? "default" : "secondary"}>
                    {template.tipo_default}
                  </Badge>
                </div>
                <div className="text-sm text-muted-foreground space-y-1">
                  <p>
                    {template.categoria} → {template.subcategoria}
                  </p>
                  <p>
                    {template.metodo_pago} • {template.moneda}
                  </p>
                  {template.etiquetas.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {template.etiquetas.map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}

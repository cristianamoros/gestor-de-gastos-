"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectItem } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Check, Edit3, X, AlertTriangle } from "lucide-react"
import { useExpenseStore } from "@/lib/store/expense-store"
import { revokeImageURL } from "@/lib/utils/image-processing"
import type { ExpenseType, Currency } from "@/lib/types"
import Link from "next/link"

interface ConfidenceBadgeProps {
  confidence: number
  field: string
}

function ConfidenceBadge({ confidence, field }: ConfidenceBadgeProps) {
  const getVariant = () => {
    if (confidence >= 0.85) return "default" // Green
    if (confidence >= 0.7) return "secondary" // Yellow
    return "destructive" // Red
  }

  const getIcon = () => {
    if (confidence >= 0.85) return <Check className="h-3 w-3" />
    if (confidence >= 0.7) return <AlertTriangle className="h-3 w-3" />
    return <X className="h-3 w-3" />
  }

  return (
    <Badge variant={getVariant()} className="text-xs flex items-center gap-1">
      {getIcon()}
      {Math.round(confidence * 100)}%
    </Badge>
  )
}

export default function TicketReviewPage() {
  const router = useRouter()
  const { categories, addExpense } = useExpenseStore()
  const [isEditing, setIsEditing] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)

  const [ticketData, setTicketData] = React.useState<any>(null)
  const [imageUrl, setImageUrl] = React.useState<string>("")

  const [formData, setFormData] = React.useState({
    fecha: "",
    tipo: "personal" as ExpenseType,
    categoria: "",
    subcategoria: "",
    proveedor: "",
    moneda: "MXN" as Currency,
    total: "",
    metodo_pago: "",
    notas: "",
    etiquetas: "",
  })

  // Load data from sessionStorage on mount
  React.useEffect(() => {
    const storedData = sessionStorage.getItem("ticket-data")
    if (storedData) {
      const data = JSON.parse(storedData)
      setTicketData(data)
      setImageUrl(data.imageBlob)

      // Pre-fill form with parsed data
      setFormData({
        fecha: data.parsedData.fecha || new Date().toISOString().split("T")[0],
        tipo: data.parsedData.tipo || "personal",
        categoria: data.parsedData.categoria || "",
        subcategoria: data.parsedData.subcategoria || "",
        proveedor: data.parsedData.proveedor || "",
        moneda: data.parsedData.moneda || "MXN",
        total: data.parsedData.monto?.toString() || "",
        metodo_pago: data.parsedData.metodo_pago || "",
        notas: "",
        etiquetas: "",
      })
    } else {
      // No data found, redirect back
      router.push("/nuevo/ticket")
    }
  }, [router])

  // Cleanup on unmount
  React.useEffect(() => {
    return () => {
      if (imageUrl) {
        revokeImageURL(imageUrl)
      }
      sessionStorage.removeItem("ticket-data")
    }
  }, [imageUrl])

  const selectedCategory = categories.find((cat) => cat.categoria === formData.categoria)

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
      ...(field === "categoria" && { subcategoria: "" }),
    }))
  }

  const handleAccept = async () => {
    if (!ticketData) return

    setIsSaving(true)
    try {
      const expenseData = {
        ...formData,
        total: Number.parseFloat(formData.total),
        etiquetas: formData.etiquetas
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        origen: "ticket" as const,
        url_imagen_local: imageUrl,
        ocr_text: ticketData.ocrText,
        ocr_conf: ticketData.ocrConfidence,
        ocr_version: ticketData.ocrVersion,
      }

      await addExpense(expenseData)
      router.push("/historial")
    } catch (error) {
      console.error("Error saving expense:", error)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDiscardOCR = () => {
    // Clear OCR data and redirect to manual form
    sessionStorage.removeItem("ticket-data")
    router.push("/nuevo?mode=manual")
  }

  const getFieldConfidence = (field: string): number => {
    if (!ticketData?.parsedData) return 0

    // Mock confidence based on field presence and quality
    const data = ticketData.parsedData
    switch (field) {
      case "total":
        return data.monto ? 0.9 : 0.1
      case "proveedor":
        return data.proveedor ? 0.8 : 0.1
      case "fecha":
        return data.fecha ? 0.85 : 0.1
      case "categoria":
        return data.categoria ? 0.7 : 0.1
      case "metodo_pago":
        return data.metodo_pago ? 0.75 : 0.1
      default:
        return 0.5
    }
  }

  if (!ticketData) {
    return (
      <div className="min-h-screen bg-background p-4 flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Cargando datos del ticket...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/nuevo/ticket">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <h1 className="text-2xl font-bold">Revisar Ticket</h1>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Image Preview */}
          <Card>
            <CardHeader>
              <CardTitle>Imagen del Ticket</CardTitle>
            </CardHeader>
            <CardContent>
              <img
                src={imageUrl || "/placeholder.svg"}
                alt="Ticket capturado"
                className="w-full h-auto max-h-96 object-contain rounded-md border"
              />
              <div className="mt-4 p-3 bg-muted rounded-md">
                <p className="text-sm font-medium mb-2">Texto extraído (OCR):</p>
                <p className="text-xs text-muted-foreground whitespace-pre-wrap max-h-32 overflow-y-auto">
                  {ticketData.ocrText}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <Badge variant="outline" className="text-xs">
                    Confianza: {Math.round(ticketData.ocrConfidence * 100)}%
                  </Badge>
                  <Badge variant="outline" className="text-xs">
                    {ticketData.ocrVersion}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Form */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Datos Extraídos
                <Button variant="outline" size="sm" onClick={() => setIsEditing(!isEditing)} className="bg-transparent">
                  <Edit3 className="h-4 w-4 mr-2" />
                  {isEditing ? "Vista" : "Editar"}
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Total */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Label htmlFor="total">Total</Label>
                  <ConfidenceBadge confidence={getFieldConfidence("total")} field="total" />
                </div>
                {isEditing ? (
                  <Input
                    id="total"
                    type="number"
                    step="0.01"
                    value={formData.total}
                    onChange={(e) => handleChange("total", e.target.value)}
                    className={getFieldConfidence("total") < 0.7 ? "border-yellow-300 bg-yellow-50" : ""}
                  />
                ) : (
                  <div
                    className={`p-2 rounded-md border ${
                      getFieldConfidence("total") < 0.7 ? "border-yellow-300 bg-yellow-50" : "bg-muted"
                    }`}
                  >
                    ${formData.total || "No detectado"}
                  </div>
                )}
              </div>

              {/* Proveedor */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Label htmlFor="proveedor">Proveedor</Label>
                  <ConfidenceBadge confidence={getFieldConfidence("proveedor")} field="proveedor" />
                </div>
                {isEditing ? (
                  <Input
                    id="proveedor"
                    value={formData.proveedor}
                    onChange={(e) => handleChange("proveedor", e.target.value)}
                    className={getFieldConfidence("proveedor") < 0.7 ? "border-yellow-300 bg-yellow-50" : ""}
                  />
                ) : (
                  <div
                    className={`p-2 rounded-md border ${
                      getFieldConfidence("proveedor") < 0.7 ? "border-yellow-300 bg-yellow-50" : "bg-muted"
                    }`}
                  >
                    {formData.proveedor || "No detectado"}
                  </div>
                )}
              </div>

              {/* Fecha */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Label htmlFor="fecha">Fecha</Label>
                  <ConfidenceBadge confidence={getFieldConfidence("fecha")} field="fecha" />
                </div>
                {isEditing ? (
                  <Input
                    id="fecha"
                    type="date"
                    value={formData.fecha}
                    onChange={(e) => handleChange("fecha", e.target.value)}
                    className={getFieldConfidence("fecha") < 0.7 ? "border-yellow-300 bg-yellow-50" : ""}
                  />
                ) : (
                  <div
                    className={`p-2 rounded-md border ${
                      getFieldConfidence("fecha") < 0.7 ? "border-yellow-300 bg-yellow-50" : "bg-muted"
                    }`}
                  >
                    {formData.fecha || "No detectada"}
                  </div>
                )}
              </div>

              {/* Categoría */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Label htmlFor="categoria">Categoría</Label>
                  <ConfidenceBadge confidence={getFieldConfidence("categoria")} field="categoria" />
                </div>
                {isEditing ? (
                  <Select value={formData.categoria} onValueChange={(value) => handleChange("categoria", value)}>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.categoria}>
                        {category.categoria}
                      </SelectItem>
                    ))}
                  </Select>
                ) : (
                  <div
                    className={`p-2 rounded-md border ${
                      getFieldConfidence("categoria") < 0.7 ? "border-yellow-300 bg-yellow-50" : "bg-muted"
                    }`}
                  >
                    {formData.categoria || "No sugerida"}
                  </div>
                )}
              </div>

              {/* Subcategoría */}
              {selectedCategory && (
                <div className="space-y-2">
                  <Label htmlFor="subcategoria">Subcategoría</Label>
                  {isEditing ? (
                    <Select
                      value={formData.subcategoria}
                      onValueChange={(value) => handleChange("subcategoria", value)}
                    >
                      {selectedCategory.subcategorias.map((sub) => (
                        <SelectItem key={sub} value={sub}>
                          {sub}
                        </SelectItem>
                      ))}
                    </Select>
                  ) : (
                    <div className="p-2 rounded-md border bg-muted">{formData.subcategoria || "No especificada"}</div>
                  )}
                </div>
              )}

              {/* Método de Pago */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Label htmlFor="metodo_pago">Método de Pago</Label>
                  <ConfidenceBadge confidence={getFieldConfidence("metodo_pago")} field="metodo_pago" />
                </div>
                {isEditing ? (
                  <Input
                    id="metodo_pago"
                    value={formData.metodo_pago}
                    onChange={(e) => handleChange("metodo_pago", e.target.value)}
                    className={getFieldConfidence("metodo_pago") < 0.7 ? "border-yellow-300 bg-yellow-50" : ""}
                  />
                ) : (
                  <div
                    className={`p-2 rounded-md border ${
                      getFieldConfidence("metodo_pago") < 0.7 ? "border-yellow-300 bg-yellow-50" : "bg-muted"
                    }`}
                  >
                    {formData.metodo_pago || "No detectado"}
                  </div>
                )}
              </div>

              {/* Additional fields when editing */}
              {isEditing && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="tipo">Tipo</Label>
                    <Select value={formData.tipo} onValueChange={(value) => handleChange("tipo", value)}>
                      <SelectItem value="personal">Personal</SelectItem>
                      <SelectItem value="empresarial">Empresarial</SelectItem>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="moneda">Moneda</Label>
                    <Select value={formData.moneda} onValueChange={(value) => handleChange("moneda", value)}>
                      <SelectItem value="MXN">MXN</SelectItem>
                      <SelectItem value="USD">USD</SelectItem>
                      <SelectItem value="EUR">EUR</SelectItem>
                    </Select>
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
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Action Buttons */}
        <Card>
          <CardContent className="p-4">
            <div className="flex gap-3">
              <Button onClick={handleAccept} disabled={isSaving} className="flex-1">
                {isSaving ? "Guardando..." : "Aceptar y Guardar"}
              </Button>
              <Button variant="outline" onClick={() => setIsEditing(!isEditing)} className="bg-transparent">
                {isEditing ? "Cancelar Edición" : "Editar Datos"}
              </Button>
              <Button variant="outline" onClick={handleDiscardOCR} className="bg-transparent">
                Descartar OCR
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Legend */}
        <Card className="bg-muted/50">
          <CardContent className="p-4">
            <h3 className="font-medium mb-2">Indicadores de Confianza:</h3>
            <div className="flex gap-4 text-sm">
              <div className="flex items-center gap-2">
                <Badge variant="default" className="text-xs">
                  <Check className="h-3 w-3 mr-1" />
                  85%+
                </Badge>
                <span className="text-muted-foreground">Alta confianza</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-xs">
                  <AlertTriangle className="h-3 w-3 mr-1" />
                  70-84%
                </Badge>
                <span className="text-muted-foreground">Revisar recomendado</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="destructive" className="text-xs">
                  <X className="h-3 w-3 mr-1" />
                  &lt;70%
                </Badge>
                <span className="text-muted-foreground">Verificar requerido</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

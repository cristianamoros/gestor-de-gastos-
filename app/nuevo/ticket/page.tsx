"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { ArrowLeft, Camera, RotateCcw, Upload } from "lucide-react"
import { processImage, createImageURL, revokeImageURL } from "@/lib/utils/image-processing"
import { initOCR, recognizeText } from "@/lib/ocr/worker"
import { parseTicketData } from "@/lib/ocr/parse"
import { useExpenseStore } from "@/lib/store/expense-store"
import Link from "next/link"

interface OCRState {
  status: "idle" | "processing" | "completed" | "error"
  progress: number
  error?: string
}

export default function TicketCapturePage() {
  const router = useRouter()
  const { categories, aliases } = useExpenseStore()

  const [imageFile, setImageFile] = React.useState<File | null>(null)
  const [processedBlob, setProcessedBlob] = React.useState<Blob | null>(null)
  const [imagePreview, setImagePreview] = React.useState<string>("")
  const [ocrState, setOCRState] = React.useState<OCRState>({ status: "idle", progress: 0 })
  const [parsedData, setParsedData] = React.useState<any>(null)

  // Listen for OCR progress events
  React.useEffect(() => {
    const handleProgress = (event: CustomEvent) => {
      setOCRState((prev) => ({ ...prev, progress: event.detail.progress }))
    }

    window.addEventListener("ocr-progress", handleProgress as EventListener)
    return () => window.removeEventListener("ocr-progress", handleProgress as EventListener)
  }, [])

  // Cleanup image URLs on unmount
  React.useEffect(() => {
    return () => {
      if (imagePreview) {
        revokeImageURL(imagePreview)
      }
    }
  }, [imagePreview])

  const handleImageCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      setOCRState({ status: "processing", progress: 0 })

      // Process image (resize, correct orientation, convert to WebP)
      const processed = await processImage(file, 1500, 0.8)
      setProcessedBlob(processed.blob)
      setImageFile(file)

      // Create preview URL
      if (imagePreview) {
        revokeImageURL(imagePreview)
      }
      const previewUrl = createImageURL(processed.blob)
      setImagePreview(previewUrl)

      // Initialize OCR if needed
      await initOCR("spa+eng")

      // Perform OCR
      const ocrResult = await recognizeText(processed.blob)

      // Parse the OCR text
      const parsed = parseTicketData(ocrResult.text, ocrResult.confidence, categories, aliases)
      setParsedData(parsed)

      setOCRState({ status: "completed", progress: 100 })
    } catch (error) {
      console.error("[v0] OCR processing failed:", error)
      setOCRState({
        status: "error",
        progress: 0,
        error: error instanceof Error ? error.message : "Error procesando la imagen",
      })
    }
  }

  const handleRetryOCR = async () => {
    if (!processedBlob) return

    try {
      setOCRState({ status: "processing", progress: 0 })
      setParsedData(null)

      const ocrResult = await recognizeText(processedBlob)
      const parsed = parseTicketData(ocrResult.text, ocrResult.confidence, categories, aliases)
      setParsedData(parsed)

      setOCRState({ status: "completed", progress: 100 })
    } catch (error) {
      console.error("[v0] OCR retry failed:", error)
      setOCRState({
        status: "error",
        progress: 0,
        error: error instanceof Error ? error.message : "Error procesando la imagen",
      })
    }
  }

  const handleProceedToReview = () => {
    if (parsedData && processedBlob) {
      // Store data in sessionStorage for the review page
      sessionStorage.setItem(
        "ticket-data",
        JSON.stringify({
          parsedData,
          imageBlob: imagePreview,
          ocrText: parsedData.ocr_text,
          ocrConfidence: parsedData.ocr_conf,
          ocrVersion: "tesseract.js-5.0.4",
        }),
      )
      router.push("/nuevo/ticket/review")
    }
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-md mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/nuevo">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <h1 className="text-2xl font-bold">Capturar Ticket</h1>
        </div>

        {/* Image Capture */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Camera className="h-5 w-5" />
              Tomar Foto
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative">
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleImageCapture}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                disabled={ocrState.status === "processing"}
              />
              <Button className="w-full bg-transparent" variant="outline" disabled={ocrState.status === "processing"}>
                <Upload className="h-4 w-4 mr-2" />
                {imageFile ? "Cambiar Foto" : "Seleccionar Imagen"}
              </Button>
            </div>

            {imagePreview && (
              <div className="space-y-2">
                <img
                  src={imagePreview || "/placeholder.svg"}
                  alt="Ticket preview"
                  className="w-full h-48 object-cover rounded-md border"
                />
                <p className="text-sm text-muted-foreground text-center">Imagen procesada y lista para OCR</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* OCR Progress */}
        {ocrState.status === "processing" && (
          <Card>
            <CardHeader>
              <CardTitle>Procesando Ticket...</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Progress value={ocrState.progress} className="w-full" />
              <p className="text-sm text-muted-foreground text-center">
                Extrayendo texto del ticket ({Math.round(ocrState.progress)}%)
              </p>
            </CardContent>
          </Card>
        )}

        {/* OCR Error */}
        {ocrState.status === "error" && (
          <Card className="border-destructive">
            <CardHeader>
              <CardTitle className="text-destructive">Error de Procesamiento</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">{ocrState.error}</p>
              <div className="flex gap-2">
                <Button onClick={handleRetryOCR} variant="outline" className="flex-1 bg-transparent">
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Reintentar
                </Button>
                <Button onClick={() => router.push("/nuevo")} variant="outline" className="flex-1">
                  Continuar Manual
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* OCR Success */}
        {ocrState.status === "completed" && parsedData && (
          <Card className="border-green-200 bg-green-50">
            <CardHeader>
              <CardTitle className="text-green-800">Ticket Procesado</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <p className="text-sm">
                  <strong>Total:</strong> {parsedData.monto ? `$${parsedData.monto}` : "No detectado"}
                </p>
                <p className="text-sm">
                  <strong>Proveedor:</strong> {parsedData.proveedor || "No detectado"}
                </p>
                <p className="text-sm">
                  <strong>Fecha:</strong> {parsedData.fecha || "No detectada"}
                </p>
                {parsedData.categoria && (
                  <p className="text-sm">
                    <strong>Categoría sugerida:</strong> {parsedData.categoria}
                  </p>
                )}
              </div>

              <div className="flex gap-2">
                <Button onClick={handleProceedToReview} className="flex-1">
                  Revisar y Guardar
                </Button>
                <Button onClick={handleRetryOCR} variant="outline">
                  <RotateCcw className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Instructions */}
        <Card className="bg-muted/50">
          <CardContent className="p-4">
            <h3 className="font-medium mb-2">Consejos para mejores resultados:</h3>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• Asegúrate de que el ticket esté bien iluminado</li>
              <li>• Mantén el ticket plano y sin arrugas</li>
              <li>• Centra el ticket en la imagen</li>
              <li>• Evita sombras sobre el texto</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

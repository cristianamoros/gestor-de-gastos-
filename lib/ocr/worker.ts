import Tesseract from "tesseract.js"

interface OCRResult {
  text: string
  confidence: number
}

class OCRWorker {
  private worker: Tesseract.Worker | null = null
  private initialized = false
  private initializing = false

  async initOCR(lang = "spa+eng"): Promise<void> {
    if (this.initialized) return
    if (this.initializing) {
      // Wait for current initialization to complete
      while (this.initializing) {
        await new Promise((resolve) => setTimeout(resolve, 100))
      }
      return
    }

    this.initializing = true

    try {
      this.worker = await Tesseract.createWorker({
        langPath: "/tessdata",
        corePath: "https://unpkg.com/tesseract.js-core@5.0.0/tesseract-core-simd.wasm.js",
        logger: (m) => {
          if (m.status === "recognizing text") {
            // Emit progress events for UI
            window.dispatchEvent(
              new CustomEvent("ocr-progress", {
                detail: { progress: m.progress * 100 },
              }),
            )
          }
        },
      })

      await this.worker.loadLanguage(lang)
      await this.worker.initialize(lang)

      this.initialized = true
    } catch (error) {
      console.error("[v0] OCR initialization failed:", error)
      throw error
    } finally {
      this.initializing = false
    }
  }

  async recognize(imageBlob: Blob): Promise<OCRResult> {
    if (!this.worker || !this.initialized) {
      throw new Error("OCR worker not initialized")
    }

    try {
      const { data } = await this.worker.recognize(imageBlob)

      return {
        text: data.text,
        confidence: data.confidence / 100, // Convert to 0-1 range
      }
    } catch (error) {
      console.error("[v0] OCR recognition failed:", error)
      throw error
    }
  }

  async terminate(): Promise<void> {
    if (this.worker) {
      await this.worker.terminate()
      this.worker = null
      this.initialized = false
    }
  }
}

// Singleton instance
let ocrWorkerInstance: OCRWorker | null = null

export const getOCRWorker = (): OCRWorker => {
  if (!ocrWorkerInstance) {
    ocrWorkerInstance = new OCRWorker()
    // Store in globalThis for persistence
    ;(globalThis as any).__ocrWorker = ocrWorkerInstance
  }
  return ocrWorkerInstance
}

export const initOCR = async (lang = "spa+eng"): Promise<void> => {
  const worker = getOCRWorker()
  await worker.initOCR(lang)
}

export const recognizeText = async (imageBlob: Blob): Promise<OCRResult> => {
  const worker = getOCRWorker()
  return await worker.recognize(imageBlob)
}

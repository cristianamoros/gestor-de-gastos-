import EXIF from "exif-js"

interface ProcessedImage {
  blob: Blob
  width: number
  height: number
}

export const processImage = async (file: File, maxSize = 1500, quality = 0.8): Promise<ProcessedImage> => {
  return new Promise((resolve, reject) => {
    // Check file size before processing
    if (file.size > 8 * 1024 * 1024) {
      // 8MB limit
      reject(new Error("Archivo demasiado grande. Por favor, toma otra foto."))
      return
    }

    const img = new Image()
    img.crossOrigin = "anonymous"

    img.onload = () => {
      try {
        // Get EXIF orientation
        EXIF.getData(img, function () {
          const orientation = EXIF.getTag(this, "Orientation") || 1

          const canvas = document.createElement("canvas")
          const ctx = canvas.getContext("2d")!

          let { width, height } = img

          // Calculate new dimensions maintaining aspect ratio
          if (width > maxSize || height > maxSize) {
            const ratio = Math.min(maxSize / width, maxSize / height)
            width = Math.round(width * ratio)
            height = Math.round(height * ratio)
          }

          // Apply EXIF orientation
          let canvasWidth = width
          let canvasHeight = height

          if (orientation >= 5 && orientation <= 8) {
            canvasWidth = height
            canvasHeight = width
          }

          canvas.width = canvasWidth
          canvas.height = canvasHeight

          // Apply transformations based on EXIF orientation
          switch (orientation) {
            case 2:
              ctx.transform(-1, 0, 0, 1, width, 0)
              break
            case 3:
              ctx.transform(-1, 0, 0, -1, width, height)
              break
            case 4:
              ctx.transform(1, 0, 0, -1, 0, height)
              break
            case 5:
              ctx.transform(0, 1, 1, 0, 0, 0)
              break
            case 6:
              ctx.transform(0, 1, -1, 0, height, 0)
              break
            case 7:
              ctx.transform(0, -1, -1, 0, height, width)
              break
            case 8:
              ctx.transform(0, -1, 1, 0, 0, width)
              break
          }

          ctx.drawImage(img, 0, 0, width, height)

          canvas.toBlob(
            (blob) => {
              if (blob) {
                resolve({
                  blob,
                  width: canvasWidth,
                  height: canvasHeight,
                })
              } else {
                reject(new Error("Error al procesar la imagen"))
              }
            },
            "image/webp",
            quality,
          )
        })
      } catch (error) {
        reject(error)
      }
    }

    img.onerror = () => reject(new Error("Error al cargar la imagen"))
    img.src = URL.createObjectURL(file)
  })
}

export const createImageURL = (blob: Blob): string => {
  return URL.createObjectURL(blob)
}

export const revokeImageURL = (url: string): void => {
  URL.revokeObjectURL(url)
}

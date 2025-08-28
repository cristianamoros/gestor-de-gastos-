import type { Categoria, AliasProveedor } from "@/lib/types"

interface ParsedTicketData {
  monto?: number
  fecha?: string
  moneda: string
  proveedor?: string
  metodo_pago?: string
  tipo: "personal" | "trabajo"
  categoria?: string
  subcategoria?: string
  ocr_text: string
  ocr_conf: number
  ocr_version: string
}

// Regex patterns for parsing
const AMOUNT_PATTERNS = [
  /(?:TOTAL|IMPORTE|A PAGAR|TOTAL A PAGAR|TOTAL MXN|SUMA)\s*:?\s*\$?(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/gi,
  /\$\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/g,
  /(\d{1,3}(?:,\d{3})*(?:\.\d{2}))\s*(?:MXN|USD|EUR|PESOS?)/gi,
]

const DATE_PATTERNS = [
  /(?:FECHA|DATE|F\.|FEC\.?)\s*:?\s*(\d{1,2}[/\-.]\d{1,2}[/\-.]\d{2,4})/gi,
  /(\d{1,2}[/\-.]\d{1,2}[/\-.]\d{2,4})/g,
  /(\d{4}-\d{1,2}-\d{1,2})/g,
]

const CURRENCY_PATTERNS = [
  { pattern: /MXN|PESOS?|PESO/gi, currency: "MXN" },
  { pattern: /USD|DOLLAR|DOLAR/gi, currency: "USD" },
  { pattern: /EUR|EURO/gi, currency: "EUR" },
  { pattern: /€/g, currency: "EUR" },
]

const PAYMENT_METHOD_PATTERNS = [
  { pattern: /EFECTIVO|CASH/gi, method: "efectivo" },
  { pattern: /DEBITO|DEBIT/gi, method: "tarjeta_debito" },
  { pattern: /CREDITO|CREDIT/gi, method: "tarjeta_credito" },
  { pattern: /VISA/gi, method: "tarjeta_credito" },
  { pattern: /MASTERCARD|MASTER/gi, method: "tarjeta_credito" },
]

// Category mapping based on common keywords
const CATEGORY_KEYWORDS = {
  Salud: ["FARMACIA", "PHARMACY", "DOCTOR", "MEDIC", "HOSPITAL", "CLINICA"],
  Combustible: ["GAS", "COMBUSTIBLE", "GASOLIN", "PEMEX", "SHELL", "BP"],
  Transporte: ["UBER", "DIDI", "TAXI", "METRO", "AUTOBUS", "BUS"],
  Alimentación: ["RESTAURANT", "CAFÉ", "PIZZA", "BURGER", "COMIDA", "FOOD", "MCDONALDS", "KFC"],
  Abarrotes: ["OXXO", "7-ELEVEN", "SUPER", "MARKET", "TIENDA", "STORE"],
  Entretenimiento: ["CINE", "CINEMA", "TEATRO", "BAR", "CLUB"],
  Ropa: ["ZARA", "H&M", "NIKE", "ADIDAS", "ROPA", "CLOTHING"],
}

export const extractTotal = (text: string): { amount: number | null; confidence: number } => {
  const lines = text.split("\n")
  let bestAmount: number | null = null
  let bestConfidence = 0

  // Look for amounts near TOTAL keywords first
  for (const line of lines) {
    if (/TOTAL|IMPORTE|A PAGAR|SUMA/gi.test(line)) {
      const matches = line.match(/\$?(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/g)
      if (matches) {
        for (const match of matches) {
          const cleanAmount = match.replace(/[$,]/g, "")
          const amount = Number.parseFloat(cleanAmount)
          if (amount > 0 && amount < 100000) {
            // Reasonable range
            bestAmount = amount
            bestConfidence = 0.9
            break
          }
        }
      }
    }
  }

  // If no total found, look for largest reasonable amount
  if (!bestAmount) {
    const allAmounts: number[] = []

    for (const pattern of AMOUNT_PATTERNS) {
      const matches = text.match(pattern)
      if (matches) {
        for (const match of matches) {
          const cleanAmount = match.replace(/[^0-9.,]/g, "").replace(",", "")
          const amount = Number.parseFloat(cleanAmount)
          if (amount > 0 && amount < 100000) {
            allAmounts.push(amount)
          }
        }
      }
    }

    if (allAmounts.length > 0) {
      // Choose the largest amount as it's likely the total
      bestAmount = Math.max(...allAmounts)
      bestConfidence = 0.7
    }
  }

  return { amount: bestAmount, confidence: bestConfidence }
}

export const extractFecha = (text: string): { date: string | null; confidence: number } => {
  const lines = text.split("\n")

  // Look for dates near FECHA keywords first
  for (const line of lines) {
    if (/FECHA|DATE|F\.|FEC/gi.test(line)) {
      for (const pattern of DATE_PATTERNS) {
        const match = line.match(pattern)
        if (match) {
          const dateStr = normalizeDate(match[1])
          if (dateStr) {
            return { date: dateStr, confidence: 0.9 }
          }
        }
      }
    }
  }

  // Look for any date pattern in the text
  for (const pattern of DATE_PATTERNS) {
    const match = text.match(pattern)
    if (match) {
      const dateStr = normalizeDate(match[1])
      if (dateStr) {
        return { date: dateStr, confidence: 0.6 }
      }
    }
  }

  return { date: null, confidence: 0 }
}

export const extractMoneda = (text: string): { currency: string; confidence: number } => {
  for (const { pattern, currency } of CURRENCY_PATTERNS) {
    if (pattern.test(text)) {
      return { currency, confidence: 0.8 }
    }
  }

  // Default to MXN if $ is found without USD
  if (/\$/.test(text) && !/USD/gi.test(text)) {
    return { currency: "MXN", confidence: 0.6 }
  }

  return { currency: "MXN", confidence: 0.3 } // Default
}

export const extractProveedor = (text: string): { provider: string | null; confidence: number } => {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)

  // Look for business entity indicators
  for (const line of lines) {
    if (/S\.A\.|S\. DE R\.L\.|TIENDA|RESTAURANTE|FARMACIA/gi.test(line)) {
      return { provider: line.substring(0, 50), confidence: 0.8 }
    }
  }

  // Look for lines with mostly uppercase letters and few digits
  for (const line of lines) {
    const upperCaseRatio = (line.match(/[A-Z]/g) || []).length / line.length
    const digitRatio = (line.match(/\d/g) || []).length / line.length

    if (line.length >= 6 && upperCaseRatio > 0.6 && digitRatio < 0.3) {
      return { provider: line.substring(0, 50), confidence: 0.7 }
    }
  }

  // Take the first substantial line as fallback
  const firstLine = lines.find((line) => line.length >= 6)
  if (firstLine) {
    return { provider: firstLine.substring(0, 50), confidence: 0.4 }
  }

  return { provider: null, confidence: 0 }
}

export const extractMetodo = (text: string): { method: string | null; confidence: number } => {
  for (const { pattern, method } of PAYMENT_METHOD_PATTERNS) {
    if (pattern.test(text)) {
      return { method, confidence: 0.8 }
    }
  }

  return { method: null, confidence: 0 }
}

export const suggestCategoria = (
  text: string,
  provider: string | null,
  aliases: AliasProveedor[],
): { category: string | null; subcategory: string | null; confidence: number } => {
  // First check aliases
  if (provider) {
    for (const alias of aliases) {
      if (provider.toLowerCase().includes(alias.texto.toLowerCase())) {
        return {
          category: alias.categoria,
          subcategory: alias.subcategoria || null,
          confidence: 0.9,
        }
      }
    }
  }

  // Check keyword mapping
  const upperText = text.toUpperCase()
  const upperProvider = provider?.toUpperCase() || ""

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    for (const keyword of keywords) {
      if (upperText.includes(keyword) || upperProvider.includes(keyword)) {
        return {
          category,
          subcategory: null,
          confidence: 0.7,
        }
      }
    }
  }

  return { category: null, subcategory: null, confidence: 0 }
}

const normalizeDate = (dateStr: string): string | null => {
  try {
    // Handle different date formats
    let normalizedDate: Date

    if (dateStr.includes("-") && dateStr.length === 10) {
      // YYYY-MM-DD format
      normalizedDate = new Date(dateStr)
    } else {
      // DD/MM/YYYY or similar formats
      const parts = dateStr.split(/[/\-.]/)
      if (parts.length === 3) {
        let day, month, year

        if (parts[2].length === 4) {
          // DD/MM/YYYY
          day = Number.parseInt(parts[0])
          month = Number.parseInt(parts[1]) - 1 // Month is 0-indexed
          year = Number.parseInt(parts[2])
        } else {
          // MM/DD/YY or DD/MM/YY - assume DD/MM/YY
          day = Number.parseInt(parts[0])
          month = Number.parseInt(parts[1]) - 1
          year = Number.parseInt(parts[2])
          if (year < 50) year += 2000
          else if (year < 100) year += 1900
        }

        normalizedDate = new Date(year, month, day)
      } else {
        return null
      }
    }

    // Validate the date
    if (isNaN(normalizedDate.getTime())) {
      return null
    }

    // Return in YYYY-MM-DD format
    return normalizedDate.toISOString().split("T")[0]
  } catch (error) {
    return null
  }
}

export const parseTicketData = (
  ocrText: string,
  ocrConfidence: number,
  categories: Categoria[],
  aliases: AliasProveedor[],
): ParsedTicketData => {
  const totalResult = extractTotal(ocrText)
  const fechaResult = extractFecha(ocrText)
  const monedaResult = extractMoneda(ocrText)
  const proveedorResult = extractProveedor(ocrText)
  const metodoResult = extractMetodo(ocrText)
  const categoriaResult = suggestCategoria(ocrText, proveedorResult.provider, aliases)

  return {
    monto: totalResult.amount || undefined,
    fecha: fechaResult.date || undefined,
    moneda: monedaResult.currency,
    proveedor: proveedorResult.provider || undefined,
    metodo_pago: metodoResult.method || undefined,
    tipo: "personal", // Default
    categoria: categoriaResult.category || undefined,
    subcategoria: categoriaResult.subcategory || undefined,
    ocr_text: ocrText,
    ocr_conf: ocrConfidence,
    ocr_version: "tesseract.js-5.0.4",
  }
}

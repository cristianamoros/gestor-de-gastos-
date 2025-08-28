-- Add OCR fields to existing gastos table
ALTER TABLE public.gastos 
ADD COLUMN IF NOT EXISTS ocr_text TEXT,
ADD COLUMN IF NOT EXISTS ocr_conf NUMERIC(5,2),
ADD COLUMN IF NOT EXISTS ocr_version TEXT;

-- Add comment for documentation
COMMENT ON COLUMN public.gastos.ocr_text IS 'Raw text extracted from ticket via OCR';
COMMENT ON COLUMN public.gastos.ocr_conf IS 'OCR confidence score (0.00-1.00)';
COMMENT ON COLUMN public.gastos.ocr_version IS 'OCR engine version used for processing';

-- Create index for OCR text search if needed
CREATE INDEX IF NOT EXISTS idx_gastos_ocr_text ON public.gastos USING gin(to_tsvector('spanish', ocr_text));

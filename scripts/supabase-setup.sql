-- Create gastos table
CREATE TABLE IF NOT EXISTS public.gastos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  origen TEXT NOT NULL CHECK (origen IN ('manual', 'ticket')),
  fecha DATE NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('personal', 'empresarial')),
  categoria TEXT NOT NULL,
  subcategoria TEXT NOT NULL,
  proveedor TEXT NOT NULL,
  moneda TEXT NOT NULL CHECK (moneda IN ('MXN', 'USD', 'EUR')),
  total DECIMAL(10,2) NOT NULL,
  metodo_pago TEXT NOT NULL,
  etiquetas TEXT[] DEFAULT '{}',
  notas TEXT DEFAULT '',
  url_imagen TEXT,
  url_pdf TEXT,
  url_xml TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS (Row Level Security) but allow all operations for now
ALTER TABLE public.gastos ENABLE ROW LEVEL SECURITY;

-- Create policy to allow all operations (since no auth is required)
CREATE POLICY "Allow all operations on gastos" ON public.gastos
  FOR ALL USING (true) WITH CHECK (true);

-- Create storage bucket for files
INSERT INTO storage.buckets (id, name, public) 
VALUES ('gastos', 'gastos', true)
ON CONFLICT (id) DO NOTHING;

-- Create policy for storage bucket
CREATE POLICY "Allow all operations on gastos bucket" ON storage.objects
  FOR ALL USING (bucket_id = 'gastos') WITH CHECK (bucket_id = 'gastos');

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_gastos_fecha ON public.gastos(fecha DESC);
CREATE INDEX IF NOT EXISTS idx_gastos_tipo ON public.gastos(tipo);
CREATE INDEX IF NOT EXISTS idx_gastos_categoria ON public.gastos(categoria);
CREATE INDEX IF NOT EXISTS idx_gastos_created_at ON public.gastos(created_at DESC);

-- Complete Supabase schema for expense tracking PWA without authentication
-- Run this script in your Supabase SQL editor

-- Create gastos table with usuario field
CREATE TABLE IF NOT EXISTS public.gastos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario TEXT NOT NULL DEFAULT 'default',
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
  ocr_text TEXT,
  ocr_conf NUMERIC(5,2),
  ocr_version TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create categorias table
CREATE TABLE IF NOT EXISTS public.categorias (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario TEXT NOT NULL DEFAULT 'default',
  nombre TEXT NOT NULL,
  subcategorias TEXT[] DEFAULT '{}',
  color TEXT DEFAULT '#3B82F6',
  icono TEXT DEFAULT 'tag',
  activa BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create alias_proveedor table
CREATE TABLE IF NOT EXISTS public.alias_proveedor (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario TEXT NOT NULL DEFAULT 'default',
  alias TEXT NOT NULL,
  proveedor_real TEXT NOT NULL,
  categoria_sugerida TEXT,
  subcategoria_sugerida TEXT,
  activo BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create plantillas_gasto table
CREATE TABLE IF NOT EXISTS public.plantillas_gasto (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario TEXT NOT NULL DEFAULT 'default',
  nombre TEXT NOT NULL,
  categoria TEXT NOT NULL,
  subcategoria TEXT NOT NULL,
  proveedor TEXT NOT NULL,
  moneda TEXT NOT NULL DEFAULT 'MXN',
  metodo_pago TEXT NOT NULL,
  etiquetas TEXT[] DEFAULT '{}',
  notas TEXT DEFAULT '',
  activa BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create presupuestos table
CREATE TABLE IF NOT EXISTS public.presupuestos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario TEXT NOT NULL DEFAULT 'default',
  categoria TEXT NOT NULL,
  subcategoria TEXT,
  limite DECIMAL(10,2) NOT NULL,
  periodo TEXT NOT NULL CHECK (periodo IN ('mensual', 'anual')),
  moneda TEXT NOT NULL DEFAULT 'MXN',
  activo BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create ticket_splits table
CREATE TABLE IF NOT EXISTS public.ticket_splits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario TEXT NOT NULL DEFAULT 'default',
  gasto_id UUID NOT NULL REFERENCES public.gastos(id) ON DELETE CASCADE,
  participante TEXT NOT NULL,
  monto DECIMAL(10,2) NOT NULL,
  porcentaje DECIMAL(5,2) NOT NULL,
  reembolsable BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create configuracion table
CREATE TABLE IF NOT EXISTS public.configuracion (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario TEXT NOT NULL DEFAULT 'default',
  clave TEXT NOT NULL,
  valor JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(usuario, clave)
);

-- Enable RLS but allow all operations (no authentication required)
ALTER TABLE public.gastos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categorias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alias_proveedor ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plantillas_gasto ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.presupuestos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ticket_splits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.configuracion ENABLE ROW LEVEL SECURITY;

-- Create policies to allow all operations
CREATE POLICY "Allow all operations on gastos" ON public.gastos FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on categorias" ON public.categorias FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on alias_proveedor" ON public.alias_proveedor FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on plantillas_gasto" ON public.plantillas_gasto FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on presupuestos" ON public.presupuestos FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on ticket_splits" ON public.ticket_splits FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on configuracion" ON public.configuracion FOR ALL USING (true) WITH CHECK (true);

-- Create storage bucket for files
INSERT INTO storage.buckets (id, name, public) 
VALUES ('gastos', 'gastos', true)
ON CONFLICT (id) DO NOTHING;

-- Create policy for storage bucket
CREATE POLICY "Allow all operations on gastos bucket" ON storage.objects
  FOR ALL USING (bucket_id = 'gastos') WITH CHECK (bucket_id = 'gastos');

-- Insert default categories
INSERT INTO public.categorias (nombre, subcategorias, color, icono) VALUES
('Alimentación', '["Supermercado", "Restaurantes", "Comida rápida", "Café"]', '#10B981', 'utensils'),
('Transporte', '["Gasolina", "Transporte público", "Taxi/Uber", "Mantenimiento"]', '#3B82F6', 'car'),
('Entretenimiento', '["Cine", "Streaming", "Juegos", "Eventos"]', '#8B5CF6', 'gamepad-2'),
('Salud', '["Médico", "Farmacia", "Seguro médico", "Gimnasio"]', '#EF4444', 'heart'),
('Hogar', '["Servicios", "Mantenimiento", "Decoración", "Limpieza"]', '#F59E0B', 'home'),
('Educación', '["Cursos", "Libros", "Material", "Certificaciones"]', '#06B6D4', 'graduation-cap'),
('Ropa', '["Vestimenta", "Calzado", "Accesorios", "Cuidado personal"]', '#EC4899', 'shirt'),
('Tecnología', '["Software", "Hardware", "Suscripciones", "Reparaciones"]', '#6B7280', 'laptop')
ON CONFLICT DO NOTHING;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_gastos_usuario ON public.gastos(usuario);
CREATE INDEX IF NOT EXISTS idx_gastos_fecha ON public.gastos(fecha);
CREATE INDEX IF NOT EXISTS idx_gastos_categoria ON public.gastos(categoria);
CREATE INDEX IF NOT EXISTS idx_gastos_ocr_text ON public.gastos USING gin(to_tsvector('spanish', ocr_text));
CREATE INDEX IF NOT EXISTS idx_categorias_usuario ON public.categorias(usuario);
CREATE INDEX IF NOT EXISTS idx_alias_usuario ON public.alias_proveedor(usuario);
CREATE INDEX IF NOT EXISTS idx_plantillas_usuario ON public.plantillas_gasto(usuario);
CREATE INDEX IF NOT EXISTS idx_presupuestos_usuario ON public.presupuestos(usuario);
CREATE INDEX IF NOT EXISTS idx_splits_gasto ON public.ticket_splits(gasto_id);

-- Extended Supabase schema with new tables for enhanced features

-- Update existing tables
ALTER TABLE gastos ADD COLUMN IF NOT EXISTS subcategoria text;
ALTER TABLE gastos ADD COLUMN IF NOT EXISTS etiquetas text[] DEFAULT '{}';

-- Categories table (updated structure)
CREATE TABLE IF NOT EXISTS categorias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  categoria text UNIQUE NOT NULL,
  subcategorias text[] DEFAULT '{}',
  usuario text DEFAULT 'default',
  updated_at timestamptz DEFAULT now()
);

-- Provider aliases table
CREATE TABLE IF NOT EXISTS alias_proveedor (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  texto text UNIQUE NOT NULL,
  categoria text NOT NULL,
  subcategoria text NOT NULL,
  usuario text DEFAULT 'default'
);

-- Expense templates table
CREATE TABLE IF NOT EXISTS plantillas_gasto (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text UNIQUE NOT NULL,
  categoria text NOT NULL,
  subcategoria text NOT NULL,
  metodo_pago text NOT NULL,
  etiquetas text[] DEFAULT '{}',
  moneda text NOT NULL,
  tipo_default text NOT NULL CHECK (tipo_default IN ('personal', 'empresarial')),
  usuario text DEFAULT 'default'
);

-- Budgets table
CREATE TABLE IF NOT EXISTS presupuestos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  periodo text NOT NULL, -- YYYY-MM format
  categoria text NOT NULL,
  subcategoria text,
  monto_max numeric(14,2) NOT NULL,
  usuario text DEFAULT 'default',
  UNIQUE(periodo, categoria, subcategoria, usuario)
);

-- Ticket splits table
CREATE TABLE IF NOT EXISTS ticket_splits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gasto_id uuid NOT NULL REFERENCES gastos(id) ON DELETE CASCADE,
  participante text NOT NULL,
  porcentaje numeric(6,2) NOT NULL CHECK (porcentaje >= 0 AND porcentaje <= 100),
  monto numeric(14,2) NOT NULL,
  es_mi_parte boolean DEFAULT false,
  reembolsable boolean DEFAULT false
);

-- Enable RLS on all tables (open access without auth)
ALTER TABLE categorias ENABLE ROW LEVEL SECURITY;
ALTER TABLE alias_proveedor ENABLE ROW LEVEL SECURITY;
ALTER TABLE plantillas_gasto ENABLE ROW LEVEL SECURITY;
ALTER TABLE presupuestos ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_splits ENABLE ROW LEVEL SECURITY;

-- Create policies for open access
CREATE POLICY "Allow all operations on categorias" ON categorias FOR ALL USING (true);
CREATE POLICY "Allow all operations on alias_proveedor" ON alias_proveedor FOR ALL USING (true);
CREATE POLICY "Allow all operations on plantillas_gasto" ON plantillas_gasto FOR ALL USING (true);
CREATE POLICY "Allow all operations on presupuestos" ON presupuestos FOR ALL USING (true);
CREATE POLICY "Allow all operations on ticket_splits" ON ticket_splits FOR ALL USING (true);

-- Insert default data
INSERT INTO categorias (categoria, subcategorias, usuario) VALUES
  ('Alimentación', ARRAY['Supermercado', 'Restaurantes', 'Comida rápida', 'Café'], 'default'),
  ('Transporte', ARRAY['Gasolina', 'Transporte público', 'Taxi/Uber', 'Mantenimiento'], 'default'),
  ('Servicios', ARRAY['Electricidad', 'Agua', 'Internet', 'Teléfono', 'Gas'], 'default'),
  ('Entretenimiento', ARRAY['Cine', 'Streaming', 'Deportes', 'Libros'], 'default'),
  ('Salud', ARRAY['Médico', 'Medicinas', 'Dentista', 'Seguro médico'], 'default'),
  ('Oficina', ARRAY['Material de oficina', 'Software', 'Equipos', 'Servicios'], 'default')
ON CONFLICT (categoria) DO NOTHING;

INSERT INTO alias_proveedor (texto, categoria, subcategoria, usuario) VALUES
  ('oxxo', 'Alimentación', 'Comida rápida', 'default'),
  ('pemex', 'Transporte', 'Gasolina', 'default'),
  ('seven eleven', 'Alimentación', 'Comida rápida', 'default'),
  ('shell', 'Transporte', 'Gasolina', 'default')
ON CONFLICT (texto) DO NOTHING;

INSERT INTO plantillas_gasto (nombre, categoria, subcategoria, metodo_pago, etiquetas, moneda, tipo_default, usuario) VALUES
  ('Gasolina', 'Transporte', 'Gasolina', 'Tarjeta', ARRAY['combustible'], 'MXN', 'personal', 'default'),
  ('Comida de trabajo', 'Alimentación', 'Restaurantes', 'Efectivo', ARRAY['trabajo', 'comida'], 'MXN', 'empresarial', 'default')
ON CONFLICT (nombre) DO NOTHING;

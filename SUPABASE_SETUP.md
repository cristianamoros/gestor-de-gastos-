# Configuración de Supabase para PWA de Gastos

## Pasos para conectar a Supabase:

### 1. Crear proyecto en Supabase
1. Ve a [supabase.com](https://supabase.com) y crea una cuenta
2. Crea un nuevo proyecto
3. Espera a que se complete la configuración

### 2. Obtener las variables de entorno
1. En tu proyecto de Supabase, ve a **Settings** > **API**
2. Copia los siguientes valores:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### 3. Configurar variables de entorno en Vercel
1. Ve a tu proyecto en Vercel
2. Navega a **Settings** > **Environment Variables**
3. Agrega las siguientes variables:
   \`\`\`
   NEXT_PUBLIC_SUPABASE_URL=tu_project_url_aqui
   NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_anon_key_aqui
   \`\`\`

### 4. Ejecutar el script de base de datos
1. En Supabase, ve a **SQL Editor**
2. Crea una nueva query
3. Copia y pega todo el contenido de `scripts/supabase-complete-schema.sql`
4. Ejecuta el script (botón **Run**)

### 5. Verificar la configuración
- La aplicación detectará automáticamente las variables de entorno
- Si están configuradas correctamente, verás el ícono de sincronización en la app
- Los datos se sincronizarán automáticamente cuando estés online

## Características sin autenticación:
- Todos los datos se almacenan con `usuario = 'default'`
- No hay login/logout
- Acceso público a todas las funciones
- Sincronización automática en segundo plano
- Funciona completamente offline

## Estructura de datos:
- **gastos**: Expenses principales con OCR
- **categorias**: Categorías personalizables
- **alias_proveedor**: Aliases para proveedores
- **plantillas_gasto**: Plantillas reutilizables
- **presupuestos**: Control de presupuestos
- **ticket_splits**: División de gastos
- **configuracion**: Configuración de la app

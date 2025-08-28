# Gestor de Gastos PWA

Una aplicación web progresiva (PWA) para gestionar gastos personales y empresariales, construida con Next.js, TypeScript, Tailwind CSS, Zustand y Dexie.

## Características

- ✅ **Offline-first**: Funciona completamente sin conexión a internet
- ✅ **PWA instalable**: Se puede instalar como aplicación nativa
- ✅ **Sincronización opcional**: Sincroniza con Supabase cuando hay conexión
- ✅ **Gestión de gastos**: Crear, editar, eliminar y filtrar gastos
- ✅ **Captura de tickets con OCR**: Tomar fotos de recibos y extraer datos automáticamente
- ✅ **Exportación**: Exportar datos a CSV y JSON
- ✅ **Categorías personalizables**: Gestionar categorías y subcategorías
- ✅ **Múltiples monedas**: Soporte para MXN, USD y EUR
- ✅ **Plantillas y aliases**: Automatización inteligente de entrada de datos
- ✅ **División de gastos**: Dividir gastos entre múltiples participantes
- ✅ **Presupuestos**: Seguimiento de presupuestos mensuales por categoría

## Scripts

\`\`\`bash
# Desarrollo
npm run dev

# Construcción
npm run build

# Producción
npm run start

# Linting
npm run lint
\`\`\`

## Configuración de Variables de Entorno (Opcional)

Para habilitar la sincronización con Supabase, configura estas variables de entorno:

\`\`\`env
NEXT_PUBLIC_SUPABASE_URL=tu_url_de_supabase
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_clave_anonima_de_supabase
\`\`\`

Si no se configuran estas variables, la aplicación funcionará completamente en modo local.

## Configuración de Supabase

Si decides usar Supabase para sincronización:

1. Crea un proyecto en [Supabase](https://supabase.com)
2. Ejecuta el script SQL en `scripts/supabase-schema-v2.sql` en el editor SQL de Supabase
3. Ejecuta el script SQL en `scripts/supabase-ocr-schema.sql` para agregar campos OCR
4. Configura las variables de entorno mencionadas arriba

## Configuración OCR (Requerido)

Para que funcione la captura de tickets con OCR, debes descargar los modelos de idioma:

### Modelos de Tesseract.js

Descarga y coloca estos archivos en `/public/tessdata/`:

- **Español**: [spa.traineddata.gz](https://github.com/tesseract-ocr/tessdata/raw/main/spa.traineddata)
- **Inglés**: [eng.traineddata.gz](https://github.com/tesseract-ocr/tessdata/raw/main/eng.traineddata)

\`\`\`bash
# Crear directorio
mkdir -p public/tessdata

# Descargar modelos (ejemplo con curl)
curl -L https://github.com/tesseract-ocr/tessdata/raw/main/spa.traineddata -o public/tessdata/spa.traineddata.gz
curl -L https://github.com/tesseract-ocr/tessdata/raw/main/eng.traineddata.gz -o public/tessdata/eng.traineddata.gz
\`\`\`

### Limitaciones OCR

- **Tamaño máximo**: 8MB por imagen (se rechaza automáticamente)
- **Procesamiento**: Las imágenes se redimensionan a máximo 1500px y se convierten a WebP
- **Idiomas**: Español + Inglés simultáneamente para mejor precisión
- **Offline**: Los modelos se cargan localmente, funciona sin internet

## Instalación como PWA

### En dispositivos móviles:
- **Android (Chrome)**: Toca el menú (⋮) → "Instalar aplicación"
- **iOS (Safari)**: Toca el botón compartir → "Agregar a pantalla de inicio"

### En escritorio:
- **Chrome/Edge**: Busca el ícono de instalación en la barra de direcciones
- **La aplicación mostrará automáticamente un prompt de instalación**

## Uso Offline

La aplicación está diseñada para funcionar completamente sin conexión:

- Todos los gastos se almacenan localmente en IndexedDB
- Las imágenes se guardan como objetos blob locales
- Los filtros y búsquedas funcionan sobre datos locales
- La exportación genera archivos desde datos locales
- **OCR funciona offline** una vez descargados los modelos

## Captura de Tickets con OCR

### Flujo de uso:

1. **Capturar**: Toma foto del ticket desde "Nuevo Gasto" → "Capturar Ticket"
2. **Procesamiento**: La imagen se procesa automáticamente con OCR
3. **Revisión**: Revisa los datos extraídos con indicadores de confianza:
   - 🟢 **Verde (85%+)**: Alta confianza
   - 🟡 **Amarillo (70-84%)**: Revisar recomendado  
   - 🔴 **Rojo (<70%)**: Verificar requerido
4. **Confirmación**: Edita si es necesario y guarda

### Datos extraídos automáticamente:

- **Total**: Busca patrones de montos cerca de "TOTAL", "IMPORTE", etc.
- **Fecha**: Detecta formatos DD/MM/YYYY, YYYY-MM-DD
- **Proveedor**: Primera línea en mayúsculas o con "S.A.", "S. de R.L."
- **Método de pago**: EFECTIVO, DÉBITO, CRÉDITO, VISA, MASTERCARD
- **Categoría**: Sugerencias basadas en aliases y palabras clave

### Consejos para mejores resultados:

- Asegúrate de que el ticket esté bien iluminado
- Mantén el ticket plano y sin arrugas
- Centra el ticket en la imagen
- Evita sombras sobre el texto

## Sincronización

Cuando hay variables de entorno de Supabase configuradas:

- Los gastos se sincronizan automáticamente en segundo plano
- Las imágenes se comprimen y suben como WebP a Supabase Storage
- Se muestra el estado de sincronización (Subido/Pendiente)
- Los datos OCR (texto, confianza, versión) se sincronizan
- La sincronización ocurre al conectarse, cambiar de pestaña, o cada 5 minutos

## Estructura del Proyecto

\`\`\`
├── app/                    # Rutas de Next.js App Router
│   ├── config/            # Página de configuración
│   ├── exportar/          # Página de exportación
│   ├── historial/         # Página de historial
│   ├── nuevo/             # Página para crear gastos
│   │   └── ticket/        # Flujo de captura OCR
│   └── layout.tsx         # Layout principal
├── components/            # Componentes React
│   ├── ui/               # Componentes de UI base
│   └── ...               # Componentes específicos
├── lib/                  # Lógica de negocio
│   ├── db/               # Capa de base de datos (Dexie)
│   ├── ocr/              # Sistema OCR (Tesseract.js)
│   ├── store/            # Estado global (Zustand)
│   ├── sync/             # Sistema de sincronización
│   └── utils/            # Utilidades (procesamiento de imágenes)
├── public/               # Archivos estáticos
│   ├── tessdata/         # Modelos OCR (descargar manualmente)
│   ├── manifest.json     # Manifiesto PWA
│   └── *.png            # Iconos de la aplicación
└── scripts/              # Scripts de base de datos
\`\`\`

## Tecnologías Utilizadas

- **Next.js 14**: Framework React con App Router
- **TypeScript**: Tipado estático
- **Tailwind CSS**: Estilos utilitarios
- **Zustand**: Gestión de estado
- **Dexie**: Base de datos IndexedDB
- **Tesseract.js**: OCR para extracción de texto
- **Supabase**: Base de datos y storage (opcional)
- **next-pwa**: Configuración PWA

## Criterios de Aceptación Cumplidos

✅ Crear gastos manuales y con ticket - ambos aparecen en historial y se exportan
✅ **OCR funciona offline** con modelos locales en `/public/tessdata/`
✅ **Captura de tickets** con procesamiento automático y revisión asistida
✅ **Parsing heurístico** extrae total, fecha, proveedor, método de pago
✅ **Indicadores de confianza** con colores para campos que requieren revisión
✅ **Guardado local/online** con outbox y sincronización de imágenes WebP
✅ Botón "Instalar aplicación" funciona y se oculta tras instalar
✅ Funciona offline: crear y consultar gastos sin internet
✅ Sincronización automática cuando hay variables de entorno configuradas
✅ No hay llamadas a endpoints de autenticación de Supabase
✅ PWA completamente instalable con service worker
✅ Exportación CSV con todos los campos del modelo incluyendo datos OCR
✅ Gestión completa de categorías, plantillas, aliases y presupuestos

## Solución de Problemas

### OCR no funciona:
- Verifica que los archivos `.traineddata.gz` estén en `/public/tessdata/`
- Revisa la consola del navegador para errores de carga de modelos
- Asegúrate de que la imagen sea menor a 8MB

### Imagen no se procesa:
- Verifica que el navegador soporte `capture="environment"`
- Prueba con una imagen más pequeña o mejor iluminada
- Usa el botón "Volver a intentar OCR" si falla

### Sincronización no funciona:
- Verifica las variables de entorno de Supabase
- Ejecuta los scripts SQL en el orden correcto
- Revisa la consola para errores de conexión

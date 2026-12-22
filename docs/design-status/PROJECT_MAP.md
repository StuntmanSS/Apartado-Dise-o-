# PROJECT_MAP.md — SHITBID AUTOSUBASTAS

> **Propósito del documento:** Mapa técnico fiel del estado actual del proyecto de diseño y prototipo funcional de **SHITBID AUTOSUBASTAS**, destinado a revisión técnica y funcional externa. No describe funcionalidades futuras ni arquitectura no implementada.

---

## 1. Tecnologías utilizadas

| Capa / Ámbito | Tecnología | Versión (`package.json`) | Uso actual real |
| :--- | :--- | :--- | :--- |
| **Librería UI** | React (`react`, `react-dom`) | `^19.0.1` | SPA cliente completa con componentes funcionales y hooks (`useState`, `useEffect`, `useMemo`, `useRef`, `useCallback`). |
| **Lenguaje** | TypeScript | `^7.0.2` | Tipado estático completo (`src/types.ts`, `tsconfig.json`, comprobación vía `npm run lint` → `tsc --noEmit`). |
| **Bundler / Dev Server** | Vite + `@vitejs/plugin-react` | `^8.3.0` / `^6.1.1` | Empaquetado y servidor local en puerto `3000` (`vite --port=3000 --host=0.0.0.0`). |
| **Estilos** | Tailwind CSS v4 + `@tailwindcss/vite` | `^4.3.3` | Clases utilitarias en JSX + tema/fuentes mínimas en `src/index.css`. |
| **Iconografía** | `lucide-react` | `^0.546.0` | Todos los iconos de interfaz (navegación, filtros, formularios, tarjetas, modales). |
| **Tipografías** | Google Fonts (`Kanit`, `Plus Jakarta Sans`) | CDN (`index.html`) | `Plus Jakarta Sans` como fuente principal y `Kanit` (cursiva/negrita) para el logotipo `.font-logo`. |
| **Compresión de imágenes** | HTML5 Canvas API + `createImageBitmap` + `FileReader` | Nativa del navegador | Módulo propio `src/utils/imageCompressor.ts` para comprimir fotos en cliente a WebP/JPEG antes de guardarlas en estado/`localStorage`. |
| **Captura de cámara** | `navigator.mediaDevices.getUserMedia` + `<input type="file" capture="environment">` | Nativa del navegador | Implementado en `src/components/publish/PhotoUploadBox.tsx`. |

### Dependencias presentes en `package.json` **NO utilizadas actualmente** en `src/`
Las siguientes dependencias provienen de la plantilla base del entorno, figuran instaladas en `package.json`, pero **no tienen ninguna importación ni ejecución activa** en el código actual de la aplicación:
- `@google/genai` (`^2.4.0`) — No existe integración ni llamadas a Gemini (solo hay variables de entorno definidas en `vite.config.ts` y `.env.example`).
- `express` (`^4.21.2`) y `@types/express` (`^4.17.21`) — No existe `server.ts` ni servidor backend Express.
- `dotenv` (`^17.2.3`) — Sin servidor Node propio que lo consuma.
- `tsx` (`^4.21.0`), `esbuild` (`^0.25.0`), `autoprefixer` (`^10.4.21`) — Herramientas de plantilla sin invocación activa en scripts de producción (`dev` usa `vite` directamente).

---

## 2. Estructura de carpetas

```text
/
├── index.html                           # Punto de entrada HTML, meta tags y carga de Google Fonts
├── metadata.json                        # Metadatos del applet (nombre, descripción, permisos cámara)
├── package.json                         # Scripts npm y dependencias
├── tsconfig.json                        # Configuración de TypeScript
├── vite.config.ts                       # Configuración de Vite, Tailwind y alias @
├── .env.example                         # Plantilla de variables de entorno (GEMINI_API_KEY, APP_URL)
├── docs/
│   └── design-status/                   # Documentación del estado actual del proyecto (estos 4 archivos)
│       ├── PROJECT_MAP.md
│       ├── CURRENT_STATUS.md
│       ├── MOCK_DATA.md
│       └── PENDING_WORK.md
├── public/
│   └── assets/
│       └── aistudio/                    # 8 archivos adjuntos de conversación (ninguno importado en código)
└── src/
    ├── main.tsx                         # Montaje de React en #root
    ├── index.css                        # Importación de Tailwind v4 y clases base (.font-logo, .pb-safe, .no-scrollbar)
    ├── types.ts                         # Todos los tipos e interfaces TypeScript del dominio (373 líneas)
    ├── App.tsx                          # Componente raíz, estado global, máquina de navegación y persistencia localStorage (947 líneas)
    ├── assets/
    │   └── images/                      # 75 imágenes .jpg (62 referenciadas activamente, 13 sin uso en disco)
    ├── components/                      # Componentes reutilizables generales (8 archivos)
    │   ├── BottomNav.tsx
    │   ├── DemoSessionBar.tsx
    │   ├── LoginPromptModal.tsx
    │   ├── PendingDesignNotice.tsx
    │   ├── ShitbidLogo.tsx
    │   ├── TopHeader.tsx
    │   ├── VehicleCard.tsx
    │   ├── VehicleInspectionBlueprints.tsx
    │   └── publish/                     # Componentes específicos del asistente de publicación (6 archivos)
    │       ├── AccordionSection.tsx
    │       ├── AdaptiveProgressBar.tsx
    │       ├── CamaroSilhouettes.tsx
    │       ├── FormControls.tsx
    │       ├── PhotoUploadBox.tsx
    │       └── VerificationGateModal.tsx
    ├── data/                            # Catálogos y datos ficticios locales (5 archivos)
    │   ├── catalogData.ts
    │   ├── exampleAuctionDraft.ts
    │   ├── exampleCatalogDrafts.ts
    │   ├── expandedCatalog.ts
    │   └── vehicles.ts
    ├── screens/                         # Pantallas principales (9 archivos)
    │   ├── AdminReviewScreen.tsx
    │   ├── BidsScreen.tsx
    │   ├── FavoritesScreen.tsx
    │   ├── HomeScreen.tsx
    │   ├── LoginScreen.tsx
    │   ├── PendingScreen.tsx
    │   ├── ProfileScreen.tsx
    │   ├── SearchScreen.tsx
    │   ├── VehicleDetailScreen.tsx
    │   └── publish/                     # Pantallas y pasos del asistente de publicación (12 archivos)
    │       ├── CatalogSelectorBlock.tsx
    │       ├── CategorySelectionScreen.tsx
    │       ├── FinalReviewStep.tsx
    │       ├── MaintenanceBlock.tsx
    │       ├── ProjectStep2PhotosVideo.tsx
    │       ├── ProjectStep3State.tsx
    │       ├── PublishSubmittedScreen.tsx
    │       ├── PublishWizardScreen.tsx
    │       ├── Step1VehicleData.tsx
    │       ├── Step2ExteriorWheels.tsx
    │       ├── Step3Interior.tsx
    │       ├── Step4EngineMechanics.tsx
    │       └── Step5VideoDescription.tsx  (Nota: 13 archivos en total dentro de src/screens/publish/)
    └── utils/                           # Utilidades puras (3 archivos)
        ├── imageCompressor.ts
        ├── listingFormatters.ts
        └── publishScoring.ts
```

> **Conteo exacto de archivos de código en `src/`:** 48 archivos (`.ts`, `.tsx`, `.css`).

---

## 3. Archivos principales y configuración

| Archivo | Rol y responsabilidades clave |
| :--- | :--- |
| `index.html` | Declara `<title>SHITBID AUTOSUBASTAS</title>`, metadatos OG/description, carga de Google Fonts (`Kanit` y `Plus Jakarta Sans`) y monta `/src/main.tsx`. |
| `metadata.json` | Nombre `"SHITBID AUTOSUBASTAS"`, descripción del prototipo y `requestFramePermissions: ["camera"]` (permiso de cámara para la toma guiada de fotografías). |
| `vite.config.ts` | Configura `@vitejs/plugin-react` y `@tailwindcss/vite`, alias `@ -> .`, desactiva HMR vía `DISABLE_HMR` y expone `process.env.GEMINI_API_KEY` (no usada en el código actual). |
| `src/main.tsx` | Monta `<App />` sobre `#root` con `createRoot` e importa `src/index.css`. |
| `src/index.css` | Carga `@import "tailwindcss";`, define `Plus Jakarta Sans` global, `.font-logo` (`Kanit`), `.pb-safe` (safe-area móvil) y `.no-scrollbar`. |
| `src/types.ts` | Define los 16 `ScreenId`, `VerificationStatus`, `PublishCategory`, `AdminReviewStatus`, `Vehicle`, `DemoUser`, `UploadedPhoto`, `WheelSpec`, `InteriorStates`, `ProjectStateData`, `PublishDraft` (estructura íntegra de ficha) y `AdminSubmission`. |
| `src/App.tsx` | Orquesta todo el estado global en cliente: usuario simulado (`user`), favoritos (`favoriteIds`), borrador activo (`publishDraft`), expedientes de revisión (`submissions`), pantalla activa (`activeScreen`), pantalla previa (`previousScreen`), vehículo seleccionado (`selectedVehicleId`), temporizador global de 1 segundo (`remainingByVehicle`), control de intención pendiente post-login (`pendingIntent`) y compuerta de verificación (`showVerificationGate`). |

---

## 4. Componentes

### 4.1 Componentes generales (`src/components/`)

| Archivo | Componente(s) | Función principal | Pantallas que lo utilizan |
| :--- | :--- | :--- | :--- |
| `src/components/TopHeader.tsx` | `TopHeader` | Barra superior fija con campo de búsqueda (`Buscar en Shitbid`), botón de retroceso en búsqueda y botón `ACCEDER` cuando no hay sesión. **No muestra el logotipo** (el logo solo aparece en `LoginScreen`). | Renderizado global en `App.tsx`. |
| `src/components/DemoSessionBar.tsx` | `DemoSessionBar` | Barra superior auxiliar de prototipo para alternar sesión (`Visitante` / `Identificado`), estado de verificación (`Verificado` / `Pendiente` / `No verificado`) y abrir `Revisión Admin (N)`. | Renderizado global en `App.tsx`. |
| `src/components/BottomNav.tsx` | `BottomNav` | Barra inferior fija de 5 pestañas (`Inicio`, `Favoritos`, botón central elevado `+ Subastar`, `Mis pujas`, `Perfil`). Incluye detección de foco/teclado móvil (`visualViewport`) para ocultarse automáticamente al escribir. | Renderizado global en `App.tsx`. |
| `src/components/VehicleCard.tsx` | `VehicleCard` | Tarjeta de vehículo en cuadrícula (foto `aspect-[3/4]`, botón corazón de favorito, nombre, `PUJA ACTUAL` o `PUJA DE SALIDA` y bloque `TIEMPO RESTANTE` o `EMPIEZA EN` con alerta roja `< 24h`). | `HomeScreen`, `FavoritesScreen`. |
| `src/components/VehicleInspectionBlueprints.tsx` | `VehicleInspectionBlueprints` | Dos plantillas SVG interactivas basadas en la silueta cenital de un **Chevrolet Camaro de 4ª generación**: (1) *Vista general, exterior, interior y motor* (15 puntos numerados) y (2) *Ruedas y daños declarados* (11 puntos numerados). Al pulsar un círculo abre un modal único con la foto o aviso naranja de imagen no incluida, con botón `X` de cierre. | `VehicleDetailScreen`. |
| `src/components/LoginPromptModal.tsx` | `LoginPromptModal` | Modal de aviso cuando un visitante intenta realizar una acción privada (favorito, publicar, pujar, abrir secciones privadas). Ofrece `Ir al acceso` o `Entrar como usuario demo`. | Renderizado global en `App.tsx`. |
| `src/components/PendingDesignNotice.tsx` | `PendingDesignNotice` | Bloque visual reutilizable de aviso «Pendiente de diseño» con botón opcional `VOLVER A INICIO`. | `BidsScreen`, `PendingScreen`, `VehicleDetailScreen` (rama fallback sin `listingDraft`). |
| `src/components/ShitbidLogo.tsx` | `ShitbidLogo` | Logotipo tipográfico `SHITBID` + `AUTOSUBASTAS` en variantes `onDark` y `onLight`. | Actualmente solo usado en `LoginScreen`. |

### 4.2 Componentes del flujo de publicación (`src/components/publish/`)

| Archivo | Componente(s) | Función principal | Pantallas que lo utilizan |
| :--- | :--- | :--- | :--- |
| `src/components/publish/AccordionSection.tsx` | `AccordionSection` | Tarjeta desplegable colapsable con contador de campos pendientes (`N pendientes`), estado `Completa` o texto de progreso personalizado. | `Step1VehicleData`, `Step2ExteriorWheels`, `Step3Interior`. |
| `src/components/publish/AdaptiveProgressBar.tsx` | `AdaptiveProgressBar`, `getStepsForCategory` | Barra paso a paso clicable (6 pasos para Usado/Clásico, 4 pasos para Proyecto) con barra lineal de avance respondido y porcentaje independiente de completitud de detalle. | `PublishWizardScreen`. |
| `src/components/publish/CamaroSilhouettes.tsx` | `CamaroSilhouette` | Generador de 24 siluetas SVG guía para las cajas de subida fotográfica (vistas exteriores del Camaro 4ª gen., 6 iconos específicos de daños, ruedas, interior, vano motor, documentos y proyecto libre). | `PhotoUploadBox`, `ProjectStep2PhotosVideo`. |
| `src/components/publish/FormControls.tsx` | `FieldLabel`, `OptionGrid`, `MultiSelectGrid`, `PrivacyDocNotice` | Controles de formulario homogéneos (etiquetas con asterisco obligatorio, parrillas de selección única y múltiple, aviso legal de ocultación de datos personales en documentación). | `CatalogSelectorBlock`, `Step1VehicleData`, `MaintenanceBlock`, `Step2ExteriorWheels`, `Step3Interior`, `Step4EngineMechanics`, `Step5VideoDescription`, `ProjectStep3State`, `FinalReviewStep`. |
| `src/components/publish/PhotoUploadBox.tsx` | `PhotoUploadBox` | Caja avanzada de carga fotográfica (798 líneas): admite cámara directa en vivo (`getUserMedia`) con guía de encuadre SVG, captura nativa móvil (`capture="environment"`), galería de archivos, flujo de solicitud de permisos en español, compresión automática (`compressImageFile` / `compressVideoFrame`), previsualización ampliada y placa simulada superpuesta `SHITBID AUTOSUBASTAS` para tapar matrícula (`maskPlate`). | `Step1VehicleData`, `MaintenanceBlock`, `Step2ExteriorWheels`, `Step3Interior`, `Step4EngineMechanics`. |
| `src/components/publish/VerificationGateModal.tsx` | `VerificationGateModal` | Modal de bloqueo al intentar publicar si el usuario está en estado `pending` o `unverified`, con botón `Simular cuenta verificada y continuar`. | Renderizado global en `App.tsx`. |

---

## 5. Pantallas y sistema de rutas / navegación

**Importante:** El proyecto **no utiliza librería de enrutamiento** (`react-router` no está instalado). Toda la navegación se gestiona mediante estado en memoria en `src/App.tsx`:
- `activeScreen: ScreenId`
- `previousScreen: ScreenId`
- `selectedVehicleId: string`
- **No hay sincronización con URL ni con el historial del navegador (`window.history`).** Recargar la página devuelve siempre a `'home'`.

### Mapa completo de `ScreenId` (`src/types.ts` y `src/App.tsx`)

| `ScreenId` | Componente de pantalla | Archivo | Requiere sesión (`PRIVATE_SCREENS`) | Forma de acceso actual |
| :--- | :--- | :--- | :--- | :--- |
| `'home'` | `HomeScreen` | `src/screens/HomeScreen.tsx` | No | Pantalla inicial por defecto; pestaña `Inicio` en `BottomNav`; botones `Volver a Inicio`. |
| `'search'` | `SearchScreen` | `src/screens/SearchScreen.tsx` | No | Foco o escritura en el buscador de `TopHeader`. |
| `'vehicle-detail'` | `VehicleDetailScreen` | `src/screens/VehicleDetailScreen.tsx` | No | Clic en cualquier `VehicleCard` (`HomeScreen`, `FavoritesScreen`) o resultado en `SearchScreen`. |
| `'favorites'` | `FavoritesScreen` | `src/screens/FavoritesScreen.tsx` | Sí | Pestaña `Favoritos` en `BottomNav`. |
| `'bids'` | `BidsScreen` | `src/screens/BidsScreen.tsx` | Sí | Pestaña `Mis pujas` en `BottomNav`. |
| `'profile'` | `ProfileScreen` | `src/screens/ProfileScreen.tsx` | Sí | Pestaña `Perfil` en `BottomNav`. |
| `'login'` | `LoginScreen` | `src/screens/LoginScreen.tsx` | No | Botón `ACCEDER` en `TopHeader` o botón `Ir al acceso` desde `LoginPromptModal`. |
| `'publish'` | *(Sin pantalla propia)* | — | Sí (listado en `PRIVATE_SCREENS`) | Declarado en `ScreenId` y `BottomNav`, pero al pulsar `+ Subastar` `App.tsx` redirige directamente a `'publish-category'` o `'publish-wizard'`. |
| `'publish-category'` | `CategorySelectionScreen` | `src/screens/publish/CategorySelectionScreen.tsx` | Sí + Verificado | Botón `+ Subastar` (sin categoría aún) o `+ AÑADIR VEHÍCULO` en `ProfileScreen`. |
| `'publish-wizard'` | `PublishWizardScreen` | `src/screens/publish/PublishWizardScreen.tsx` | Sí + Verificado | Tras seleccionar categoría; al reanudar borrador; o al abrir corrección desde `ProfileScreen` / `AdminReviewScreen`. |
| `'publish-submitted'` | `PublishSubmittedScreen` | `src/screens/publish/PublishSubmittedScreen.tsx` | Sí | Automáticamente tras pulsar `ENVIAR A REVISIÓN` en `FinalReviewStep`. |
| `'admin-review'` | `AdminReviewScreen` | `src/screens/AdminReviewScreen.tsx` | **No** *(abierto en demo)* | Botón `Revisión Admin (N)` en `DemoSessionBar`, desde `ProfileScreen` o desde `PublishSubmittedScreen`. |
| `'bid-pending'` | `PendingScreen` | `src/screens/PendingScreen.tsx` | Sí | Botón `Pujar ahora` / `Pujar por este vehículo` en `VehicleDetailScreen`. |
| `'recover-password'` | `PendingScreen` | `src/screens/PendingScreen.tsx` | No | Botón `Recuperar contraseña` en `LoginScreen`. |
| `'register'` | `PendingScreen` | `src/screens/PendingScreen.tsx` | No | Botón `Registro` en `LoginScreen`. |

### Subpantallas internas del asistente (`PublishWizardScreen.tsx`)
- **Flujo Usado / Clásico (6 pasos):**
  1. `Step1VehicleData.tsx` (contiene `CatalogSelectorBlock.tsx` y `MaintenanceBlock.tsx`)
  2. `Step2ExteriorWheels.tsx`
  3. `Step3Interior.tsx`
  4. `Step4EngineMechanics.tsx`
  5. `Step5VideoDescription.tsx`
  6. `FinalReviewStep.tsx`
- **Flujo Proyecto (4 pasos):**
  1. `Step1VehicleData.tsx` (recortado a Identificación + Documentación)
  2. `ProjectStep2PhotosVideo.tsx`
  3. `ProjectStep3State.tsx`
  4. `FinalReviewStep.tsx` (incluye caja de descripción completa del proyecto)

---

## 6. Utilidades y datos (`src/utils/` y `src/data/`)

| Archivo | Funciones / Exportaciones principales | Propósito |
| :--- | :--- | :--- |
| `src/utils/imageCompressor.ts` | `compressImageFile`, `compressVideoFrame` | Redimensiona y recomprime imágenes de cámara/galería (objetivo ~145 KB, máx. 1280 px o 1400 px en documentos, salida WebP con fallback JPEG) respetando orientación EXIF mediante `createImageBitmap`. |
| `src/utils/listingFormatters.ts` | `formatCategoryLabel`, `formatFuelLabel`, `formatTransmissionLabel`, `formatYesNoUnknown`, `formatOriginLabel`, `formatTrafficStatus`, `formatDocumentalStatus`, `formatEnvironmentalLabel`, `formatItvStatus`, `formatYearMonth`, `formatInteriorState`, `formatMileageNumber`, `formatMileageType`, `formatPreviousUse`, `formatIsoDateEs` | Traduce códigos internos de `PublishDraft` a etiquetas legibles y tonos semánticos (`ok` / `warn` / `bad` / `neutral`) en `VehicleDetailScreen`. |
| `src/utils/publishScoring.ts` | `computeDocumentalStatus`, `computeVeracityDigest`, `evaluatePublishDraft` | Calcula el semáforo documental automático (`verde`/`naranja`/`rojo`), el digest de cambios sustanciales para forzar re-aceptación de veracidad, el porcentaje de avance, el de completitud y el nivel de verificación simulado. |
| `src/data/vehicles.ts` | `INITIAL_VEHICLES` (14 vehículos), `URGENT_AUCTION_THRESHOLD_SECONDS`, `isCountdownUrgent`, `formatEuro`, `formatCountdown` | Listado maestro de subastas ficticias (11 activas + 3 próximamente) y formateadores de moneda y cuenta atrás. |
| `src/data/exampleAuctionDraft.ts` | `PONTIAC_FIREBIRD_EXAMPLE_DRAFT` | Ficha completa ficticia del Pontiac Firebird 3.4 V6 (1994) con 11 fotos propias del mismo coche. |
| `src/data/exampleCatalogDrafts.ts` | 13 constantes `*_DRAFT` (`RENAULT_MEGANE_USED_DRAFT`, `FORD_FOCUS_USED_DRAFT`, etc.) | Fichas completas ficticias para los otros 13 vehículos de `INITIAL_VEHICLES`. |
| `src/data/catalogData.ts` | `CATEGORY_CARDS`, `SHITBID_LOCAL_CATALOG`, `VERACITY_TEXT_VERSION`, `VERACITY_STATEMENT_PARAGRAPHS`, `createEmptyWheel`, `createEmptyPublishDraft`, `createSeedAdminSubmission` | Tarjetas de categoría, textos legales de veracidad, constructores de borrador vacío y expediente semilla (`PUB-DEMO-131`). |
| `src/data/expandedCatalog.ts` | `EXPANDED_CATALOG_MAKES` | Catálogo jerárquico local en TypeScript con **43 marcas, 156 modelos, 198 generaciones, 201 versiones y 579 motorizaciones** verificadas. |

---

## 7. Recursos gráficos

### 7.1 Carpeta `src/assets/images/` (75 archivos `.jpg`)
- **62 archivos utilizados activamente** en el código:
  - 1 ilustración de estado vacío de Favoritos (`favoritos_oso_camaro.jpg`, usada en `FavoritesScreen.tsx`).
  - 3 portadas de categoría para `CategorySelectionScreen` (`cat_accord_tourer_2005_*.jpg`, `cat_seat124_ranchera_*.jpg`, `cat_kadett_gsi_rojo_*.jpg`).
  - 11 fotografías dedicadas del Pontiac Firebird (`pontiac_firebird_*.jpg`, `fb_*.jpg`).
  - Fotografías principales, vistas y detalles compartidos para los otros 13 vehículos (`used_*`, `classic_*`, `project_*`, `cat_*`, `detail_*`).
- **13 archivos en disco NO referenciados** por ningún archivo de código actual (restos de iteraciones previas de diseño):
  - `bmw_serie_3_1797874832057.jpg`, `chevrolet_camaro_1797874828895.jpg`, `ford_mustang_1797874830357.jpg`, `jeep_cherokee_xj_1797874833308.jpg`, `subaru_impreza_1797874830424.jpg`
  - `cat_clasico_1797894523476.jpg`, `cat_golf5_gti_21_1797898611251.jpg`, `cat_proyecto_1797894522116.jpg`, `cat_usado_seminuevo_1797894521909.jpg`
  - `tortuga_derrape_mascota_1797900793355.jpg`, `tortuga_derrape_triste_1797900906714.jpg`, `tortuga_favoritos_triste_1797901028199.jpg`, `tortuga_ochentera_favoritos_1797935401817.jpg`

### 7.2 Carpeta `public/assets/aistudio/` (8 archivos)
Contiene 8 archivos adjuntos de sesiones de diseño (capturas de pantalla y referencias). **Ninguno está importado ni referenciado en el código fuente.**

### 7.3 Gráficos vectoriales embebidos (SVG en código)
- `src/components/publish/CamaroSilhouettes.tsx`: 24 siluetas SVG en línea para el asistente fotográfico.
- `src/components/VehicleInspectionBlueprints.tsx`: 2 planos interactivos SVG del Camaro 4ª generación (vista general + vista de ruedas/daños).

---

## 8. Sistemas de almacenamiento

No existe base de datos ni backend. Toda la persistencia actual es local en el navegador mediante `window.localStorage`:

| Clave `localStorage` | Archivo donde se gestiona | Contenido almacenado | Comportamiento / Límite |
| :--- | :--- | :--- | :--- |
| `shitbid_proto_user_v1` | `src/App.tsx` | Objeto `DemoUser` (`email`, `displayName`, `keepSignedIn`, `verificationStatus`). | Solo se persiste si `keepSignedIn === true`; se borra al cerrar sesión o cambiar a `Visitante`. |
| `shitbid_proto_favorites_v1` | `src/App.tsx` | Array `string[]` de IDs de vehículos favoritos. | Persiste al recargar; en pantalla solo se muestra si `isAuthenticated === true`. |
| `shitbid_proto_draft_v1` | `src/App.tsx` | Objeto `PublishDraft` único en curso (incluye fotos en base64 comprimido). | Captura silenciosamente errores de cuota `localStorage` si excede el límite del navegador. |
| `shitbid_proto_submissions_v1` | `src/App.tsx` | Array `AdminSubmission[]` de expedientes enviados a revisión. | Si está vacío o no existe, se inicializa automáticamente con `createSeedAdminSubmission()` (`PUB-DEMO-131`). |
| `shitbid_mobile_photo_permissions_v1` | `src/components/publish/PhotoUploadBox.tsx` | Preferencia (`'granted'`) de permiso previo simulado en español para cámara/galería móvil. | Evita repetir el diálogo informativo previo en el mismo navegador. |

---

## 9. Servicios externos

| Servicio | Estado actual | Ubicación |
| :--- | :--- | :--- |
| **Google Fonts (`fonts.googleapis.com` / `fonts.gstatic.com`)** | **Activo** (único recurso externo en ejecución). | `index.html` |
| **Firebase (Auth / Firestore / Storage)** | **No integrado.** No existe configuración, SDK ni reglas. | — |
| **Pasarela de pagos / KYC / verificación de identidad** | **No integrado.** Verificación simulada en memoria y `localStorage`. | — |
| **API de subastas en tiempo real / WebSockets** | **No integrado.** Cuenta atrás ejecutada mediante `window.setInterval` local en `App.tsx`. | — |
| **YouTube Embed / API** | **No integrado.** El campo `youtubeUrl` solo guarda texto y muestra una vista previa simulada (sin `<iframe>` real). | `Step5VideoDescription.tsx`, `ProjectStep2PhotosVideo.tsx`, `FinalReviewStep.tsx` |
| **Gemini API (`@google/genai`)** | **No utilizado.** Paquete presente en `package.json` y clave en `.env.example`, sin llamadas en `src/`. | `package.json`, `vite.config.ts`, `.env.example` |

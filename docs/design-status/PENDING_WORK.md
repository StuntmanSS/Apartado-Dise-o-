# PENDING_WORK.md — SHITBID AUTOSUBASTAS

> **Propósito del documento:** Registro ordenado de tareas pendientes, errores verificados en el código actual y oportunidades de mejora de **SHITBID AUTOSUBASTAS**.
> **Separación estricta:** La **Sección 1** recoge exclusivamente hechos **comprobados** en los archivos del repositorio actual. La **Sección 2** recoge **recomendaciones, elementos a revisar visualmente y sospechas técnicas** que conviene validar durante las siguientes fases.

---

## 1. Problemas, errores y carencias COMPROBADOS en el proyecto actual

### 1.1 Pantallas que faltan o son solo placeholder
| Pantalla / Flujo | Situación comprobada | Trazabilidad |
| :--- | :--- | :--- |
| **Flujo de puja (`bid-pending`)** | Al pulsar pujar en un vehículo se renderiza `PendingScreen` («pendiente de diseño funcional»). No permite introducir importe, incrementar puja ni confirmar puja. | `src/App.tsx` (líneas 391–400, 882–892), `src/screens/PendingScreen.tsx`. |
| **Mis pujas (`bids`)** | Pantalla placeholder que solo muestra `PendingDesignNotice`. | `src/screens/BidsScreen.tsx`. |
| **Registro de usuario (`register`)** | Botón `Registro` en `LoginScreen` abre `PendingScreen`. | `src/App.tsx` (líneas 906–916), `src/screens/LoginScreen.tsx`. |
| **Recuperación de contraseña (`recover-password`)** | Botón `Recuperar contraseña` en `LoginScreen` abre `PendingScreen`. | `src/App.tsx` (líneas 894–904), `src/screens/LoginScreen.tsx`. |
| **Subasta finalizada / Adjudicación / Post-subasta** | No existe pantalla ni estado para subastas cerradas, resultado de adjudicación ni contacto entre ganador y vendedor. | Ausente en `src/types.ts` (`auctionStatus` solo admite `'live' \| 'upcoming'`). |
| **Centro de notificaciones** | No existe pantalla, campana ni lógica de notificaciones (sobrepuja, fin inminente, aprobación/corrección de anuncio). | Ausente en `TopHeader.tsx`, `BottomNav.tsx` y `src/screens/`. |
| **Perfil público de vendedor / Configuración de cuenta** | Los `@sellerHandle` de las fichas son texto plano sin vista de perfil ni valoraciones; `ProfileScreen` no tiene edición de datos de cuenta ni verificación documental real. | `src/screens/VehicleDetailScreen.tsx`, `src/screens/ProfileScreen.tsx`. |
| **Mis subastas (como vendedor)** | `ProfileScreen` solo muestra borrador y «Mis anuncios enviados a revisión», pero no un panel de subastas activas/finalizadas publicadas por el usuario. | `src/screens/ProfileScreen.tsx` (líneas 255–345). |

### 1.2 Errores y desajustes técnicos comprobados en el código
1. **Desajuste `itvStatus: 'exento'` vs `'exento_historico'` en cálculo del semáforo documental:**
   - `Step1VehicleData.tsx` (línea 360) guarda el valor `'exento'`.
   - `publishScoring.ts` → `computeDocumentalStatus` (línea 79) comprueba `draft.itvStatus === 'exento_historico'`.
   - **Efecto comprobado:** Un vehículo de alta con ficha técnica, permiso de circulación e ITV marcada como `'exento'` en el asistente nunca obtiene semáforo `verde` (cae en `naranja`).
2. **Desajuste entre las claves del asistente de publicación y los formateadores de `VehicleDetailScreen.tsx`:**
   - **`mileageType`:** `Step1VehicleData.tsx` (líneas 458–462) guarda `'real_conocido'`, `'indicado_sin_verificar'`, `'aproximado'`, `'cuadro_sustituido'`; mientras que `listingFormatters.ts` → `formatMileageType` (líneas 167–175) espera `'reales_verificables'`, `'marcados_cuadro'`, `'motor_sustituido'`.
   - **`previousUse`:** `Step1VehicleData.tsx` (líneas 670–682) guarda `'profesional'`, `'empresa'`, `'oficial'`, `'competicion'`, `'todoterreno'`, `'coleccion'`, `'otros'`; mientras que `listingFormatters.ts` → `formatPreviousUse` (líneas 177–188) solo mapea `'particular'`, `'empresa_flota'`, `'alquiler'`, `'taxi_vtc'`, `'autoescuela'`, `'circuito_competicion'`, `'desconocido'`.
   - **`centralLocking` y `alarm`:** `Step1VehicleData.tsx` (líneas 319–338) guarda `'funciona'`, `'parcialmente'`, `'si_funciona'`, `'si_no_funciona'`; mientras que `VehicleDetailScreen.tsx` (líneas 490–491) comprueba estrictamente `=== 'si'`.
   - **`serviceBook` e `invoices`:** `MaintenanceBlock.tsx` (líneas 81–100) guarda `'completo'`, `'incompleto'`, `'no_dispone'`, `'todas'`, `'algunas'`, `'ninguna'`; mientras que `VehicleDetailScreen.tsx` (líneas 516) los pasa por `formatYesNoUnknown()` (que solo mapea `'si'`, `'no'`, `'desconocido'`, `'parcial'`), mostrando cadenas crudas con guiones bajos en fichas creadas desde el wizard.
   - **`documentalStatus`:** El asistente de publicación nunca escribe `draft.documentalStatus` (lo calcula al vuelo mediante `computeDocumentalStatus(draft)` en `FinalReviewStep.tsx` y `AdminReviewScreen.tsx`), pero `VehicleDetailScreen.tsx` (línea 406) lee directamente `formatDocumentalStatus(draft.documentalStatus)`. Una ficha creada en el wizard y mostrada en `VehicleDetailScreen` mostraría «No especificado».
3. **Desajuste de fotografías de Proyecto (`projectPhotos`) entre asistente y ficha de detalle:**
   - `ProjectStep2PhotosVideo.tsx` guarda las fotos libres del proyecto en `draft.projectPhotos: UploadedPhoto[]` (sin rellenar `exteriorPhotos` ni `interiorPhotos`).
   - `VehicleDetailScreen.tsx` (`buildGalleryFromDraft`, líneas 110–173) y `VehicleInspectionBlueprints.tsx` solo leen `exteriorPhotos`, `interiorPhotos`, `enginePhotos` y `wheels`, **ignorando `draft.projectPhotos`**. (Los 4 proyectos ficticios de `exampleCatalogDrafts.ts` se ven hoy porque cargaron manualmente sus fotos en `exteriorPhotos`/`interiorPhotos`).
4. **Cálculo incompleto de `verificationPercent` en `ProfileScreen.tsx`:**
   - En `ProfileScreen.tsx` (línea 285) se llama a `evaluatePublishDraft(item.draft)` **sin pasar `item` como segundo parámetro (`submission`)**, a diferencia de `AdminReviewScreen.tsx` (línea 83), que sí pasa `evaluatePublishDraft(selected.draft, selected)`.
   - **Efecto comprobado:** Las comprobaciones que el administrador marca en `AdminReviewScreen` aumentan el porcentaje allí, pero en `ProfileScreen` nunca se reflejan.
5. **Expedientes aprobados en `AdminReviewScreen` no pasan a portada ni inician subasta:**
   - Cambiar un expediente a `approved` en `AdminReviewScreen.tsx` (línea 334) solo modifica el array `submissions` en `localStorage`; `INITIAL_VEHICLES` en `App.tsx` es una constante estática inmutable y no se añade el vehículo aprobado ni se arranca una subasta.
6. **`AdminReviewScreen.tsx` no muestra las fotografías adjuntas del expediente:**
   - En la vista de revisión (líneas 234–235), solo se muestran contadores numéricos de fotos documentales (`{d.fichaTecnicaPhotos.length} foto`) y no se renderiza ninguna galería de fotos del vehículo ni de documentos para inspección visual real del administrador.
7. **`AdminReviewScreen.tsx` no tiene protección de acceso:**
   - `'admin-review'` no está incluida en `PRIVATE_SCREENS` (`App.tsx`, líneas 47–56) y es accesible desde `DemoSessionBar` incluso en modo `Visitante`.
8. **Temporizadores llegan a `00:00:00` sin transición de estado:**
   - En `App.tsx` (líneas 187–199), `remainingByVehicle` decrementa hasta `0` y permanece en `0` indefinidamente. Las subastas `upcoming` nunca pasan a `live` y las `live` nunca finalizan.
9. **Fallback de temporizador en `FavoritesScreen`, `SearchScreen` y `VehicleDetailScreen`:**
   - `FavoritesScreen.tsx` (línea 57), `SearchScreen.tsx` (línea 77) y `App.tsx` (línea 775) usan `?? vehicle.initialRemainingSeconds` sin comprobar `auctionStatus === 'upcoming' ? vehicle.startsInSeconds` (a diferencia de `HomeScreen.tsx`, líneas 370–373). Hoy no falla en los 14 vehículos porque todos se inicializan en `remainingByVehicle`, pero fallaría al añadir vehículos dinámicamente.
10. **Búsqueda sensible a tildes y limitada solo al título:**
    - `SearchScreen.tsx` (línea 23) filtra únicamente con `v.name.toLowerCase().includes(normalized)` sin normalización NFD (buscar `megane` no encuentra `Renault Mégane III`) y sin buscar por provincia, código de subasta, categoría o motorización. Además no etiqueta visualmente los resultados `upcoming`.
11. **`ScreenId` `'publish'` huérfano:**
    - `'publish'` existe en `src/types.ts` (línea 4), `PRIVATE_SCREENS` (`App.tsx`, línea 49) y `BottomNav.tsx` (línea 109), pero no existe ningún bloque `{activeScreen === 'publish' && ...}` en `App.tsx`.

### 1.3 Funciones incompletas o pendientes ya definidas en el alcance de SHITBID
- **Selector de duración de subasta (3, 5 o 7 días recomendado):** Pendiente de incorporar en el asistente de publicación (pospuesto deliberadamente por decisión del proyecto).
- **Precio de salida / reserva y ubicación del vehículo en el asistente:** El wizard de publicación no pregunta ciudad/provincia ni precio de salida, pese a que `Vehicle` y `VehicleDetailScreen` sí muestran `location` y `currentBid`.
- **Reproductor de vídeo YouTube:** El wizard guarda `youtubeUrl` con un aviso de «vista previa simulada», pero `VehicleDetailScreen.tsx` no renderiza el vídeo ni enlace clicable.
- **Ocultación real de matrículas:** `maskPlate` en `PhotoUploadBox.tsx`, `ProjectStep2PhotosVideo.tsx` y `FinalReviewStep.tsx` superpone un `<div>` visual sobre la miniatura, pero no estampa ni pixeliza la matrícula en el archivo de imagen guardado (y `VehicleDetailScreen.tsx` tampoco renderiza esa superposición sobre las fotos de la galería).
- **Ordenación «Recién publicadas» (`newest`):** Actualmente ordena por mayor tiempo restante (`remainingByVehicle`), asumiendo que todas las subastas duran lo mismo; no existe campo `publishedAt` en `Vehicle`.
- **Filtros pendientes en portada y búsqueda:** No hay filtros por provincia/ubicación, rango de precio, año, kilometraje, combustible, cambio, ITV en vigor ni semáforo documental.

### 1.4 Navegación incompleta y botones sin acción real
- **Sin enrutamiento por URL ni botón Atrás del navegador:** Toda la navegación es estado en memoria (`activeScreen`); no se pueden compartir enlaces a un vehículo concreto ni usar el botón Atrás del móvil/navegador sin salir de la web.
- **Botones que redirigen a pantallas placeholder («Pendiente de diseño»):**
  - `Pujar ahora` / `Pujar por este vehículo` (`VehicleDetailScreen.tsx`) → `bid-pending`.
  - Pestaña `Mis pujas` (`BottomNav.tsx`) → `BidsScreen.tsx`.
  - `Recuperar contraseña` (`LoginScreen.tsx`) → `recover-password`.
  - `Registro` (`LoginScreen.tsx`) → `register`.
- **Elemento sin navegación:** `TopHeader.tsx` no incluye logotipo clicable para volver a Inicio (y `ShitbidLogo.tsx` solo se muestra en `LoginScreen.tsx`).

### 1.5 Limpieza de archivos y código redundante comprobado
- **13 imágenes huérfanas en `src/assets/images/`** que no se importan en ningún archivo (ver lista exacta en `PROJECT_MAP.md`, sección 7.1) y **8 adjuntos en `public/assets/aistudio/`** no referenciados en código.
- **Dependencias instaladas sin uso en `package.json`:** `@google/genai`, `express`, `@types/express`, `dotenv`, `tsx`, `esbuild`, `autoprefixer`.
- **Mapeo de etiquetas de categoría y etiqueta DGT repetido localmente:**
  - La traducción `used / classic / project` está duplicada manualmente en `AdaptiveProgressBar.tsx` (líneas 50–55), `FinalReviewStep.tsx` (líneas 41–46), `AdminReviewScreen.tsx` (líneas 87–92) y centralizada en `listingFormatters.ts` (`formatCategoryLabel`).
  - El mapa de etiquetas ambientales DGT se duplica en `FinalReviewStep.tsx` (líneas 282–289) respecto a `listingFormatters.ts` (`formatEnvironmentalLabel`).

---

## 2. Recomendaciones, revisiones visuales y sospechas a comprobar

> Los puntos siguientes **no son errores confirmados de compilación**, sino sospechas técnicas, aspectos de experiencia de usuario y puntos que conviene revisar en pruebas reales (especialmente en móvil).

### 2.1 Riesgos y sospechas técnicas a verificar
- **Cuota de `localStorage` con fotos comprimidas en base64:** Aunque `imageCompressor.ts` reduce cada foto a ~145 KB (aprox. ~195 KB en base64), un borrador completo de Usado/Clásico puede incluir hasta 26 fotos (7 exteriores + 6 daños + 5 ruedas + 9 interior + 5 motor + documentos = >30 slots), lo que rondaría **5–6 MB** y superaría el límite típico de `localStorage` (~5 MB en navegadores móviles). Actualmente `App.tsx` captura silenciosamente el error en `try/catch` sin avisar al usuario de que su borrador no se guardó.
- **Compresión de imágenes en iOS Safari (HEIC/HEIF) y `getUserMedia` dentro de iframes:** Conviene comprobar en iOS y Android reales tanto la apertura de cámara trasera en vivo (`PhotoUploadBox.tsx`) como la decodificación de archivos `.heic` desde galería.
- **Separación de favoritos por cuenta simulada:** Al cerrar sesión y entrar con otro correo simulado en el mismo navegador, se conservan los favoritos de `shitbid_proto_favorites_v1` del usuario anterior.
- **Consistencia de siluetas en el selector de daño y en las plantillas de inspección:** `VehicleInspectionBlueprints.tsx` utiliza siempre la silueta de un **Chevrolet Camaro de 4ª generación** independientemente de si el vehículo anunciado es un hatchback (Renault Mégane, Ford Focus, VW Golf), un utilitario clásico (SEAT 600, Renault 5) o un chasis desnudo (Opel Kadett). Conviene validar si se mantiene como silueta icónica de marca SHITBID o si en el futuro se adapta por carrocería.

### 2.2 Elementos que necesitan revisión visual y responsive
- **`DemoSessionBar` en móvil estrecho (`360px`):** Cuando el usuario está identificado, la barra superior de demostración renderiza 2 grupos de botones (`Visitante/Identificado` + `Verificado/Pendiente/No verificado`) más el botón `Revisión Admin (N)`, lo que puede ocupar 2 o 3 filas de alto por encima del contenido principal. En producción esta barra deberá retirarse o moverse a un panel oculto de QA.
- **Pestañas de `HomeScreen` en pantallas muy estrechas (`< 360px`):** Las 3 pestañas (`Usados N`, `Clásicos N`, `Proyectos N`) junto con el botón de filtro (`44px`) tienen espacio justo; conviene verificar que los textos no se trunquen excesivamente con contadores de dos dígitos.
- **Puntos numerados en `VehicleInspectionBlueprints.tsx` en pantallas pequeñas:** Los círculos (`r={23}` sobre `viewBox="0 0 800 460"`) se diseñaron más grandes para uso táctil con el dedo; conviene comprobar en móvil real si los puntos cercanos entre sí (especialmente en zonas laterales o de puertas/ruedas) mantienen un área táctil cómoda sin solaparse.
- **Ramas de texto de `VehicleDetailScreen.tsx` en móvil:** La ficha completa es muy extensa (1.642 líneas con múltiples tarjetas apiladas). Puede beneficiarse de navegación rápida por anclas o secciones colapsables para que el comprador llegue rápido a *Daños*, *Documentación* o *Mecánica* sin exceso de scroll.
- **Identidad de marca en portada:** Al no mostrarse `ShitbidLogo` en `TopHeader`, en la pantalla principal no aparece la marca SHITBID (solo el placeholder «Buscar en Shitbid» dentro del input). Conviene decidir si se incorpora el logo compacto en cabecera.
- **Fotografías reutilizadas en 13 de los 14 vehículos de ejemplo:** Varias vistas de interior, ruedas y daños se repiten entre vehículos distintos en `exampleCatalogDrafts.ts`; conviene tenerlo presente durante las revisiones de diseño para no confundirlo con un bug de galería.

### 2.3 Mejoras de experiencia de usuario recomendadas para fases posteriores
1. **Conectar el flujo de publicación con el de portada en modo prototipo:** Permitir que, al aprobar un expediente en `AdminReviewScreen`, el vehículo se inserte dinámicamente en el listado de subastas (con cuenta atrás predeterminada de 3, 5 o 7 días) para probar de principio a fin el protocolo completo de validación.
2. **Feedback al guardar borrador y avisos de límite de almacenamiento:** Mostrar un toast/confirmación breve al pulsar `Guardar borrador` y alertar si el navegador rechaza guardar por tamaño.
3. **Añadir vista de imágenes en `AdminReviewScreen`:** Mostrar al menos la portada, fotos de daños y documentos censurados en el expediente de revisión para poder auditar el cumplimiento de privacidad de matrículas y datos personales.
4. **Normalizar tildes en `SearchScreen` y ampliar campos indexados:** Buscar sobre marca, modelo, versión, generación, provincia y código de subasta, además de distinguir con badge las subastas `Próximamente`.
5. **Unificar diccionario de valores (enums) entre `Step1VehicleData`/`MaintenanceBlock`, `publishScoring.ts`, `listingFormatters.ts` y `VehicleDetailScreen.tsx`:** Evitará que cualquier anuncio creado desde el asistente muestre valores crudos o estados incorrectos en la ficha pública.
6. **Añadir confirmación antes de descartar un borrador en `ProfileScreen`:** Actualmente pulsar `Descartar` elimina el borrador en curso de forma inmediata sin paso de confirmación.

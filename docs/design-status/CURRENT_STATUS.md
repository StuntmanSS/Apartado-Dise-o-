# CURRENT_STATUS.md — SHITBID AUTOSUBASTAS

> **Propósito del documento:** Inventario fiel y trazable del estado actual de cada pantalla y funcionalidad de **SHITBID AUTOSUBASTAS**.
> **Criterio de evaluación:** En esta fase se está construyendo primero la experiencia visual y funcional en cliente. Que una pantalla use datos ficticios o `localStorage` en lugar de Firebase no implica que esté mal desarrollada; se clasifica fielmente según su grado de implementación real.

### Leyenda oficial de estados utilizada en este documento
1. `TERMINADO Y COMPROBADO`
2. `IMPLEMENTADO, SIN COMPROBAR`
3. `EN DESARROLLO`
4. `PROVISIONAL O SIMULADO`
5. `SOLO VISUAL`
6. `PENDIENTE`
7. `NO EXISTE`

---

## 1. Resumen ejecutivo

- **Porcentaje aproximado de desarrollo visual:** **No puede calcularse un porcentaje global exacto de producto** sin un inventario cerrado de pantallas finales pendientes (pujas en directo, checkout/adjudicación, chat, notificaciones, configuración de cuenta, registro y recuperación). Como referencia estrictamente verificable sobre las **14 pantallas renderizables definidas actualmente en `App.tsx`**:
  - **10 pantallas** tienen diseño visual y flujo funcional interactivo construido en cliente (`HomeScreen`, `SearchScreen`, `FavoritesScreen`, `VehicleDetailScreen`, `LoginScreen`, `ProfileScreen`, `CategorySelectionScreen`, `PublishWizardScreen` con sus 8 vistas de pasos, `PublishSubmittedScreen`, `AdminReviewScreen`).
  - **4 pantallas** son únicamente avisos de «Pendiente de diseño» (`BidsScreen`, `bid-pending`, `register`, `recover-password`).
  - Adicionalmente, hay funcionalidades núcleo de subastas que directamente **no existen** todavía (motor de puja, historial de pujas, adjudicación, notificaciones, mensajería, configuración de cuenta y publicación real desde aprobación admin).
- **Número de pantallas existentes:** **14 pantallas renderizables** en `src/App.tsx` (11 archivos de pantalla dedicados + 3 pantallas servidas mediante `PendingScreen.tsx`). Además, `ScreenId` declara `'publish'` sin rama de renderizado propia, y `PublishWizardScreen.tsx` agrupa **8 módulos de paso** (`Step1VehicleData` con `CatalogSelectorBlock` y `MaintenanceBlock`, `Step2ExteriorWheels`, `Step3Interior`, `Step4EngineMechanics`, `Step5VideoDescription`, `ProjectStep2PhotosVideo`, `ProjectStep3State`, `FinalReviewStep`).
- **Número de pantallas incompletas o provisionales:** **14 de 14** en sentido estricto de producto final (4 son placeholders puros de diseño pendiente; 10 son funcionales en cliente pero con partes simuladas, pendientes de conexión entre sí o con carencias concretas detalladas en la sección 2).
- **Número de funcionalidades identificadas:** **24 bloques funcionales** auditados (18 implementados en algún grado entre `IMPLEMENTADO, SIN COMPROBAR`, `EN DESARROLLO` y `PROVISIONAL O SIMULADO`; 2 `SOLO VISUAL` / `PENDIENTE`; y 4 en estado `NO EXISTE` dentro de los bloques clave de SHITBID).
- **Principales avances:**
  - Portada funcional con pestañas por tipología de ficha (`Usados`, `Clásicos`, `Proyectos`), menú desplegable de 6 filtros/órdenes de pujas (`Primeras en terminar`, `Próximamente`, `Recién publicadas`, `Puja más baja`, `Puja más alta`, `Más pujas`), 14 vehículos ficticios con fichas completas y cuenta atrás en directo.
  - Ficha de vehículo en solo lectura muy detallada (`VehicleDetailScreen.tsx`, 1.642 líneas): galería superior segmentada en 3 vistas deslizables (`Vista exterior`, `Vista interior`, `Daños`) con lightbox, y doble plantilla SVG interactiva del Camaro 4ª generación (`VehicleInspectionBlueprints.tsx`) con apertura de modal único por punto y codificación por color (turquesa / rojo daños / naranja sin foto).
  - Asistente de publicación adaptativo completo (`6 pasos` para Usado/Clásico y `4 pasos` para Proyecto), con catálogo jerárquico local de 43 marcas / 156 modelos / 579 motorizaciones, entrada manual sin bloqueo, compresor de imágenes cliente WebP/JPEG (`imageCompressor.ts`), cámara guiada con siluetas SVG (`PhotoUploadBox.tsx`), placa simulada de matrícula, cálculo de completitud/verificación independiente, semáforo documental automático y declaración de veracidad con re-aceptación automática ante ediciones sustanciales.
  - Flujo simulado de bandeja de revisión administrativa (`AdminReviewScreen.tsx`) con ciclo de solicitud de correcciones y reenvío desde el perfil del vendedor.
- **Principales carencias:**
  - **Sin flujo de puja real ni simulado:** pujar abre `PendingScreen`; `Mis pujas` es un aviso de pendiente; no hay historial de pujas, ni notificaciones, ni cierre/adjudicación de subastas.
  - **Sin conexión entre aprobación admin y portada:** aprobar un expediente en `AdminReviewScreen` no publica el vehículo en `HomeScreen` ni inicia una subasta (tampoco existe aún el selector de duración 3/5/7 días).
  - **Desajustes de datos entre el asistente de publicación y la ficha de visualización (`VehicleDetailScreen`):** varias claves guardadas por el wizard difieren de las esperadas por `listingFormatters.ts` y `VehicleDetailScreen.tsx` (proyectos guardan fotos en `projectPhotos`, que la ficha de detalle no lee; valores de kilometraje, uso anterior, cierre/alarma, libro/facturas e indicador documental).
  - **Sin enrutamiento por URL ni historial del navegador** (navegación 100% en estado React) y barra `DemoSessionBar` permanentemente visible en la interfaz.
- **Estado general del proyecto:** **Prototipo interactivo avanzado de diseño visual y flujo de publicación/catálogo en cliente (`EN DESARROLLO` / `PROVISIONAL O SIMULADO`)**, con fuerte avance en catálogo, ficha técnica y alta de vehículos, y con todo el bloque transaccional de subastas, cuentas reales y ciclo de vida de subasta todavía pendiente de diseño e implementación.

---

## 2. Inventario detallado por pantalla

### 2.1 Página principal — `HomeScreen`
- **Archivo / Componente:** `src/screens/HomeScreen.tsx` (`HomeScreen`) + `src/components/VehicleCard.tsx` (`VehicleCard`).
- **Ruta o forma de acceso:** `activeScreen === 'home'` (pantalla inicial por defecto; pestaña `Inicio` de `BottomNav`).
- **Estado general:** `EN DESARROLLO` (con datos `PROVISIONAL O SIMULADO`).
- **Qué muestra:**
  - Barra superior con 3 pestañas por tipología de ficha (`Usados`, `Clásicos`, `Proyectos`) con contador dinámico por estado activo/próximamente.
  - Botón de menú desplegable de filtros (`ListFilter`, icono de rayitas) con 6 opciones: `Primeras en terminar`, `Próximamente`, `Recién publicadas`, `Puja más baja`, `Puja más alta`, `Más pujas`.
  - Línea de contexto con el filtro activo y acceso rápido `Ver activas` cuando se cambia el filtro por defecto.
  - Cuadrícula responsive (`2 columnas` móvil, `3 columnas` tablet/escritorio) de tarjetas `VehicleCard` con foto `3:4`, botón de favorito, nombre, `PUJA ACTUAL` / `PUJA DE SALIDA` y temporizador `TIEMPO RESTANTE` / `EMPIEZA EN` (en rojo cuando `< 24h` en activas, ámbar en próximamente).
- **Qué funciones incorpora:** Filtrado por categoría (`listingDraft?.category ?? category`), filtrado entre subastas activas y `upcoming`, 5 órdenes de listado, cuenta atrás viva cada segundo, toggle de favoritos (con gate de login si es visitante), apertura de ficha de detalle.
- **Elementos terminados (visual y funcionalmente en cliente):** Pestañas por categoría con contadores (`IMPLEMENTADO, SIN COMPROBAR`), desplegable de filtros con cierre por clic exterior y tecla `Escape` (`IMPLEMENTADO, SIN COMPROBAR`), diseño de tarjetas `VehicleCard` (`IMPLEMENTADO, SIN COMPROBAR`).
- **Elementos a medio desarrollar:** Temporizador local que al llegar a `00:00:00` no cambia de estado (`upcoming` no pasa a `live`; `live` no pasa a finalizada).
- **Elementos solamente visuales:** Ninguno crítico en la pantalla, salvo que `currentBid` y `bidCount` no cambian porque aún no existen pujas reales.
- **Elementos que todavía no funcionan:** Publicación automática desde el panel de administración hacia esta portada; filtros técnicos adicionales (ubicación, precio, año, combustible, ITV, estado documental).
- **Qué queda pendiente:** Conectar los vehículos aprobados por el admin, gestionar el fin de subasta / transición desde «Próximamente» a «Activa», decidir si existirá vista combinada «Todas las categorías» además de las 3 pestañas, y sustituir el catálogo ficticio por datos reales.

---

### 2.2 Ficha de vehículo (vista comprador solo lectura) — `VehicleDetailScreen`
- **Archivo / Componente:** `src/screens/VehicleDetailScreen.tsx` (`VehicleDetailScreen`) + `src/components/VehicleInspectionBlueprints.tsx` (`VehicleInspectionBlueprints`) + `src/utils/listingFormatters.ts`.
- **Ruta o forma de acceso:** `activeScreen === 'vehicle-detail'` (clic en cualquier tarjeta en `HomeScreen`, `FavoritesScreen` o resultado en `SearchScreen`).
- **Estado general:** `EN DESARROLLO` (diseño visual avanzado; datos y botón de puja `PROVISIONAL O SIMULADO`).
- **Qué muestra:**
  - Cabecera de navegación (`Volver`) y código de subasta/categoría.
  - **Galería superior segmentada en 3 pestañas** (`Vista exterior`, `Vista interior`, `Daños`) con carrusel horizontal deslizable (`scroll-snap`), flechas, contador de fotos, botón de pantalla completa (lightbox con teclado) y estado vacío si una pestaña no tiene fotos.
  - Bloque principal de subasta: nombre, ubicación, vendedor (`@handle`), etiqueta de solo lectura, `Puja actual` / `Puja de salida`, contador de pujas, `Tiempo restante` / `Empieza en`, botón favorito y botón CTA (`Pujar ahora` en activas; aviso informativo / bloqueado en `upcoming` o redirección a `bid-pending`).
  - **Doble plantilla interactiva de inspección (`VehicleInspectionBlueprints.tsx`)** basada en siluetas cenitales de Camaro 4ª generación:
    - Plantilla 1: *Vista general, exterior, interior y motor* (15 círculos numerados `r=23`).
    - Plantilla 2: *Ruedas y daños declarados* (11 círculos numerados `r=23`, rojos si hay foto de daño, naranjas si falta foto).
    - Al tocar un número abre **una única ventana modal** con la foto (o mensaje naranja *«El vendedor no ha incluido imagen de esta vista»*) y botón `X` para cerrar.
  - Bloques de solo lectura: Datos técnicos principales, Documentación e ITV (semáforo documental, situación en Tráfico, etiqueta ambiental DGT, seguro, ITV), Estado del proyecto (`category === 'project'`: completo, desmontado, restauración, arranca, se mueve, trabajos realizados/pendientes, piezas faltantes/incluidas), Mantenimiento e historial, Estado mecánico / averías / testigos / accidentes, Estado de las 4 ruedas y repuesto, Estado del interior (9 elementos con tonos semánticos), Descripción completa del vendedor y aviso de declaración de veracidad.
  - Rama alternativa (`if (!draft)`) con vista simplificada y `PendingDesignNotice` (actualmente no se dispara porque los 14 vehículos tienen `listingDraft`).
- **Qué funciones incorpora:** Cambio de categoría de galería, carrusel táctil/ratón, lightbox ampliado con navegación por flechas y `Escape`, plantillas interactivas clicables con modal único, toggle favorito, acceso a pantalla de puja pendiente.
- **Elementos terminados (en cliente):** Maquetación de ficha completa de solo lectura, galería tripartita deslizable + lightbox, plantillas interactivas Camaro con apertura por toque y cierre con `X` (`IMPLEMENTADO, SIN COMPROBAR`).
- **Elementos a medio desarrollar:** Integración entre la ficha y los borradores creados por el asistente de publicación (existen desajustes de claves y proyectos no leen `projectPhotos`, detallados en `PENDING_WORK.md`); reproducción de vídeo YouTube (no embebido).
- **Elementos solamente visuales:** Vendedor (`@handle`, sin perfil clicable), indicador de nº de pujas (sin lista/historial), estado de verificación/veracidad.
- **Elementos que todavía no funcionan:** Acción `Pujar ahora` (lleva a `bid-pending`), historial de pujas, preguntas al vendedor / comentarios públicos, compartir anuncio, denunciar anuncio.
- **Qué queda pendiente:** Corregir mapeo de claves respecto al wizard, dar soporte visual a `draft.projectPhotos`, añadir vídeo YouTube embebido, historial de pujas en directo y flujo real de puja.

---

### 2.3 Buscador — `SearchScreen`
- **Archivo / Componente:** `src/screens/SearchScreen.tsx` (`SearchScreen`) + `src/components/TopHeader.tsx` (`TopHeader`).
- **Ruta o forma de acceso:** `activeScreen === 'search'` (al enfocar o escribir en el campo `Buscar en Shitbid` de `TopHeader`).
- **Estado general:** `EN DESARROLLO` (búsqueda básica funcional en cliente sobre datos `PROVISIONAL O SIMULADO`).
- **Qué muestra:** Chips de sugerencias rápidas (`Mégane`, `Focus`, `Golf`, `SEAT 124`, `E30`, `Kadett`), contador de resultados y lista vertical de vehículos coincidentes con miniatura, nombre, precio actual y cuenta atrás.
- **Qué funciones incorpora:** Filtrado instantáneo por subcadena en `vehicle.name` (insensible a mayúsculas), limpieza de búsqueda, acceso directo a `VehicleDetailScreen`, botón de retorno a pantalla previa desde `TopHeader`.
- **Elementos terminados:** Interacción de entrada/salida del buscador y lista de resultados básicos (`IMPLEMENTADO, SIN COMPROBAR`).
- **Elementos a medio desarrollar:** Búsqueda limitada exclusivamente a `v.name` (no busca por marca, modelo, código de subasta, provincia, categoría ni motorización); no diferencia visualmente entre subastas activas y `upcoming` (muestra el reloj igual que una activa).
- **Elementos que todavía no funcionan / Pendientes:** Filtros avanzados en búsqueda, ordenación de resultados, búsqueda tolerante a tildes (buscar `Megane` sin tilde no encuentra `Renault Mégane III`), historial de búsquedas recientes.

---

### 2.4 Favoritos — `FavoritesScreen`
- **Archivo / Componente:** `src/screens/FavoritesScreen.tsx` (`FavoritesScreen`).
- **Ruta o forma de acceso:** `activeScreen === 'favorites'` (pestaña `Favoritos` de `BottomNav`; requiere sesión).
- **Estado general:** `PROVISIONAL O SIMULADO` (visual y funcionalmente operativa en cliente con `localStorage`).
- **Qué muestra:**
  - Si está vacío: ilustración del osito sentado sobre un Camaro negro (`favoritos_oso_camaro.jpg`), mensaje «Aún no tienes favoritos» y botón `VOLVER A INICIO`.
  - Si hay favoritos: cuadrícula responsive de tarjetas `VehicleCard` con botón corazón activo.
- **Qué funciones incorpora:** Listado persistido en `localStorage['shitbid_proto_favorites_v1']`, eliminación inmediata al desmarcar el corazón y navegación a `VehicleDetailScreen`.
- **Elementos terminados:** Estado vacío actualizado con la nueva ilustración solicitada y parrilla de tarjetas (`IMPLEMENTADO, SIN COMPROBAR`).
- **Elementos pendientes:** Sincronización por usuario (actualmente todos los usuarios simulados en el mismo navegador comparten la misma lista de `localStorage`), alertas de «tu favorito está a punto de terminar», ordenación/filtro dentro de favoritos.

---

### 2.5 Mis pujas — `BidsScreen`
- **Archivo / Componente:** `src/screens/BidsScreen.tsx` (`BidsScreen`).
- **Ruta o forma de acceso:** `activeScreen === 'bids'` (pestaña `Mis pujas` en `BottomNav`; requiere sesión).
- **Estado general:** `PENDIENTE` (`SOLO VISUAL` placeholder).
- **Qué muestra:** Título `Mis pujas` y el bloque genérico `PendingDesignNotice` («Pendiente de diseño» + `VOLVER A INICIO`).
- **Qué funciones incorpora:** Únicamente volver a Inicio.
- **Qué queda pendiente:** Todo el diseño y lógica: pujas activas (ganando / sobrepujado), subastas ganadas y perdidas, historial de importes pujados, estados de adjudicación y pago.

---

### 2.6 Acceso / Login — `LoginScreen` y `LoginPromptModal`
- **Archivo / Componente:** `src/screens/LoginScreen.tsx` (`LoginScreen`), `src/components/LoginPromptModal.tsx` (`LoginPromptModal`).
- **Ruta o forma de acceso:** `activeScreen === 'login'` (botón `ACCEDER` en `TopHeader` o desde `LoginPromptModal`).
- **Estado general:** `PROVISIONAL O SIMULADO`.
- **Qué muestra:** Logotipo `ShitbidLogo`, lema «QUE EMPIECE LA PUJA», campos de correo (pre-rellenado `usuario.demo@shitbid.es`) y contraseña (pre-rellenada `'••••••••'`) con botón ver/ocultar, casilla `Mantener sesión iniciada`, botón `ACCEDER`, enlaces a `Recuperar contraseña` y `Registro`, y aviso explícito de acceso simulado.
- **Qué funciones incorpora:** Validación de campos no vacíos, creación de sesión simulada en `App.tsx`, persistencia opcional en `localStorage`, ejecución automática de la intención pendiente (`pendingIntent`: guardar favorito, abrir pantalla privada o iniciar publicación) tras iniciar sesión.
- **Elementos que todavía no funcionan:** Autenticación real, validación de formato de correo/contraseña, recuperación de contraseña (`PendingScreen`), registro (`PendingScreen`).

---

### 2.7 Perfil de usuario — `ProfileScreen`
- **Archivo / Componente:** `src/screens/ProfileScreen.tsx` (`ProfileScreen`).
- **Ruta o forma de acceso:** `activeScreen === 'profile'` (pestaña `Perfil` en `BottomNav`; requiere sesión).
- **Estado general:** `EN DESARROLLO` (simulado en cliente).
- **Qué muestra:**
  - Tarjeta de usuario (nombre, email, badge de estado de verificación `Verificado`/`Pendiente`/`No verificado`, botón `Cerrar sesión`).
  - Botón destacado `+ AÑADIR VEHÍCULO` (con aviso y botón rápido `Simular cuenta verificada` si no está verificado).
  - Tarjeta de **Borrador en curso** (si existe `publishDraft` en `localStorage`) con porcentaje de completitud, paso actual, fecha de modificación y botones `Continuar borrador` / `Descartar`.
  - Sección **Mis anuncios enviados a revisión** con lista de `AdminSubmission`, estado, porcentajes de completitud/verificación, enlace `Abrir vista Admin` y, si está en `needs_corrections`, caja con el motivo y botón `Corregir ficha y reenviar`.
- **Qué funciones incorpora:** Iniciar nueva publicación, reanudar/descartar borrador, reabrir expediente para corrección, cerrar sesión, alternar estado de verificación (demo).
- **Elementos que todavía no funcionan / Pendientes:** Edición de datos de perfil/avatar/teléfono/dirección, proceso real de verificación de identidad (KYC), sección diferenciada de «Mis subastas activas / finalizadas» (como vendedor), preferencias de notificaciones y métodos de pago/fianza. Además, existe un bug verificado al calcular `verificationPercent` en las tarjetas de envíos (ver `PENDING_WORK.md`).

---

### 2.8 Flujo de publicación — Selección de categoría (`CategorySelectionScreen`)
- **Archivo / Componente:** `src/screens/publish/CategorySelectionScreen.tsx` (`CategorySelectionScreen`) + `CATEGORY_CARDS` en `src/data/catalogData.ts`.
- **Ruta o forma de acceso:** `activeScreen === 'publish-category'` (desde `+ Subastar` o `+ AÑADIR VEHÍCULO`; requiere sesión y `verificationStatus === 'verified'`).
- **Estado general:** `IMPLEMENTADO, SIN COMPROBAR` (flujo visual y funcional completo en cliente).
- **Qué muestra:** 3 tarjetas visuales con fotografía y descripción para elegir entre `USADO / SEMINUEVO` (6 pasos), `CLÁSICO` (6 pasos) y `PROYECTO` (4 pasos). Avisa si hay datos en un borrador existente al cambiar de categoría. Botones `Cancelar` y `Continuar`.
- **Qué funciones incorpora:** Selección de categoría con limpieza automática de campos incompatibles en `App.tsx` (ej. en `classic` limpia combustibles distintos de gasolina/diésel y limpia `environmentalLabel` fuera de `used`).
- **Qué queda pendiente:** Posible paso o tarjeta para elegir duración de subasta (3, 5 o 7 días recomendado), aplazado expresamente por decisión de producto hasta validar la ficha y el flujo admin.

---

### 2.9 Flujo de publicación — Asistente multipaso (`PublishWizardScreen` y sus 8 módulos de paso)
- **Archivos / Componentes:**
  - Contenedor: `src/screens/publish/PublishWizardScreen.tsx`
  - Barra de progreso: `src/components/publish/AdaptiveProgressBar.tsx`
  - Paso 1: `src/screens/publish/Step1VehicleData.tsx` + `CatalogSelectorBlock.tsx` + `MaintenanceBlock.tsx`
  - Paso 2 (Usado/Clásico): `src/screens/publish/Step2ExteriorWheels.tsx`
  - Paso 3 (Usado/Clásico): `src/screens/publish/Step3Interior.tsx`
  - Paso 4 (Usado/Clásico): `src/screens/publish/Step4EngineMechanics.tsx`
  - Paso 5 (Usado/Clásico): `src/screens/publish/Step5VideoDescription.tsx`
  - Paso 2 (Proyecto): `src/screens/publish/ProjectStep2PhotosVideo.tsx`
  - Paso 3 (Proyecto): `src/screens/publish/ProjectStep3State.tsx`
  - Paso final (Paso 6 Usado/Clásico · Paso 4 Proyecto): `src/screens/publish/FinalReviewStep.tsx`
  - Auxiliares: `PhotoUploadBox.tsx`, `CamaroSilhouettes.tsx`, `AccordionSection.tsx`, `FormControls.tsx`, `imageCompressor.ts`, `publishScoring.ts`.
- **Ruta o forma de acceso:** `activeScreen === 'publish-wizard'` (tras elegir categoría, reanudar borrador o corregir expediente).
- **Estado general:** `EN DESARROLLO` (extensamente implementado en cliente; con compresión y cámara reales, datos y envío `PROVISIONAL O SIMULADO`).
- **Qué muestra e incorpora:**
  - **Paso 1 (`Step1VehicleData`):** Acordeones colapsables con contador de pendientes. Selector en cascada del catálogo propio (43 marcas, 156 modelos, 198 generaciones, 201 versiones, 579 motorizaciones) con filtro orientativo por año, autorrelleno de cilindrada/CV/kW/cambio/combustible, conversión automática CV↔kW y opción «No aparece / Introducir manualmente» en cualquier nivel. Bloque documental (ficha técnica, permiso, Tráfico, etiqueta DGT solo en Usado, seguro, fotos documentales opcionales con aviso de privacidad). En Usado/Clásico añade: Llaves/cierre/alarma, ITV, Propietarios, Kilometraje, Historial y mantenimiento (`MaintenanceBlock`, completo en Usado y simplificado en Clásico, condicional según cambio manual/automático y sobrealimentación), Averías actuales y testigos, Accidentes pasados, Uso anterior, Plazas/puertas/carrocería.
  - **Paso 2 Usado/Clásico (`Step2ExteriorWheels`):** 7 cajas fotográficas exteriores guiadas con siluetas Camaro 4ª gen., 4 ruedas individuales (foto + profundidad de dibujo + estado + daños + notas) + rueda de repuesto opcional, y bloque de **Daños exteriores con 6 cajas fotográficas** y 6 siluetas específicas (`damage_scratch`, `damage_dent`, `damage_rust`, `damage_paint`, `damage_glass`, `damage_bumper`) + selector múltiple de tipos de daño.
  - **Paso 3 Usado/Clásico (`Step3Interior`):** 9 cajas fotográficas interiores guiadas + evaluación obligatoria de 9 elementos del habitáculo + notas.
  - **Paso 4 Usado/Clásico (`Step4EngineMechanics`):** Resumen no editable de datos mecánicos del Paso 1 con acceso rápido `Editar Paso 1`, apartado específico de originalidad/restauración en Clásico, y 5 cajas fotográficas de vano motor y mecánica.
  - **Paso 5 Usado/Clásico (`Step5VideoDescription`):** Campo de URL YouTube (vista previa simulada) + descripción general obligatoria + 5 campos adicionales de transparencia.
  - **Paso 2 Proyecto (`ProjectStep2PhotosVideo`):** Subida libre de hasta 10 fotografías con etiquetado por foto (`Estado general`, `Carrocería`, `Piezas desmontadas`, etc.), compresión automática, placa simulada de matrícula y campo URL YouTube.
  - **Paso 3 Proyecto (`ProjectStep3State`):** 7 preguntas de estado específicas de proyecto (`¿Está completo?`, `¿Está desmontado?`, `¿En restauración?`, `¿Modificado?`, `¿Averiado?`, `¿Arranca?`, `¿Se mueve solo?`) + 5 campos de texto (trabajos realizados, pendientes, piezas faltantes, piezas incluidas, notas).
  - **Paso final (`FinalReviewStep`):** En Proyecto incluye la caja de descripción; muestra los dos indicadores independientes (`Completitud` vs `Nivel de verificación simulado`), listado clicable de campos obligatorios pendientes con salto directo al paso correspondiente, vista previa del anuncio con semáforo documental calculado (`computeDocumentalStatus`), declaración de veracidad obligatoria (`v1.0-prototipo`) que se invalida automáticamente ante ediciones sustanciales (`computeVeracityDigest`), y botón `ENVIAR A REVISIÓN`.
  - **Controles globales del wizard:** Navegación libre entre pasos (`AdaptiveProgressBar`), botones `Anterior` / `Siguiente`, `Guardar borrador` manual (además de autoguardado continuo en `localStorage`) y aviso superior si viene de una solicitud de corrección del admin.
- **Elementos terminados en cliente:** Arquitectura multipaso adaptativa, catálogo local, compresor de imágenes (`imageCompressor.ts`), cámara en vivo/galería con permisos en español (`PhotoUploadBox.tsx`), scoring y re-aceptación de veracidad (`IMPLEMENTADO, SIN COMPROBAR` en dispositivos reales variados).
- **Elementos a medio desarrollar / simulados:** Ocultación de matrícula (`maskPlate` es una superposición CSS, no altera la imagen real); vídeo YouTube (sin reproductor embebido); almacenamiento en `localStorage` (riesgo de límite de cuota con muchas fotos base64); desajustes de valores enum con `VehicleDetailScreen.tsx` y `listingFormatters.ts`.
- **Qué queda pendiente:** Precio de salida / reserva y selección de duración de subasta (3 / 5 / 7 días), ubicación del vehículo (ciudad/provincia no se solicita en el wizard aunque sí aparece en `Vehicle.location`), subida real a Storage en nube, y unificación de enums con la ficha pública.

---

### 2.10 Confirmación de envío — `PublishSubmittedScreen`
- **Archivo / Componente:** `src/screens/publish/PublishSubmittedScreen.tsx` (`PublishSubmittedScreen`).
- **Ruta o forma de acceso:** `activeScreen === 'publish-submitted'` (automáticamente tras pulsar `ENVIAR A REVISIÓN`).
- **Estado general:** `PROVISIONAL O SIMULADO`.
- **Qué muestra:** Confirmación de recepción del expediente (ID, categoría, estado «Pendiente de revisión por SHITBID», porcentajes de completitud/verificación, registro simulado de declaración de veracidad) y accesos a `Abrir revisión administrativa (demo)`, `Ir a Mi perfil` y `Volver a Inicio`.
- **Qué queda pendiente:** Retirar el acceso directo al panel admin en producción y vincular con notificaciones reales de estado de revisión.

---

### 2.11 Revisión administrativa — `AdminReviewScreen`
- **Archivo / Componente:** `src/screens/AdminReviewScreen.tsx` (`AdminReviewScreen`).
- **Ruta o forma de acceso:** `activeScreen === 'admin-review'` (botón `Revisión Admin (N)` en `DemoSessionBar`, desde `ProfileScreen` o `PublishSubmittedScreen`). **Actualmente no tiene control de acceso por rol ni requiere sesión.**
- **Estado general:** `PROVISIONAL O SIMULADO` / `EN DESARROLLO`.
- **Qué muestra:** Selector horizontal de expedientes recibidos (precargado con `PUB-DEMO-131`), cabecera con datos del vendedor y estado, indicadores de completitud y verificación, resumen de datos técnicos/documentales/averías, lista de campos marcados como «Desconocido», aviso de entradas manuales de catálogo pendientes, constancia de declaración de veracidad, selector de 5 estados (`pending`, `in_review`, `needs_corrections`, `approved`, `rejected`), checkboxes de comprobaciones que alteran `verificationPercent`, notas internas y formulario de solicitud de corrección con botón `Abrir como vendedor y corregir ficha`.
- **Qué elementos están a medio desarrollar / no funcionan:**
  - **No muestra las fotografías subidas del vehículo ni las fotografías de documentación adjunta** (solo imprime el conteo numérico, ej. `0 foto`), impidiendo revisar visualmente matrícula, daños o documentos desde esta vista.
  - **Aprobar un expediente (`status: 'approved'`) no publica el vehículo en `HomeScreen` ni inicia una subasta.**
  - No existe validación real para aprobar e incorporar entradas manuales al catálogo maestro.
  - No existe autenticación ni rol de administrador.

---

### 2.12 Pantallas placeholder — `PendingScreen` (`bid-pending`, `register`, `recover-password`)
- **Archivo / Componente:** `src/screens/PendingScreen.tsx` (`PendingScreen`).
- **Rutas / Accesos:**
  - `activeScreen === 'bid-pending'` (desde botón `Pujar` en `VehicleDetailScreen`; requiere sesión).
  - `activeScreen === 'register'` (desde botón `Registro` en `LoginScreen`).
  - `activeScreen === 'recover-password'` (desde botón `Recuperar contraseña` en `LoginScreen`).
- **Estado general:** `PENDIENTE` (`SOLO VISUAL` placeholder).
- **Qué muestra:** Título contextual, subtítulo indicando que el flujo está pendiente de diseño funcional, botón secundario (`Volver al anuncio` o `Volver al acceso`) y botón `VOLVER A INICIO`.
- **Qué queda pendiente:** Diseño completo e implementación funcional de los 3 flujos.

---

## 3. Matriz de estado por áreas específicas de SHITBID

### 3.1 Página principal (`HomeScreen.tsx`, `VehicleCard.tsx`)
| Aspecto | Archivo / Función | Estado actual | Notas |
| :--- | :--- | :--- | :--- |
| Subastas a punto de finalizar | `HomeScreen.tsx` (`ending_soon`) | `IMPLEMENTADO, SIN COMPROBAR` | Orden por defecto sobre subastas activas; reloj en rojo `< 24h`. |
| Subastas recién añadidas | `HomeScreen.tsx` (`newest`) | `PROVISIONAL O SIMULADO` | Ordena por mayor tiempo restante (`remainingByVehicle`), no por fecha real de publicación (`publishedAt` no existe en `Vehicle`). |
| Próximamente | `HomeScreen.tsx` (`upcoming`) + `VehicleCard.tsx` | `PROVISIONAL O SIMULADO` | Muestra 3 vehículos programados con etiqueta `PUJA DE SALIDA` y `EMPIEZA EN`. No pasan a activas al llegar a `00:00:00`. |
| Subastas activas | `HomeScreen.tsx` + `INITIAL_VEHICLES` | `PROVISIONAL O SIMULADO` | 11 vehículos ficticios con cuenta atrás local. |
| Categorías de vehículos | `HomeScreen.tsx` (`CATEGORY_TABS`) | `IMPLEMENTADO, SIN COMPROBAR` | 3 pestañas (`Usados`, `Clásicos`, `Proyectos`) filtrando por tipología de ficha. |
| Ordenación y filtros | `HomeScreen.tsx` (`FILTER_OPTIONS`) | `EN DESARROLLO` | 6 opciones en menú desplegable; faltan filtros por precio, ubicación, año, combustible, ITV o estado documental. |
| Tarjetas de vehículos | `VehicleCard.tsx` | `IMPLEMENTADO, SIN COMPROBAR` | Foto `3:4`, favorito, nombre, puja y tiempo restante/inicio. |
| Puja actual y cuenta atrás | `App.tsx` + `vehicles.ts` (`formatCountdown`, `formatEuro`) | `PROVISIONAL O SIMULADO` | Puja estática; cuenta atrás local cada 1s sin persistencia ni cierre. |

### 3.2 Categorías (`CategorySelectionScreen.tsx`, `HomeScreen.tsx`, `PublishWizardScreen.tsx`)
| Categoría | Estado actual | Trazabilidad y detalle |
| :--- | :--- | :--- |
| Usados y seminuevos (`used`) | `EN DESARROLLO` | Flujo completo de 6 pasos en wizard (con etiqueta DGT y todos los bloques mecánicos) + 5 ejemplos en portada (4 activas, 1 próximamente). |
| Clásicos (`classic`) | `EN DESARROLLO` | Flujo de 6 pasos adaptado (solo gasolina/diésel, manual/automático, mantenimiento simplificado, apartado de originalidad/restauración) + 5 ejemplos en portada (4 activas, 1 próximamente). |
| Proyectos (`project`) | `EN DESARROLLO` | Flujo reducido de 4 pasos (fotos libres hasta 10 + estado específico de proyecto) + 4 ejemplos en portada (3 activas, 1 próximamente). Presenta desajuste entre `projectPhotos` del wizard y la galería de `VehicleDetailScreen`. |

### 3.3 Fichas de vehículos (`VehicleDetailScreen.tsx`, `VehicleInspectionBlueprints.tsx`, `PublishWizardScreen.tsx`)
| Aspecto | Archivo / Componente | Estado actual | Notas |
| :--- | :--- | :--- | :--- |
| Datos técnicos | `Step1VehicleData.tsx`, `CatalogSelectorBlock.tsx`, `VehicleDetailScreen.tsx` | `IMPLEMENTADO, SIN COMPROBAR` | Catálogo de 43 marcas/579 motorizaciones + entrada manual + tabla técnica completa de solo lectura. |
| Fotografías (subida y vista) | `PhotoUploadBox.tsx`, `imageCompressor.ts`, `VehicleDetailScreen.tsx`, `VehicleInspectionBlueprints.tsx` | `EN DESARROLLO` | Compresor WebP/JPEG activo; cámara guiada con siluetas; galería tripartita + 2 plantillas interactivas Camaro. Falta soporte de `projectPhotos` en detalle y fotos reales de documentación. |
| Estado mecánico | `MaintenanceBlock.tsx`, `Step4EngineMechanics.tsx`, `VehicleDetailScreen.tsx` | `EN DESARROLLO` | Formulario exhaustivo en wizard y resumen en ficha; hay enums desalineados en visualización (`serviceBook`, `invoices`, `mileageType`). |
| Estado documental | `Step1VehicleData.tsx`, `publishScoring.ts` (`computeDocumentalStatus`), `VehicleDetailScreen.tsx` | `EN DESARROLLO` | Cálculo automático verde/naranja/rojo en wizard y admin; `VehicleDetailScreen` lee `draft.documentalStatus` directamente sin recalcularlo si el wizard lo dejó vacío. |
| ITV | `Step1VehicleData.tsx`, `listingFormatters.ts`, `VehicleDetailScreen.tsx` | `EN DESARROLLO` | Desajuste menor en código `'exento'` vs `'exento_historico'` en `computeDocumentalStatus`. |
| Defectos y daños | `Step2ExteriorWheels.tsx` (6 slots), `Step1VehicleData.tsx` (averías/testigos), `VehicleInspectionBlueprints.tsx` | `IMPLEMENTADO, SIN COMPROBAR` | 6 siluetas de daños específicas, galería `Daños` y puntos rojos en la plantilla 2. |
| Formularios de publicación | `src/screens/publish/*` | `EN DESARROLLO` | Completos en datos/fotos/veracidad; falta precio de salida, ubicación y duración de subasta (3/5/7 días). |

### 3.4 Subastas
| Aspecto | Archivo / Componente | Estado actual | Notas |
| :--- | :--- | :--- | :--- |
| Pujas | `PendingScreen.tsx` (`bid-pending`) | `PENDIENTE` | El botón `Pujar` solo redirige a pantalla de aviso «pendiente de diseño». |
| Temporizadores | `App.tsx` (`remainingByVehicle`), `vehicles.ts` | `PROVISIONAL O SIMULADO` | `setInterval` local en memoria; se resetea al recargar y se detiene en `00:00:00`. |
| Estados de subasta | `types.ts` (`'live' \| 'upcoming'`) | `EN DESARROLLO` | Solo existen `'live'` y `'upcoming'`. Faltan `'ended'`, `'awarded'`, `'unsold'`, `'cancelled'`. |
| Historial de pujas | — | `NO EXISTE` | Solo hay un entero `bidCount` estático. |
| Notificaciones | — | `NO EXISTE` | Sin centro de notificaciones, sobrepujas, avisos de cierre ni estados de revisión. |
| Adjudicación y post-subasta | — | `NO EXISTE` | Sin lógica de ganador, comisión, contacto comprador-vendedor ni cierre. |

### 3.5 Navegación y cuenta
| Aspecto | Archivo / Componente | Estado actual | Notas |
| :--- | :--- | :--- | :--- |
| Menús y barras | `TopHeader.tsx`, `BottomNav.tsx`, `DemoSessionBar.tsx` | `EN DESARROLLO` | `BottomNav` oculta barra al abrir teclado móvil; `DemoSessionBar` es herramienta provisional de prototipo; no hay URL routing. |
| Accesos (login / registro / recuperación) | `LoginScreen.tsx`, `LoginPromptModal.tsx`, `PendingScreen.tsx` | `PROVISIONAL O SIMULADO` / `PENDIENTE` | Login simulado funcional con `pendingIntent`; registro y recuperación son placeholders. |
| Perfil | `ProfileScreen.tsx` | `EN DESARROLLO` | Gestión de borrador, envíos a revisión y verificación simulada; sin edición de perfil ni configuración. |
| Cuenta y verificación (KYC) | `VerificationGateModal.tsx`, `ProfileScreen.tsx`, `DemoSessionBar.tsx` | `PROVISIONAL O SIMULADO` | Compuerta funcional simulada con 3 estados manuales. |
| Favoritos | `FavoritesScreen.tsx` | `PROVISIONAL O SIMULADO` | Funcional en cliente con `localStorage` e ilustración personalizada. |
| Mis subastas (vendedor) / Mis pujas (comprador) | `ProfileScreen.tsx` (enviados a revisión), `BidsScreen.tsx` | `EN DESARROLLO` / `PENDIENTE` | En Perfil solo existen «Mis anuncios enviados a revisión» (no subastas activas/finalizadas del vendedor). `BidsScreen` está pendiente de diseño. |

# MOCK_DATA.md — SHITBID AUTOSUBASTAS

> **Propósito del documento:** Inventario completo y trazable de todos los datos ficticios, provisionales y simulados presentes en el prototipo de **SHITBID AUTOSUBASTAS**, indicando qué son, dónde están almacenados y qué pantallas los consumen.
> **Nota operativa:** Ningún dato ficticio ha sido eliminado ni modificado; siguen siendo necesarios para probar el diseño y los flujos visuales.

---

## 1. Vehículos y subastas ficticias (`src/data/vehicles.ts`)

Todos los vehículos mostrados en el catálogo público provienen de la constante estática `INITIAL_VEHICLES` en `src/data/vehicles.ts` (**14 vehículos en total**: 11 con `auctionStatus: 'live'` y 3 con `auctionStatus: 'upcoming'`). Todos tienen asociada una ficha completa ficticia (`listingDraft`).

**Pantallas que consumen `INITIAL_VEHICLES`:**
- `HomeScreen.tsx` (filtrados por pestaña y criterio de ordenación)
- `SearchScreen.tsx` (búsqueda por `name`)
- `FavoritesScreen.tsx` (filtrados por `favoriteIds`)
- `VehicleDetailScreen.tsx` (vehículo seleccionado vía `selectedVehicleId`)

### 1.1 Categoría `used` — Usados (4 activas + 1 próximamente)

| ID (`Vehicle.id`) | Nombre visible | Estado subasta | Puja actual / salida | Tiempo inicial / Inicio en | Código subasta | Ubicación ficticia | Vendedor ficticio | Nº pujas | Ficha (`listingDraft`) y origen |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `renault-megane-3` | Renault Mégane III 1.5 dCi | `live` | `2.450 €` | `01:18:42` | `SB-2012-MG03` | Madrid, España | `@javier_madridsur` | 11 | `RENAULT_MEGANE_USED_DRAFT` (`exampleCatalogDrafts.ts`) |
| `ford-focus-2` | Ford Focus II 1.6 TDCi | `live` | `1.850 €` | `03:45:19` | `SB-2009-FC02` | Zaragoza, España | `@raul_zgz` | 9 | `FORD_FOCUS_USED_DRAFT` (`exampleCatalogDrafts.ts`) |
| `vw-golf-5-gti` | VW Golf V GTI 2.0 TFSI | `live` | `5.420 €` | `1d 06:14` (`108845s`) | `SB-2007-GV05` | Barcelona, España | `@marc_gti07` | 19 | `VW_GOLF_V_GTI_USED_DRAFT` (`exampleCatalogDrafts.ts`) |
| `honda-accord-tourer` | Honda Accord Tourer 2.2 | `live` | `1.620 €` | `2d 11:32` (`214370s`) | `SB-2005-HA07` | Bilbao, España | `@iker_bizkaia` | 6 | `HONDA_ACCORD_USED_DRAFT` (`exampleCatalogDrafts.ts`) |
| `bmw-320cd-e46` | BMW 320cd E46 Coupé | `upcoming` | `2.900 €` | Empieza en `14:30:00` (duración base `5d`) | `SB-2005-E46C` | Sevilla, España | `@alvaro_e46` | 0 | `BMW_E46_USED_DRAFT` (`exampleCatalogDrafts.ts`) |

### 1.2 Categoría `classic` — Clásicos (4 activas + 1 próximamente)

| ID (`Vehicle.id`) | Nombre visible | Estado subasta | Puja actual / salida | Tiempo inicial / Inicio en | Código subasta | Ubicación ficticia | Vendedor ficticio | Nº pujas | Ficha (`listingDraft`) y origen |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `seat-124-fl` | SEAT 124 D Especial 1430 | `live` | `4.180 €` | `00:52:14` | `SB-1978-124F` | Toledo, España | `@clasicos_mancha` | 17 | `SEAT_124_CLASSIC_DRAFT` (`exampleCatalogDrafts.ts`) |
| `pontiac-firebird` | Pontiac Firebird 3.4 V6 | `live` | `3.250 €` | `02:34:18` | `SB-1994-FB01` | Valencia, España | `@carlos_garaje94` | 14 | `PONTIAC_FIREBIRD_EXAMPLE_DRAFT` (`exampleAuctionDraft.ts`) |
| `renault-5-gtl` | Renault 5 GTL 1.1 | `live` | `1.740 €` | `1d 04:22` (`102153s`) | `SB-1982-R5GT` | Salamanca, España | `@fasa_vintage` | 8 | `RENAULT_5_CLASSIC_DRAFT` (`exampleCatalogDrafts.ts`) |
| `vw-golf-mk2-gti` | VW Golf GTI Mk2 8v | `live` | `4.950 €` | `2d 18:10` (`238244s`) | `SB-1989-G2PB` | Málaga, España | `@sergio_mk2` | 15 | `GOLF_MK2_CLASSIC_DRAFT` (`exampleCatalogDrafts.ts`) |
| `seat-600-e` | SEAT 600 E 767 cc | `upcoming` | `3.100 €` | Empieza en `1d 02:15` (duración base `5d`) | `SB-1971-600E` | Palma de Mallorca, España | `@tomeu_600` | 0 | `SEAT_600_CLASSIC_DRAFT` (`exampleCatalogDrafts.ts`) |

### 1.3 Categoría `project` — Proyectos (3 activas + 1 próximamente)

| ID (`Vehicle.id`) | Nombre visible | Estado subasta | Puja actual / salida | Tiempo inicial / Inicio en | Código subasta | Ubicación ficticia | Vendedor ficticio | Nº pujas | Ficha (`listingDraft`) y origen |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `opel-kadett-gsi-chasis` | Opel Kadett GSi 16v · Chasis | `live` | `890 €` | `01:42:09` | `SB-1990-KDCH` | Oviedo, Asturias | `@astur_motorsport` | 7 | `OPEL_KADETT_CHASIS_PROJECT_DRAFT` (`exampleCatalogDrafts.ts`) |
| `bmw-e30-325i-sin-motor` | BMW 325i E30 · Sin motor | `live` | `2.380 €` | `04:15:27` | `SB-1988-E30P` | Guadalajara, España | `@garaje_baviera` | 12 | `BMW_E30_SIN_MOTOR_PROJECT_DRAFT` (`exampleCatalogDrafts.ts`) |
| `mitsubishi-eclipse-proyecto` | Mitsubishi Eclipse 2G · Proyecto | `live` | `2.150 €` | `1d 22:08` (`166131s`) | `SB-1997-EC2G` | Alicante, España | `@jdm_levante` | 10 | `ECLIPSE_PROJECT_DRAFT` (`exampleCatalogDrafts.ts`) |
| `peugeot-205-gti-sin-motor` | Peugeot 205 GTI 1.9 · Sin motor | `upcoming` | `1.650 €` | Empieza en `09:15:00` (duración base `5d`) | `SB-1991-205P` | León, España | `@taller_paco_leon` | 0 | `PEUGEOT_205_SIN_MOTOR_PROJECT_DRAFT` (`exampleCatalogDrafts.ts`) |

---

## 2. Expediente precargado en Revisión Administrativa (`src/data/catalogData.ts`)

| Elemento | Archivo / Función | Datos ficticios | Pantallas que lo consumen |
| :--- | :--- | :--- | :--- |
| **Expediente semilla `PUB-DEMO-131`** | `src/data/catalogData.ts` → `createSeedAdminSubmission()` (cargado por `loadStoredSubmissions()` en `src/App.tsx`) | **SEAT 131 Supermirafiori 1600 TC (1979/1980)**, categoría `classic`, `status: 'pending'`, enviado por `Usuario Demo` (`usuario.demo@shitbid.es`), fecha fija `'2026-12-21T10:15:00.000Z'`, ITV caducada, rezume en tapa de balancines, 1 foto portada (reutiliza `cat_seat124_ranchera_1797898338715.jpg`), 3 comprobaciones admin (`chk-docs`, `chk-plates`, `chk-catalog`), con campos manuales de catálogo marcados (`modelIsManual`, `generationIsManual`, `versionIsManual`, `engineIsManual`). | `AdminReviewScreen.tsx`, `ProfileScreen.tsx` (sección *Mis anuncios enviados a revisión*), `DemoSessionBar.tsx` (contador `Revisión Admin (N)`). |

---

## 3. Usuarios, vendedores y compradores simulados

| Actor | Datos ficticios actuales | Archivo de origen | Pantallas que lo consumen |
| :--- | :--- | :--- | :--- |
| **Usuario demo autenticado** | `email: 'usuario.demo@shitbid.es'`, `displayName: 'Usuario Demo'`, `keepSignedIn: true`, `verificationStatus: 'verified'`. | `DEFAULT_DEMO_USER` en `src/App.tsx` (y valores por defecto del formulario en `src/screens/LoginScreen.tsx`, contraseña pre-rellena `'••••••••'`). | `App.tsx`, `DemoSessionBar.tsx`, `LoginScreen.tsx`, `ProfileScreen.tsx`, `PublishWizardScreen.tsx`, `FinalReviewStep.tsx`, `AdminReviewScreen.tsx`. |
| **Usuario personalizado (login simulado)** | Cualquier email y contraseña no vacíos introducidos en `LoginScreen.tsx` generan un `DemoUser` con `verificationStatus: 'verified'` sin validación real ni backend. | `handleLoginSubmit` en `src/App.tsx` y `src/screens/LoginScreen.tsx`. | Mismas que el usuario demo. |
| **14 vendedores de anuncios** | Handles ficticios (`@javier_madridsur`, `@raul_zgz`, `@marc_gti07`, `@iker_bizkaia`, `@alvaro_e46`, `@clasicos_mancha`, `@carlos_garaje94`, `@fasa_vintage`, `@sergio_mk2`, `@tomeu_600`, `@astur_motorsport`, `@garaje_baviera`, `@jdm_levante`, `@taller_paco_leon`). Son cadenas de texto planas sin perfil clicable ni relación con cuentas. | `INITIAL_VEHICLES` en `src/data/vehicles.ts`. | `VehicleDetailScreen.tsx`. |
| **Compradores / pujadores** | **No existen objetos de compradores ni perfiles de pujadores.** Solo existe el número entero `bidCount` por vehículo. | `INITIAL_VEHICLES` en `src/data/vehicles.ts`. | `HomeScreen.tsx` (filtro `Más pujas`), `VehicleDetailScreen.tsx` (muestra `N pujas`). |
| **Administrador** | **No existe cuenta ni rol de administrador.** Cualquier sesión (incluso Visitante) puede abrir `AdminReviewScreen.tsx` desde `DemoSessionBar.tsx`. | `DemoSessionBar.tsx` y `AdminReviewScreen.tsx`. | `DemoSessionBar.tsx`, `ProfileScreen.tsx`, `PublishSubmittedScreen.tsx`, `AdminReviewScreen.tsx`. |

---

## 4. Pujas, precios, temporizadores y fechas simuladas

| Elemento | Naturaleza ficticia / simulada | Dónde se define | Pantallas que lo consumen |
| :--- | :--- | :--- | :--- |
| **Precios (`currentBid`)** | Importes enteros estáticos en euros (`890 €` a `5.420 €`). No cambian al pulsar pujar (no existe flujo de puja funcional). | `src/data/vehicles.ts` (`INITIAL_VEHICLES`). | `VehicleCard.tsx` (`HomeScreen`, `FavoritesScreen`), `SearchScreen.tsx`, `VehicleDetailScreen.tsx`. |
| **Contador de pujas (`bidCount`)** | Valores estáticos entre `0` (en las 3 subastas `upcoming`) y `19` (`vw-golf-5-gti`). No existe historial de pujas ni incremento real. | `src/data/vehicles.ts`. | `HomeScreen.tsx` (ordenación `most_bids`), `VehicleDetailScreen.tsx`. |
| **Temporizadores (`remainingByVehicle`)** | Se inicializan al cargar la página a partir de `initialRemainingSeconds` (activas) o `startsInSeconds` (próximamente) y restan 1 segundo cada 1000 ms en cliente (`setInterval`). Al recargar la página se reinician a los valores iniciales. Si llegan a `0`, se quedan en `00:00:00` sin cambiar estado. | `src/App.tsx` (líneas 171–199) y `src/data/vehicles.ts`. | `HomeScreen.tsx`, `FavoritesScreen.tsx`, `SearchScreen.tsx`, `VehicleDetailScreen.tsx`. |
| **Fechas en fichas ficticias** | Fechas fijas codificadas en `updatedAt`, `veracityAcceptedAt` (por ejemplo `'2026-12-21T10:15:00.000Z'`, `'2026-12-21T16:40:00.000Z'`, `'2026-12-22T04:00:00.000Z'`) y vencimientos ITV (`'2027-02'`, `'2026-09'`, etc.). | `src/data/exampleAuctionDraft.ts`, `src/data/exampleCatalogDrafts.ts`, `src/data/catalogData.ts`. | `VehicleDetailScreen.tsx`, `AdminReviewScreen.tsx`. |
| **Versión legal de veracidad** | Cadena fija `VERACITY_TEXT_VERSION = 'v1.0-prototipo'`. | `src/data/catalogData.ts`. | `FinalReviewStep.tsx`, `AdminReviewScreen.tsx`, `App.tsx`. |

---

## 5. Fotografías y recursos visuales ficticios

| Tipo de recurso | Origen y alcance | Observaciones importantes | Pantallas que lo consumen |
| :--- | :--- | :--- | :--- |
| **Pontiac Firebird (11 fotos dedicadas)** | `src/assets/images/pontiac_firebird_*.jpg` y `fb_*.jpg` referenciados en `src/data/exampleAuctionDraft.ts`. | Es el único vehículo ficticio con set dedicado del mismo coche (portada, frontal, laterales, trasera, 3/4 trasera, salpicadero, asientos, motor, rueda y 2 daños). | `HomeScreen`, `SearchScreen`, `FavoritesScreen`, `VehicleDetailScreen`, `VehicleInspectionBlueprints`. |
| **Resto de los 13 vehículos (portadas propias + detalles reutilizados)** | `src/data/exampleCatalogDrafts.ts` importa imágenes de `src/assets/images/`. | Cada vehículo tiene su portada/vistas propias generadas, **pero varios comparten fotos genéricas de interior, rueda y desperfectos** (p. ej. `detail_used_interior_*.jpg`, `detail_classic_interior_*.jpg`, `detail_project_stripped_*.jpg`, `detail_bumper_scuff_*.jpg`, `fb_damage_paint_*.jpg`, `fb_damage_scratch_*.jpg`, `fb_wheel_alloy_*.jpg`, `fb_interior_dash_*.jpg`). | `HomeScreen`, `SearchScreen`, `FavoritesScreen`, `VehicleDetailScreen`, `VehicleInspectionBlueprints`. |
| **Portadas de selección de categoría** | `CATEGORY_CARDS` en `src/data/catalogData.ts` (`cat_accord_tourer_2005`, `cat_seat124_ranchera`, `cat_kadett_gsi_rojo`). | Reutiliza la foto del Accord Tourer y la del SEAT 124 Ranchera (que también se usa como portada del expediente semilla SEAT 131). | `CategorySelectionScreen.tsx`, `AdminReviewScreen.tsx`. |
| **Placa de matrícula simulada (`maskPlate`)** | Superposición visual CSS/HTML (`SHITBID AUTOSUBASTAS`) sobre la imagen; **no edita ni censura los píxeles reales del archivo de imagen**. | `PhotoUploadBox.tsx`, `ProjectStep2PhotosVideo.tsx`, `FinalReviewStep.tsx`. | Asistente de publicación (`Step2`, `ProjectStep2`, `FinalReviewStep`). |
| **Ilustración estado vacío de Favoritos** | `src/assets/images/favoritos_oso_camaro.jpg` (importada estáticamente). | Sustituyó a las ilustraciones anteriores de tortuga (que aún permanecen en disco sin usar). | `FavoritesScreen.tsx`. |

---

## 6. Documentación, estados de vehículos, catálogo y operaciones simuladas

| Área | Datos ficticios / simulados | Dónde están almacenados | Pantallas que los utilizan |
| :--- | :--- | :--- | :--- |
| **Documentación de vehículos de ejemplo** | Estados de ficha técnica, permiso de circulación, situación en Tráfico (`alta`, `baja_temporal`, `baja_definitiva`), etiqueta ambiental DGT (`cero`..`sin_etiqueta`), seguro e ITV inventados para cada uno de los 14 vehículos y el SEAT 131 semilla. **No existen archivos reales de documentación adjuntos** (`fichaTecnicaPhotos: []`, `permisoCirculacionPhotos: []`, `itvSheetPhotos: []`). | `src/data/exampleAuctionDraft.ts`, `src/data/exampleCatalogDrafts.ts`, `src/data/catalogData.ts`. | `VehicleDetailScreen.tsx`, `AdminReviewScreen.tsx`. |
| **Estados mecánicos, interiores, ruedas y proyectos** | Todos los historiales de mantenimiento, distribución, embrague, frenos, averías actuales, accidentes, profundidades de neumático y listas de piezas faltantes/incluidas de los 14 vehículos son redactados ficticios de ejemplo. | `src/data/exampleAuctionDraft.ts`, `src/data/exampleCatalogDrafts.ts`. | `VehicleDetailScreen.tsx`, `VehicleInspectionBlueprints.tsx`. |
| **Catálogo local de vehículos** | 43 marcas, 156 modelos, 198 generaciones, 201 versiones y 579 motorizaciones con códigos de motor, cilindradas y potencias pre-cargadas en cliente. Marcadas internamente como `verified: true` para probar el selector guiado sin API externa. | `src/data/expandedCatalog.ts` re-exportado como `SHITBID_LOCAL_CATALOG` en `src/data/catalogData.ts`. | `CatalogSelectorBlock.tsx` (`Step1VehicleData.tsx`). |
| **Verificación de cuenta y KYC** | Los 3 estados (`verified`, `pending`, `unverified`) son alternables libremente por el usuario desde botones de demostración. | `src/App.tsx`, `DemoSessionBar.tsx`, `ProfileScreen.tsx`, `VerificationGateModal.tsx`. | `DemoSessionBar.tsx`, `ProfileScreen.tsx`, `VerificationGateModal.tsx`, `PublishWizardScreen.tsx`. |
| **Nivel de verificación de ficha (`verificationPercent`)** | Fórmula local simulada (`observedInDocsCount * 15 + verifiedByShitbidCount * 20`, máx. 100%). No responde a verificaciones reales de DGT/Carfax/perito. | `evaluatePublishDraft()` en `src/utils/publishScoring.ts`. | `FinalReviewStep.tsx`, `ProfileScreen.tsx`, `AdminReviewScreen.tsx`. |
| **Operaciones de envío y revisión administrativa** | Enviar un borrador crea un `AdminSubmission` en `localStorage`. Cambiar su estado (`pending`, `in_review`, `needs_corrections`, `approved`, `rejected`) o marcar comprobaciones solo actualiza el estado local; **aprobar un expediente no crea ninguna subasta en `INITIAL_VEHICLES` ni inicia temporizador en portada**. | `src/App.tsx` (`handleSubmitDraft`, `handleUpdateSubmission`, `handleOpenSellerCorrection`), `localStorage['shitbid_proto_submissions_v1']`. | `PublishWizardScreen.tsx`, `PublishSubmittedScreen.tsx`, `ProfileScreen.tsx`, `AdminReviewScreen.tsx`. |
| **Vídeos de YouTube** | En el asistente, pegar una URL solo muestra una caja informativa «vista previa simulada»; en las fichas ficticias `youtubeUrl` está vacío (`''`). | `Step5VideoDescription.tsx`, `ProjectStep2PhotosVideo.tsx`, `FinalReviewStep.tsx`. | Asistente de publicación. |
| **Sugerencias rápidas del buscador** | Array fijo `['Mégane', 'Focus', 'Golf', 'SEAT 124', 'E30', 'Kadett']`. | `src/screens/SearchScreen.tsx`. | `SearchScreen.tsx`. |

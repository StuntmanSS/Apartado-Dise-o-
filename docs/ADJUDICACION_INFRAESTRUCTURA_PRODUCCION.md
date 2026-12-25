# SHITBID AUTOSUBASTAS — Diseño Técnico de Infraestructura para Producción
## Módulo: Gestión de Adjudicación, Comisiones, Justificantes PDF y Procedimiento de 30 Días

**Estado del documento:** Especificación técnica y de requisitos (FASE 4).  
**Alcance:** Este documento define la arquitectura objetivo para llevar el módulo `GESTIÓN DE ADJUDICACIÓN` desde el prototipo SPA actual a un entorno real de producción. **No** implica que estos componentes estén provisionados ni activos en el prototipo actual.

---

## 1. Principios de negocio no negociables

Cualquier implementación de producción debe hacer cumplir estas reglas **en el servidor y en la base de datos**, nunca únicamente en el navegador:

1. **Intermediación pura:** SHITBID actúa como intermediario de la subasta; no custodia el vehículo ni el precio de compraventa (`finalPrice`). El comprador paga directamente al vendedor.
2. **Comisiones fijas obligatorias:** `50,00 €` comprador + `50,00 €` vendedor (`100,00 €` totales, IVA incluido). No editables por la interfaz ni por parámetros del cliente.
3. **Plazo exacto de pago:** `48 horas` naturales exactas desde `adjudicatedAt`.
4. **Confirmación manual obligatoria:** La recepción de un justificante bancario en PDF **nunca** confirma un pago ni libera contactos. Solo cambia el estado a pendiente de revisión (*NARANJA*). La confirmación exige verificación administrativa manual en banco real y cubre el importe íntegro de `50,00 €`.
5. **Liberación simultánea e irrepetible:** Los contactos y la ficha del vehículo se liberan **únicamente** cuando tanto comprador como vendedor tienen el pago confirmado (*VERDE*). Una vez completada la liberación, no puede repetirse; ante fallo parcial solo se permite reintento individual del envío fallido.
6. **Procedimiento de 30 días post-liberación:**
   - Requiere confirmación independiente de comprador **y** vendedor para cerrar como compraventa confirmada.
   - Una incidencia activa pausa el cómputo del plazo hasta su resolución.
   - La prórroga de `+15 días` solo es válida si existe incidencia activa **y** aceptación explícita de ambas partes.
   - El cierre por inactividad **nunca** cuenta como venta completada ni suma en estadísticas del vendedor.
7. **Idempotencia e inmutabilidad de precio:** `1 subasta adjudicada = 1 expediente`. `finalPrice` proviene exclusivamente del cierre definitivo de `PRECIOS` (`closed_awarded`) y no puede alterarse posteriormente.

---

## 2. Backend y base de datos transaccional

### 2.1. Motor recomendado
Base de datos relacional transaccional (**PostgreSQL**) con aislamiento `READ COMMITTED` / bloqueos pesimistas (`SELECT ... FOR UPDATE`) en transiciones críticas (confirmación de pagos, registro de devoluciones, liberación de contactos y cierre de expedientes).

### 2.2. Modelo relacional mínimo y restricciones en base de datos

- **`adjudication_cases`**
  - `id` (UUID PK), `case_code` (UNIQUE, secuencial transaccional)
  - `auction_id` (UNIQUE NOT NULL — garantiza idempotencia `1 subasta = 1 expediente`)
  - `vehicle_id`, `seller_id`, `buyer_id` (NOT NULL, FK a tablas maestras)
  - `orientative_price_cents`, `starting_price_cents`, `final_price_cents` (INTEGER NOT NULL, `CHECK (> 0)`)
  - `reserve_outcome` (`'no_reserve' | 'reserve_met'`, NOT NULL — **nunca** almacenar `reserve_price` en campos visibles al comprador)
  - `final_auction_state` (`CHECK (final_auction_state = 'closed_awarded')`)
  - `adjudicated_at` (TIMESTAMPTZ NOT NULL)
  - `payment_deadline_at` (TIMESTAMPTZ GENERATED ALWAYS AS `adjudicated_at + interval '48 hours'` STORED)
  - `status` (ENUM controlado por máquina de estados en backend)
  - **Trigger de inmutabilidad:** impedir `UPDATE` sobre `final_price_cents`, `auction_id`, `vehicle_id`, `seller_id`, `buyer_id`, `adjudicated_at` tras la creación.

- **`adjudication_participants`**
  - `id` (UUID PK), `case_id` (FK), `role` (`'buyer' | 'seller'`), `UNIQUE (case_id, role)`
  - `required_commission_cents` (`INTEGER NOT NULL DEFAULT 5000 CHECK (required_commission_cents = 5000)`)
  - `payment_status` (`'pending' | 'receipt_uploaded' | 'confirmed'`)
  - `confirmed_amount_cents` (`CHECK (payment_status <> 'confirmed' OR confirmed_amount_cents = 5000)`)
  - `confirmed_by_admin_id` (FK a `users`, derivado de sesión del servidor), `confirmed_at` (TIMESTAMPTZ)
  - `bank_reference`, `payment_date`, `bank_account_id`

- **`receipt_upload_tokens`**
  - `id` (UUID PK), `case_id` (FK), `participant_id` (FK)
  - `token_hash` (BYTEA/TEXT UNIQUE — SHA-256 del token opaco; **nunca** guardar el token en claro)
  - `expires_at` (TIMESTAMPTZ NOT NULL — igual a `payment_deadline_at`, 48 h exactas)
  - `revoked_at` (TIMESTAMPTZ), `revocation_reason` (`'payment_confirmed' | 'case_closed' | 'superseded' | 'manual'`)

- **`bank_receipt_uploads`**
  - `id` (UUID PK), `case_id` (FK), `participant_id` (FK), `token_id` (FK)
  - `storage_object_key` (TEXT NOT NULL — ruta en almacenamiento privado)
  - `sha256` (CHAR(64) NOT NULL), `file_size_bytes` (INTEGER CHECK `> 0 AND <= 10485760`)
  - `scan_status` (`'pending' | 'clean' | 'quarantined'`), `review_status` (`'pending_review' | 'validated' | 'rejected'`)
  - `is_active` (BOOLEAN)

- **`invoices` y `rectifying_invoices`**
  - Numeración correlativa sin saltos gestionada en transacción en BD (ej. secuencia anual `SB-2026-000001` y `SB-R-2026-000001`).
  - En devoluciones, la transacción bloquea la factura original (`FOR UPDATE`) y verifica `SUM(rectificaciones_anteriores) + nueva_devolucion <= factura.amount_total_cents`.

- **`contact_releases` y `email_deliveries`**
  - `contact_releases`: `UNIQUE (case_id)` para impedir liberaciones duplicadas a nivel de base de datos.
  - `email_deliveries`: `idempotency_key` único por `(case_id, recipient_role, email_type, attempt_scope)` para permitir reintento individual de un correo fallido sin duplicar el correo ya entregado.

- **`post_release_procedures`, `post_release_incidents`, `post_release_warnings`**
  - Registro persistente del reloj de 30 días, pausas acumuladas (`accumulated_paused_ms`), confirmaciones independientes por parte autenticada, incidencias, consentimientos de prórroga (`+15 días`) y flags explícitos `counts_as_completed_sale` / `adds_to_seller_stats`.

---

## 3. Autenticación real y control de acceso (RBAC)

- **Identidad real en servidor:** Autenticación mediante proveedor gestionado o JWT/sesiones firmadas con cookies `HttpOnly`, `Secure` y `SameSite=Lax` (o `Strict` para panel administrativo).
- **Roles mínimos:**
  - `admin` / `finance_admin`: acceso al módulo `GESTIÓN DE ADJUDICACIÓN`, verificación de pagos, emisión de rectificativas, resolución de incidencias y exportación contable. **MFA obligatorio.**
  - `buyer` / `seller`: acceso **únicamente** a sus propios expedientes (validando `session.userId === case.buyerId || session.userId === case.sellerId`) para confirmar la compraventa, abrir incidencias o aceptar prórrogas en el procedimiento de 30 días.
  - `receipt_uploader` (sesión efímera por token firmado de carga): acceso estrictamente limitado a **un único** `case_id` + `participant_id` para subir PDF y consultar el estado de su propio envío.
- **Autoría inmutable:** Campos como `verifiedBy`, `releasedBy`, `reviewedBy` y `actor` del `audit_log` se toman **siempre** de la sesión verificada en el servidor, ignorando cualquier valor enviado desde el cliente.
- **Separación de datos:** Ningún endpoint público o de participante puede devolver datos de contacto de la contraparte antes de `contact_release.status === 'completed'`, ni exponer `reservePrice` bajo ninguna circunstancia.

---

## 4. Almacenamiento privado de documentos

- **Bucket privado (Object Storage):** Todos los justificantes PDF, facturas PDF, rectificativas y fichas de vehículo se almacenan en un bucket **sin acceso público** (`Block Public Access`), cifrado en reposo (SSE-KMS) y con versionado / retención legal (WORM o Object Lock en cumplimiento fiscal).
- **Flujo seguro de subida de justificantes:**
  1. El cliente solicita permiso al backend presentando su token de carga válido.
  2. El backend verifica estado del expediente (ni cerrado ni pago ya confirmado), expiración del token y límites de tasa (*rate limiting*).
  3. El archivo se recibe en un endpoint o bucket de cuarentena (`quarantine/`).
  4. Un worker en servidor valida: firma mágica `%PDF-`, estructura PDF real (parser estricto), ausencia de acciones embebidas (`/JavaScript`, `/Launch`, `/OpenAction`, `/EmbeddedFile`), tamaño `<= 10 MB` y escaneo antivirus (p. ej. ClamAV / servicio gestionado) + opcionalmente sanitización CDR (re-renderizado seguro de PDF).
  5. Solo si el escaneo es `clean`, se mueve al bucket privado definitivo y se registra su `sha256`.
- **Descarga y vista previa seguras:**
  - Generación de **Signed URLs** de muy corta duración (60–120 segundos) emitidas solo tras comprobar permisos RBAC y registrar la descarga en `audit_log`.
  - Cabeceras obligatorias al servir PDFs: `Content-Disposition: attachment` (o visor aislado en subdominio sandbox sin cookies de sesión), `X-Content-Type-Options: nosniff` y `Content-Security-Policy: sandbox`.

---

## 5. Protección criptográfica de tokens de carga

- **Generación:** 256 bits de entropía criptográfica (`crypto.randomBytes(32)` en Base64URL) o token opaco vinculado en BD + firma HMAC-SHA256 con clave almacenada en Secret Manager (con soporte de rotación de claves).
- **Almacenamiento seguro:** En BD solo se persiste `SHA-256(token)`. Si la base de datos se filtra, los enlaces activos no pueden reconstruirse.
- **Transporte y exposición:**
  - El enlace de correo apunta a una ruta privada que intercambia el token por una sesión acotada en memoria/cookie de corta vida o lo valida por `POST` (evitando filtraciones en logs de proxy, `Referer` o historial).
  - Cabecera `Referrer-Policy: no-referrer` en la página del portal de carga.
- **Ciclo de vida estricto (reloj del servidor):**
  - Validez máxima: `48 horas` exactas desde `adjudicated_at`.
  - Invalidación automática inmediata al confirmar el pago del participante (`payment_status = 'confirmed'`) o al cerrarse el expediente.
  - `Rate limiting` por IP y por `token_hash` para bloquear fuerza bruta y abuso de almacenamiento.

---

## 6. Envío real de correos y facturación legal

- **Proveedor transaccional:** Servicio dedicado (Postmark, Amazon SES, Resend o SendGrid) con autenticación completa del dominio (`SPF`, `DKIM`, `DMARC` en política `quarantine`/`reject`).
- **Cola asíncrona e idempotente:**
  - Los correos de requerimiento de pago, liberación de contactos, avisos del plazo de 30 días y devoluciones se encolan en una tabla/cola transaccional (*Transactional Outbox*).
  - Cada destinatario tiene un trabajo independiente; si falla el correo del vendedor, el del comprador queda marcado como enviado y el reintento actúa exclusivamente sobre el destinatario fallido.
  - Webhooks del proveedor actualizan el estado real (`queued`, `sent`, `delivered`, `bounced`, `complained`).
- **Generación de PDFs en servidor:**
  - Las facturas (`50,00 €`), facturas rectificativas y fichas de adjudicación se generan en servidor a partir de plantillas verificadas, firmadas y archivadas con hash SHA-256 inmutable.
  - Preparación para requisitos fiscales españoles (numeración correlativa sin huecos, conservación 4–6 años, integración futura con **VERI*FACTU** / Ley Antifraude cuando corresponda en fase de producción fiscal).
  - **Sin pasarela de pagos en esta fase:** las comisiones siguen abonándose por transferencia bancaria verificada manualmente en cuenta de SHITBID.

---

## 7. Programación real de vencimientos y notificaciones

En el navegador no existen trabajos en segundo plano fiables. En producción se requiere un **scheduler + worker idempotente en servidor** ejecutándose de forma periódica (cada 5–15 minutos):

1. **Control del plazo de 48 h de comisiones:**
   - Detecta expedientes donde `NOW() > payment_deadline_at` y al menos un participante sigue sin pago confirmado.
   - Emite alertas internas al equipo administrativo y aplica la política de recordatorio o cierre por impago definida por negocio.
2. **Motor de avisos del procedimiento de 30 días:**
   - Evalúa únicamente expedientes en estado `en_plazo_30_dias` o `prorroga_15_dias` (**salta** los expedientes con incidencia activa `pausado_por_incidencia`).
   - Dispara avisos idempotentes (registrados en `post_release_warnings` con clave única por hito) en:
     - **Día 20** (recordatorio preventivo a partes pendientes de confirmar).
     - **Día 27** (aviso de proximidad de cierre — 3 días restantes).
     - **Día 29** (último aviso — 24 horas restantes).
3. **Cierre automático por inactividad:**
   - Cuando `NOW() >= current_deadline_at`, no existe incidencia activa y faltan confirmaciones de alguna parte:
     - Cierra el expediente como `cerrado_por_inactividad`.
     - Fija `counts_as_completed_sale = FALSE` y `adds_to_seller_stats = FALSE`.
     - Revoca tokens pendientes y escribe entrada inmutable en `audit_log` con actor `system:scheduler`.

---

## 8. Registro de auditoría inmutable

- **Tabla `audit_log` *append-only*:** El usuario de base de datos de la aplicación solo tiene permisos `INSERT` y `SELECT` sobre `audit_log` (sin `UPDATE` ni `DELETE`).
- **Eventos obligatorios a registrar:**
  - Creación de expediente desde cierre de `PRECIOS` (incluyendo hash del `finalPrice`).
  - Envío, entrega, rebote y reintento de correos.
  - Emisión, uso, rechazo y revocación de tokens de carga.
  - Subida, validación antivirus, rechazo y reemplazo de justificantes PDF.
  - Confirmación de pago (con importe, referencia bancaria y `admin_id`).
  - Liberación de contactos (incluyendo intentos bloqueados).
  - Emisión de facturas, rectificativas y devoluciones (con acumulado).
  - Confirmaciones de compraventa, incidencias, prórrogas, avisos y cierres del procedimiento de 30 días.
  - **Descargas y accesos de lectura** a documentos privados (justificantes, facturas, rectificativas y exportación contable).
- **Integridad verificable:** Opcionalmente encadenar cada fila con `previous_hash` + `entry_hash = SHA-256(...)` y exportar volcados periódicos a almacenamiento WORM.

---

## 9. Protección de documentos y datos personales (RGPD)

- **Minimización de datos en correos y URLs:**
  - Nunca incluir DNI/NIF, dirección postal completa ni justificantes bancarios de terceros en el cuerpo de correos de requerimiento.
  - En los enlaces de carga, nunca codificar nombres, emails, teléfonos ni matrículas en la URL.
- **Confidencialidad de `reservePrice`:**
  - El precio de reserva privado del vendedor reside solo en el backend y en los DTOs administrativos/del propio vendedor; nunca se serializa en respuestas del comprador ni en la ficha pública.
- **Aislamiento de documentos de terceros:**
  - El justificante bancario del comprador contiene datos bancarios personales (IBAN, titular): solo es accesible para administradores autorizados y el propio remitente, **nunca** para la contraparte.
- **Política de retención y supresión:**
  - Datos contables y facturas: retención legal mínima obligatoria (4 a 6 años según normativa mercantil/tributaria española) con acceso restringido.
  - Justificantes bancarios y logs de acceso: cifrados y sujetos a calendario de purga o anonimización una vez vencido el plazo legal/reclamaciones.
  - Copias de seguridad cifradas con gestión separada de claves y pruebas periódicas de restauración.

---

## 10. Checklist de paso a producción (orden recomendado)

1. Provisionar base de datos PostgreSQL con esquema, restricciones `CHECK/UNIQUE` y triggers de inmutabilidad.
2. Implementar API backend con autenticación real, RBAC y validación de `PRECIOS -> ADJUDICACIÓN` en servidor.
3. Configurar bucket privado con cuarentena, escaneo antivirus y URLs firmadas.
4. Implementar emisión y validación HMAC/SHA-256 de tokens de carga en servidor.
5. Integrar proveedor de correo transaccional con cola *outbox* e idempotencia por destinatario.
6. Desplegar scheduler/worker en servidor para vencimientos de 48 h y procedimiento de 30 días.
7. Activar `audit_log` *append-only*, monitoreo de errores y pruebas de penetración sobre el portal de carga y permisos RBAC.

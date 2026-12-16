# Esquema de datos y pantallas

## Esquema (Postgres / Supabase)

| Tabla | Para qué sirve | Quién la lee | Quién la escribe |
|---|---|---|---|
| `studio_settings` | Una sola fila: nombre, logo, colores, WhatsApp, link de reservas, visitas por tarjeta (6), premio, días de recordatorio (21), beneficio, mensaje, textos legales | Todos (es público: sale en `/unirme`) | Administradora |
| `profiles` | Una por usuaria de Auth. `role` = `clienta` o `admin`. Datos, consentimientos, `qr_token` aleatorio, `referral_code` | Ella misma / administradora | Ella (solo nombre, WhatsApp, cumpleaños, promos) / administradora. El rol solo cambia desde SQL |
| `cards` | Una tarjeta por ciclo. `visits_required` se congela al crearla. Estado: `activa` → `completa` (premio por canjear) → `canjeada` (cerrada, queda en el historial). Una sola abierta por clienta (índice único) | Ella / administradora | Solo funciones del servidor |
| `visits` | Cada círculo. `kind`: `normal`, `bonus` (por recomendación), `premio` (el 6.º gratis). Se anulan (`voided_at`), no se borran. Índice único: una visita por clienta por día salvo `same_day_override` | Ella (las no anuladas) / administradora | Solo funciones del servidor |
| `rewards` | Un premio por tarjeta: `disponible` → `canjeado` (o `anulado` si se deshizo) | Ella / administradora | Solo funciones |
| `referrals` | Amiga ↔ quien la recomendó. Una fila por amiga (`referred_id` único). `pendiente` → `visita_sumada` (o `en_espera` si la tarjeta de quien recomendó está llena) | Quien recomendó (vía función) / administradora | Trigger de alta y funciones |
| `reminders` | Cada recordatorio enviado: quién, cuándo, mensaje, canal | Administradora | Función |
| `audit_log` | Quién hizo qué y cuándo (suma, deshacer, canje, edición, config, envío) | Administradora | Solo funciones |
| `client_notes` | Notas privadas de la administradora sobre cada clienta (aparte de `profiles` para que la clienta nunca las lea) | Administradora | Administradora |

Funciones de servidor (todas `security definer`, con chequeo de rol, dentro de una transacción y con bloqueo de fila por clienta):
`sumar_visita`, `canjear_premio`, `deshacer_visita`, `clientas_para_recordar`, `marcar_recordatorio_enviado`, `resumen_admin`, `mis_recomendaciones`, `log_audit`.

Reglas clave: la clienta no tiene permisos de escritura sobre `cards`, `visits`, `rewards`, `referrals` (ni por RLS ni por `GRANT`); el QR usa `profiles.qr_token` (32 hex aleatorios); día calendario = `America/Argentina/Buenos_Aires`.

## Pantallas

**Públicas**
- `/` — entrada: redirige según sesión y rol
- `/unirme` — registro en un paso + código de 6 dígitos (destino del QR del estudio)
- `/ingresar` — acceso con código para quien ya tiene cuenta (incluye administradora)
- `/r/[codigo]` — enlace de recomendación → guarda el código y lleva a `/unirme`
- `/terminos`, `/privacidad` — textos editables desde configuración

**Clienta**
- `/tarjeta` — tarjeta, QR personal, reservar, recomendar, próxima fecha, historial, cómo instalar la app
- `/amigas` — enlace para compartir y estado de cada amiga
- `/perfil` — editar sus datos, promociones, cerrar sesión

**Administradora**
- `/admin` — resumen
- `/admin/sumar` — escanear QR o buscar por nombre/teléfono
- `/admin/clientas` — buscador, filtros, alta manual, CSV
- `/admin/clientas/[id]` — ficha: +1 relleno, canjear, deshacer, historial, notas, auditoría
- `/admin/recordatorios` — lista diaria, mensaje editable, botón WhatsApp
- `/admin/qr` — QR del estudio y PDF A5
- `/admin/configuracion` — todos los ajustes del estudio

**Técnicas**: `/manifest.webmanifest`, `/icons/[tamaño]`, `/api/admin/clientas.csv`, `/api/admin/qr-estudio`, service worker.

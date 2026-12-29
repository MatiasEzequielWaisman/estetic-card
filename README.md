# Tarjeta de fidelidad para estudios de pestañas

PWA mobile-first en español rioplatense. Las clientas se registran escaneando un QR, tienen su tarjeta de relleno (5 pagos + el 6.º gratis) y la administradora suma visitas escaneando el QR personal de cada clienta.

**Stack:** Next.js 16 (App Router, Server Actions) · TypeScript · Tailwind 3 · Supabase (Postgres, Auth, RLS, Storage) · listo para Vercel.

Esquema de datos y lista de pantallas: [`docs/01-esquema-y-pantallas.md`](docs/01-esquema-y-pantallas.md).

## Qué incluye

- **Clienta:** registro en un paso (`/unirme`), ingreso sin contraseña con código de 6 dígitos por email, tarjeta con contador y QR personal, próxima fecha sugerida, historial, recomendaciones (`/r/CODIGO`), instalación como app.
- **Administradora (`/admin`):** resumen, sumar visita (cámara o buscador), fichas con historial, notas privadas y registro de cambios, deshacer, canje de premio, recordatorios por WhatsApp (21 días), alta manual, exportación CSV, QR del estudio en PDF A5 y configuración (nombre, logo, colores, premio, WhatsApp, link de reservas, mensaje).
- **Reglas en la base de datos** (no en el navegador): una visita por día por clienta (salvo confirmación explícita), premio al completar 6/6, canje que cierra la tarjeta y abre una nueva, recomendación acreditada una sola vez cuando la amiga hace su primera visita, bloqueo de autorrecomendación y de teléfonos/emails duplicados. Todo corre en funciones `SECURITY DEFINER` con bloqueo de fila.
- **Seguridad:** RLS en todas las tablas; las clientas solo leen sus datos y solo pueden editar nombre, teléfono, cumpleaños y promos. El QR usa un token aleatorio, nunca el teléfono ni un id.

## Instalación

Requisitos: Node 20+ y un proyecto de [Supabase](https://supabase.com).

```bash
npm install
cp .env.example .env.local   # completá las variables
npm run dev
```

### Variables de entorno

| Variable | Dónde se usa | Notas |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | navegador y servidor | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | navegador y servidor | clave `anon` / `publishable` |
| `SUPABASE_SERVICE_ROLE_KEY` | solo servidor | **Secreta.** Nunca la expongas ni la subas al repo |
| `NEXT_PUBLIC_SITE_URL` | QR y links | URL pública, ej. `https://tu-app.vercel.app` |

### 1. Base de datos

Aplicá las dos migraciones, en orden:

```bash
npx supabase link --project-ref <tu-ref>
npx supabase db push
```

O pegá en el SQL Editor de Supabase: `supabase/migrations/20260101000000_init.sql` y después `20260101000100_storage.sql` (crea el bucket público `branding` para el logo).

### 2. Auth (importante)

1. **Authentication → Providers → Email**: activado.
2. **Authentication → Email Templates**: editá **las dos** plantillas, *Magic Link* y *Confirm signup*, para que muestren el código con `{{ .Token }}`, por ejemplo: `Tu código es: {{ .Token }}`.
3. **Authentication → URL Configuration**: poné tu dominio como *Site URL*.
4. Configurá un **SMTP propio** (Resend, Brevo, etc.). El SMTP incluido en Supabase tiene un límite muy bajo de emails por hora y no sirve para producción.

### Ingreso con Google (opcional)

El botón "Continuar con Google" aparece en `/ingresar` y `/unirme` cuando la variable de servidor `GOOGLE_LOGIN=1` está puesta. Orden para activarlo:

1. **Google Cloud Console** → proyecto → *APIs y servicios → Pantalla de consentimiento de OAuth* (tipo "Externo", con nombre de la marca y un email de contacto) → *Credenciales → Crear credenciales → ID de cliente de OAuth* (tipo "Aplicación web").
   En *URI de redireccionamiento autorizados* poné **`https://<tu-proyecto>.supabase.co/auth/v1/callback`** (el de Supabase, no el de tu sitio).
2. **Supabase** → *Authentication → Sign In / Providers → Google*: activalo y pegá el *Client ID* y el *Client Secret*.
3. **Supabase** → *Authentication → URL Configuration*: en *Redirect URLs* agregá `https://<tu-sitio>/auth/callback` (y `http://localhost:3000/auth/callback` para probar en tu compu).
4. En Vercel (o `.env.local`) poné `GOOGLE_LOGIN=1` y volvé a desplegar.

Cómo funciona: la clienta elige su cuenta de Google y vuelve a `/auth/callback`, que canjea el código por la sesión. Si el email ya tenía cuenta (por código), entra a esa misma tarjeta. Si es nueva, el trigger de la base crea el perfil (rol siempre `clienta`) con el nombre de Google y pasa a `/completar`, donde pide el WhatsApp, los términos y la privacidad (obligatorios) y el cumpleaños y las promos (opcionales). Ahí también se aplica la recomendación de una amiga (enlace `/r/CÓDIGO`) con las mismas reglas que el registro por email. Hasta completar ese paso no puede usar la tarjeta.

## Modo de prueba (sin email)

Para probar la app sin configurar SMTP ni plantillas de email, agregá a `.env.local`:

```bash
TEST_LOGIN=1
```

Con eso, `/ingresar` y `/unirme` te dejan entrar solo con el email, sin código, y se muestra un aviso en pantalla. Sirve para probar con la administradora y con varias clientas. **No lo actives en el sitio definitivo**: cualquiera que sepa el email de una cuenta podría entrar con ella. Para pasar a producción, sacá la variable y configurá el SMTP y las plantillas con `{{ .Token }}` (paso 2).

### 3. Crear la primera administradora

Las cuentas nuevas siempre nacen como `clienta`; el rol admin solo se asigna con la clave de servicio o por SQL.

```bash
NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... \
  npm run crear-admin -- tu@email.com "Tu Nombre"
```

El script crea o promueve ese usuario. Después ingresá en `/ingresar` con ese email: te llega un código y entrás directo a `/admin`.

Alternativa por SQL (la persona ya tiene que haberse registrado):

```sql
update profiles set role = 'admin' where email = 'tu@email.com';
```

### 4. Configurar el estudio

En `/admin/configuracion` cargás nombre, logo, colores, premio, cantidad de visitas por tarjeta, días de recordatorio, WhatsApp, link de reservas y mensaje del recordatorio. Mientras no cargues WhatsApp ni link de reservas, la tarjeta muestra "Pronto vas a poder reservar desde acá" y el resumen te avisa. Después imprimí el QR desde `/admin/qr`.

### 5. Deploy en Vercel

Importá el repo, cargá las cuatro variables de entorno y desplegá. Zona horaria de las fechas: `America/Argentina/Buenos_Aires`.

## Tests

```bash
npm test          # unitarios (teléfonos, etc.)
npm run test:db   # flujos de base de datos sobre un Postgres temporal
npm run typecheck
```

`test:db` necesita Postgres instalado localmente. Cubre los casos pedidos:

- sumar dos veces el mismo día (bloqueado, y permitido con confirmación);
- llegar a 6/6 y canjear (se abre tarjeta nueva 0/6);
- recomendar a una amiga (acredita una sola vez, autorrecomendación bloqueada);
- una clienta intentando ver o modificar datos de otra (RLS);
- además: deshacer, recordatorios, duplicados, auditoría y 4 altas simultáneas (1 sola visita se guarda).

## Extensiones previstas

- **WhatsApp oficial:** `src/lib/whatsapp/index.ts` define la interfaz `ReminderChannel`. Hoy se usa el envío manual (abre `wa.me` con el mensaje armado); hay un esqueleto para la Cloud API.
- **Apple/Google Wallet:** `src/lib/wallet/index.ts` es el punto de enganche.

## Límites conocidos (leer antes de salir a producción)

- Se probó con un Postgres 16 y PostgREST reales y con un navegador automatizado (flujo completo, 64 comprobaciones), pero **con un sustituto casero de Supabase Auth, no contra un proyecto Supabase real**. Hacé una prueba de ingreso con código en tu proyecto antes de lanzar.
- **El escáner con cámara no se pudo probar** (el entorno no tiene cámara). La búsqueda por nombre o teléfono sí está probada. Probalo en un celular real (requiere HTTPS).
- Los textos de `/terminos` y `/privacidad` son una base genérica: que los revise un profesional (Ley 25.326 de protección de datos personales).
- Pagos, agenda propia y wallets están fuera de alcance.

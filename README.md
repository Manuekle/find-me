# Encuentra

Plataforma tecnológica de apoyo comunitario para localizar personas, reportar personas encontradas y reunir familias durante emergencias en Colombia.

> **Aviso:** plataforma independiente. No reemplaza el Registro Nacional de Desaparecidos (RND) ni los mecanismos oficiales de reporte. Los casos oficiales deben reportarse también ante las autoridades.

## Stack

- **Next.js 15** (App Router, server components, server actions) + TypeScript + Tailwind v4
- **Neon** (Postgres) — esquema en `schema.sql`, autorización verificada en cada acción del servidor
- Auth propia: sesiones JWT firmadas (jose), hash de contraseñas (bcryptjs)
- QR: `qrcode` (generación) + `BarcodeDetector` nativo (escaneo) con fallback manual
- Matching heurístico puro (`src/lib/matching.ts`) — la IA propone, humanos deciden
- Tests: Vitest (`tests/`)

## Configuración

```bash
cp .env.example .env.local
# DATABASE_URL: rol de app limitado (solo DML). NO usar el owner.
# DATABASE_URL_ADMIN: rol propietario, SOLO para npm run db:apply / db:seed (local/CI).
# AUTH_SECRET:  openssl rand -base64 48
# Web push (opcional, sin cuentas): node scripts/gen-vapid.mjs

npm install
npm run db:apply   # aplica schema.sql (usa DATABASE_URL_ADMIN)
npm run db:seed    # demo: admin@encuentra.co + casos de ejemplo (imprime la contraseña)
npm run dev
```

## Notificaciones (sin cuentas externas)

- **Web push**: claves VAPID locales (`node scripts/gen-vapid.mjs`), entrega vía push services del navegador (gratis). Activación en `/perfil` → "Avisos en el navegador". Requiere HTTPS en producción (localhost funciona).
- **Email**: `EMAIL_PROVIDER=smtp` + `SMTP_*` (Gmail con app password, Brevo, Mailgun, Zoho…) o `resend`. Sin proveedor configurado, las notificaciones solo quedan in-app + log (con warning en producción).

## Scripts

| Script | Función |
|---|---|
| `npm run dev` | dev server |
| `npm run build` / `start` | producción |
| `npm test` | Vitest |
| `npm run typecheck` | tsc |
| `npm run db:apply` | aplicar esquema |
| `npm run db:seed` | datos demo |

## Estructura

```
schema.sql                 # DDL completo + triggers (auditoría append-only)
src/app/                   # páginas (App Router)
  /p/[token]               # resolución de QR (servidor valida estado y permisos)
  /casos/[num]             # caso público por número
  /reportar /encontrado    # flujos A y B
  /salvo                   # modo "estoy a salvo" (sin login)
  /escanear                # escáner QR
  /admin/*                 # panel de administración
src/actions/               # server actions (autorización en cada una)
src/lib/                   # core: ids, matching, moderación, sesión, validadores
src/server/                # consultas + serialización segura
src/components/            # UI (mobile-first, alto contraste)
tests/                     # matching, tokens, moderación, validadores
scripts/                   # apply-schema, seed
```

## Seguridad y privacidad

- IDs públicos no predecibles (`CASE-2026-8F42K`, tokens Crockford base32)
- El token del QR **nunca** viaja en claro en la DB: solo hash (sha256) + cifrado AES-256-GCM con `AUTH_SECRET`
- RBAC (PUBLIC → ADMIN) verificado server-side en cada mutación; anti-IDOR en lecturas
- Datos clasificados PUBLIC / PRIVATE / HIGHLY_SENSITIVE; serialización con `src/lib/safe.ts`
- Menores de edad: capa especial (oculta ubicación detallada, exige relación del reportero, revisión prioritaria)
- Moderación de aportes anónimos y textos con patrones de riesgo (teléfonos, documentos, direcciones, señalamientos)
- Auditoría append-only (trigger SQL bloquea UPDATE/DELETE)
- Rate limiting por IP/email; validación de imágenes por magic bytes (JPG/PNG/WebP, máx 5 MB)
- Consentimientos Ley 1581/2012; aviso permanente sobre el RND; links a autoridades oficiales

## Pendiente para producción

- Sustituir storage local (`public/uploads`) por R2/S3 + CDN
- Email real: configurar `EMAIL_PROVIDER=resend` + `RESEND_API_KEY`
- Push: conectar proveedor web-push sobre `push_subscriptions`
- Integración oficial (Medicina Legal, Fiscalía, Policía): tablas listas (`external_case_refs`), nunca scraping ni APIs inventadas
# find-me

# Admin Panel

Frontend admin dashboard built with React, TypeScript, and Vite.

## Backend & Infrastructure

- **Database / Backend Services:** Connected to **Supabase**
- **Server Hosting:** Running on **Render**
- **Domain:** `trishulindustry.com` (registered/managed via **Cloudflare**)
- **API Base URL:** https://studyflow-api.trishulindustries.online

## Environment Variables

Configure `.env` in the project root:

```env
VITE_API_URL=https://studyflow-api.trishulindustries.online
```

## Local Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## WhatsApp Integration (QR Beta & Official API)

StudyFlow supports two WhatsApp connection options in **Settings → WhatsApp Connection** (`?tab=whatsapp`):

1. **Connect via Official API (coming soon):** Preserves the Meta WhatsApp Cloud API integration hooks (`WHATSAPP_PROVIDER_MODE=OFFICIAL_API`, `WHATSAPP_OFFICIAL_API_ENABLED=true`, `META_WHATSAPP_ACCESS_TOKEN`, `META_WHATSAPP_PHONE_NUMBER_ID`).
2. **Connect via QR (beta):** Isolated Baileys WhatsApp Web session module (`/api/whatsapp/qr/*`) wired into the `Frontend → Backend → n8n` flow.

### Backend Environment Flags (`Backend-code/.env`)

```env
# Provider mode: 'QR_BETA' | 'OFFICIAL_API' | 'N8N_ONLY'
WHATSAPP_PROVIDER_MODE=QR_BETA
WHATSAPP_QR_ENABLED=true
WHATSAPP_QR_DIRECT_SEND=true
WHATSAPP_QR_AUTH_DIR=.whatsapp-sessions
WHATSAPP_DEFAULT_COUNTRY_CODE=91

# Reserved for Official Meta WhatsApp Cloud API
WHATSAPP_OFFICIAL_API_ENABLED=false
META_WHATSAPP_ACCESS_TOKEN=
META_WHATSAPP_PHONE_NUMBER_ID=

# Local n8n webhook bridge (never hardcode secrets)
N8N_WEBHOOK_URL=http://localhost:5678/webhook/studyflow-whatsapp
N8N_WEBHOOK_SECRET=your-shared-secret
N8N_WEBHOOK_TIMEOUT_MS=5000
```

### Local Setup & Testing Steps

1. **Start n8n + PostgreSQL:** `cd ../n8n-local && docker compose up -d` (dashboard at `http://localhost:5678`).
2. **Start Backend:** `cd ../Backend-code && npm run start:dev` (runs on `http://localhost:3000`).
3. **Start Admin Frontend:** `npm run dev` (runs on `http://localhost:5173`).
4. **Link WhatsApp via QR:** Open **Settings → WhatsApp Connection**, click **Generate QR Code**, and scan with WhatsApp **Linked Devices**.
5. **Test Flow:** Trigger a test/broadcast from **Messages & Broadcast** or **Settings → Send Test** — the frontend calls the backend (`localhost:3000`), which dispatches to `n8n` (`X-N8N-Webhook-Secret`) and delivers via the connected QR session.

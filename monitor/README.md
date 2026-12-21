# PrcDrop API Monitor

Standalone static dashboard for monitoring the **PrcDrop** Flask API (`api.prcdrop.me`), workers, scrapers, email delivery, and configured store selectors.

## Environment Variables

Copy `.env.example` to `.env`:

- `VITE_API_BASE_URL` — Flask API origin without trailing slash (default: `https://api.prcdrop.me`)
- `VITE_USE_MOCKS` — `true` for simulated preview data, `false` to query the live Flask API on load; defaults to demo in development and live in production

You can also switch between **Demo** and **Live** mode or change the API base URL directly in the UI.

## Local Development

```bash
cd monitor
npm install
npm run dev
```

## Build & Deploy (AWS S3 + CloudFront / Vercel / Netlify)

```bash
cd monitor
npm run build
```

Deploy the generated `monitor/dist/` directory to your subdomain (for example `status.prcdrop.me`). Make sure your Flask API CORS configuration allows requests from that origin for `GET /status` and `POST /reload-selectors`.

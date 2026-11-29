# Planinvest

Simple financial simulator for planning investments, goals, and currency conversion.

## What it does

The app has three tools:

1. **Compound interest** — calculates how money grows over time with an initial amount, monthly contributions, rate, and period.
2. **Goal** — shows how much you need to invest each month to reach a target and compares other contribution options.
3. **Currencies** — converts amounts between currencies using reference rates from the [Frankfurter API](https://www.frankfurter.app/).

> Exchange rates are for reference only and are **not** real-time market quotes.

## How to run

```bash
npm run dev --prefix frontend
```

Open: [http://127.0.0.1:5173](http://127.0.0.1:5173)

The FX API (`/api/*`) runs locally with the same Netlify Functions.

## Deploy (Netlify)

Site: [planinvest.netlify.app](https://planinvest.netlify.app)

- Base directory: `frontend`
- Build: `npm run build`
- Publish: `dist`
- API: Netlify Functions (`/api/currencies`, `/api/rates`)

Pushing to `main` triggers automatic deploy.

## Structure

```
frontend/                     → React + Vite UI
frontend/netlify/functions/   → FX API (local and production)
netlify.toml                  → build and publish config
```

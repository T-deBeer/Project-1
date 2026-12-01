# Finwise website

A simple static website for Finwise, ready to deploy on Netlify.

## Files

- `index.html` — the page content and contact form
- `styles.css` — styling, with light and dark themes
- `netlify.toml` — Netlify settings (publishes the project root, no build step)

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
npx serve .
```

## Deploy on Netlify

1. In Netlify, choose **Add new site → Import an existing project** and select this repository.
2. Leave the build command empty and the publish directory as `.` (already set in `netlify.toml`).
3. Deploy. The contact form uses Netlify Forms (`data-netlify="true"`), so submissions appear under **Forms** in the Netlify dashboard once the site is live.

## Before launch

- Confirm the copy in `index.html` with Finwise. It is based on public information about the product (budgeting, net worth tracking, forecasting, household organization, bank syncing and AI insights). Pricing is intentionally not listed.
- Replace the contact-form placeholder wording if needed.

## API (Netlify Functions)

The backend is a set of small, stateless functions. They perform calculations only and store nothing. Requests go to `/api/*`, which Netlify rewrites to `/.netlify/functions/*`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| POST | `/api/budget` | Summarize spending against budgets and flag overspend |
| POST | `/api/net-worth` | Total assets, liabilities and net worth |
| POST | `/api/forecast` | Project a balance month by month |

Example:

```bash
curl -X POST https://YOUR-SITE.netlify.app/api/forecast \
  -H 'content-type: application/json' \
  -d '{"starting_balance":1000,"monthly_income":2000,"monthly_expenses":2500,"months":3}'
```

Run the tests with `npm test` (Node 18+, no dependencies).

Bank syncing and user accounts are not implemented. They need a database and authentication, and bank data needs a licensed provider. Add those before storing real financial data.

# BudgetButler website

A static website for BudgetButler, with a small API, ready to deploy on Netlify.

## Files

- `index.html`: the page content and contact form
- `styles.css`: layout and styling, with light and dark themes
- `netlify.toml`: Netlify settings. It publishes the project root and routes `/api/*` to the functions.
- `netlify/functions/`: the API endpoints
- `netlify/lib/`: shared helpers and calculations
- `tests/api.test.mjs`: API tests

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
npx serve .
```

## Deploy on Netlify

1. In Netlify, choose **Add new site**, then **Import an existing project**, and select this repository.
2. Leave the build command empty. Set the publish directory to `.` (already set in `netlify.toml`).
3. Deploy. Contact form submissions appear under **Forms** in the Netlify dashboard.

## API

The functions do calculations only. They store no data. Requests to `/api/*` are rewritten to `/.netlify/functions/*`.

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/api/health` | Returns status |
| POST | `/api/budget` | Compares spending with each category's budget and flags overspend |
| POST | `/api/net-worth` | Returns total assets, total liabilities and net worth |
| POST | `/api/forecast` | Projects a balance month by month |

Example:

```bash
curl -X POST https://YOUR-SITE.netlify.app/api/forecast \
  -H 'content-type: application/json' \
  -d '{"starting_balance":1000,"monthly_income":2000,"monthly_expenses":2500,"months":3}'
```

Run the tests with `npm test`. They need Node 18 or later and no dependencies.

## Not yet built

- Bank connections and user accounts. Bank data needs a licensed provider, and accounts need a database and authentication.
- Storage. Don't send real financial data until these are in place.

## Before launch

- Confirm the copy in `index.html` with the client. It reflects public information about the product only.
- The sample budget in the hero is illustrative. Replace or label it as needed.

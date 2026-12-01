import { test } from "node:test";
import assert from "node:assert/strict";
import health from "../netlify/functions/health.mjs";
import budget from "../netlify/functions/budget.mjs";
import netWorth from "../netlify/functions/net-worth.mjs";
import forecast from "../netlify/functions/forecast.mjs";

const post = (url, body) =>
  new Request(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
const raw = (url, text) => new Request(url, { method: "POST", body: text });

test("health returns ok on GET and rejects POST", async () => {
  const ok = await health(new Request("http://x/api/health"));
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).status, "ok");
  assert.equal((await health(post("http://x/api/health", {}))).status, 405);
});

test("budget summarises spending and flags overspend", async () => {
  const res = await budget(
    post("http://x/api/budget", {
      income: 3000,
      categories: [
        { name: "Groceries", budget: 500, spent: 620.5 },
        { name: "Transport", budget: 200, spent: 150 },
      ],
    }),
  );
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.total_spent, 770.5);
  assert.equal(data.left_to_spend, 2229.5);
  assert.equal(data.unallocated, 2300);
  assert.equal(data.categories[0].over_budget, true);
  assert.equal(data.categories[1].over_budget, false);
  assert.equal(data.categories[1].remaining, 50);
});

test("budget rejects bad input with 400", async () => {
  const res = await budget(post("http://x/api/budget", { income: "lots", categories: [] }));
  assert.equal(res.status, 400);
  assert.match((await res.json()).error, /income/);
});

test("invalid JSON returns 400", async () => {
  assert.equal((await budget(raw("http://x/api/budget", "{nope"))).status, 400);
});

test("net worth subtracts liabilities from assets", async () => {
  const res = await netWorth(
    post("http://x/api/net-worth", {
      assets: [{ name: "Savings", amount: 10000 }, { name: "Car", amount: 5000 }],
      liabilities: [{ name: "Loan", amount: 4000.25 }],
    }),
  );
  assert.deepEqual(await res.json(), { total_assets: 15000, total_liabilities: 4000.25, net_worth: 10999.75 });
});

test("forecast projects month by month and counts negative months", async () => {
  const res = await forecast(
    post("http://x/api/forecast", {
      starting_balance: 1000,
      monthly_income: 2000,
      monthly_expenses: 2500,
      months: 3,
    }),
  );
  const data = await res.json();
  assert.deepEqual(
    data.projection.map((r) => r.balance),
    [1000, 500, 0, -500],
  );
  assert.equal(data.months_below_zero, 1);
  assert.equal(data.lowest_balance, -500);
});

test("forecast rejects out-of-range months", async () => {
  const res = await forecast(
    post("http://x/api/forecast", { starting_balance: 0, monthly_income: 1, monthly_expenses: 1, months: 999 }),
  );
  assert.equal(res.status, 400);
});

test("oversized body is rejected", async () => {
  const big = JSON.stringify({ assets: [], liabilities: [], pad: "x".repeat(70 * 1024) });
  const res = await netWorth(raw("http://x/api/net-worth", big));
  assert.equal(res.status, 413);
});

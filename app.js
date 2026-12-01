// BudgetButler app: budget, net worth and forecast forms.
// Saves inputs in this browser (localStorage) and calls the /api functions.

const API = "/api";
const STORE_KEY = "budgetbutler:app:v1";

const DEFAULTS = {
  budget: {
    income: "3000",
    categories: [
      { name: "Groceries", budget: "500", spent: "620" },
      { name: "Transport", budget: "200", spent: "150" },
      { name: "Dining out", budget: "150", spent: "96" },
    ],
  },
  assets: [{ name: "Savings", amount: "10000" }],
  liabilities: [{ name: "Car loan", amount: "4000" }],
  forecast: {
    starting_balance: "1000",
    months: "12",
    monthly_income: "2000",
    monthly_expenses: "2500",
    growth_percent: "0",
  },
};

const BUDGET_FIELDS = [
  { name: "name", label: "Category", type: "text" },
  { name: "budget", label: "Budget", type: "number" },
  { name: "spent", label: "Spent", type: "number" },
];
const AMOUNT_FIELDS = [
  { name: "name", label: "Name", type: "text" },
  { name: "amount", label: "Amount", type: "number" },
];

const $ = (selector) => document.querySelector(selector);

// ---- storage (per browser; never fails the page) ----

function readStore() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) ?? {};
  } catch {
    return {};
  }
}

function writeStore(data) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
  } catch {
    // Storage is unavailable (private mode, blocked). The app still works.
  }
}

const saved = readStore();

// ---- API ----

async function post(path, body) {
  const res = await fetch(`${API}/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed with status ${res.status}.`);
  return data;
}

// ---- row editor ----

function addRow(container, fields, values, onChange) {
  const row = document.createElement("div");
  row.className = "edit-row";
  for (const f of fields) {
    const label = document.createElement("label");
    label.className = "field";
    label.append(f.label);
    const input = document.createElement("input");
    input.name = f.name;
    input.type = f.type;
    input.required = true;
    if (f.type === "number") {
      input.min = "0";
      input.step = "0.01";
      input.inputMode = "decimal";
    }
    input.value = values[f.name] ?? "";
    label.append(input);
    row.append(label);
  }
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "btn ghost small";
  remove.textContent = "Remove";
  remove.addEventListener("click", () => {
    row.remove();
    onChange();
  });
  row.append(remove);
  container.append(row);
}

// Raw strings, for saving and for filling inputs back in.
function readRows(container) {
  return [...container.querySelectorAll(".edit-row")].map((row) =>
    Object.fromEntries([...row.querySelectorAll("input")].map((i) => [i.name, i.value])),
  );
}

// Convert to numbers for the API. An empty number becomes NaN, which the API rejects with a clear message.
function toNumbers(rows, fields) {
  return rows.map((r) => {
    const out = {};
    for (const f of fields) {
      const v = r[f.name] ?? "";
      out[f.name] = f.type === "number" ? (v.trim() === "" ? NaN : Number(v)) : v.trim();
    }
    return out;
  });
}

// ---- rendering helpers ----

const fmt = (n) =>
  Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function message(text, kind = "status") {
  const p = document.createElement("p");
  p.className = kind;
  if (kind === "error") p.setAttribute("role", "alert");
  p.textContent = text;
  return p;
}

function summary(items) {
  const dl = document.createElement("dl");
  dl.className = "summary";
  for (const [term, value] of items) {
    const dt = document.createElement("dt");
    dt.textContent = term;
    const dd = document.createElement("dd");
    dd.textContent = typeof value === "number" ? fmt(value) : value;
    dl.append(dt, dd);
  }
  return dl;
}

function table(headers, rows) {
  const wrap = document.createElement("div");
  wrap.className = "table-wrap";
  const t = document.createElement("table");
  const thead = t.createTHead().insertRow();
  for (const h of headers) {
    const th = document.createElement("th");
    th.scope = "col";
    th.textContent = h;
    thead.append(th);
  }
  const tbody = t.createTBody();
  for (const r of rows) {
    const tr = tbody.insertRow();
    if (r.flag) tr.className = "flag";
    for (const cell of r.cells) {
      const td = tr.insertCell();
      td.textContent = typeof cell === "number" ? fmt(cell) : cell;
    }
  }
  wrap.append(t);
  return wrap;
}

async function run(target, path, body, render) {
  const out = $(target);
  out.replaceChildren(message("Calculating…"));
  try {
    const data = await post(path, body);
    out.replaceChildren(...render(data));
  } catch (err) {
    out.replaceChildren(message(err.message, "error"));
  }
}

// ---- sections ----

const persist = () => {
  writeStore({
    budget: {
      income: $("#budget-form").elements.income.value,
      categories: readRows($("#budget-rows")),
    },
    assets: readRows($("#asset-rows")),
    liabilities: readRows($("#liability-rows")),
    forecast: Object.fromEntries(
      ["starting_balance", "months", "monthly_income", "monthly_expenses", "growth_percent"].map((n) => [
        n,
        $("#forecast-form").elements[n].value,
      ]),
    ),
  });
};

// Budget
const budgetSaved = saved.budget ?? DEFAULTS.budget;
$("#budget-form").elements.income.value = budgetSaved.income;
const budgetRows = $("#budget-rows");
for (const c of budgetSaved.categories ?? []) addRow(budgetRows, BUDGET_FIELDS, c, persist);
$("#budget-add").addEventListener("click", () => {
  addRow(budgetRows, BUDGET_FIELDS, {}, persist);
  persist();
});
$("#budget-form").addEventListener("input", persist);
$("#budget-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const body = {
    income: Number($("#budget-form").elements.income.value),
    categories: toNumbers(readRows(budgetRows), BUDGET_FIELDS),
  };
  run("#budget-result", "budget", body, (d) => [
    summary([
      ["Income", d.income],
      ["Total budgeted", d.total_budgeted],
      ["Total spent", d.total_spent],
      ["Left to spend", d.left_to_spend],
    ]),
    table(
      ["Category", "Budget", "Spent", "Remaining", "Status"],
      d.categories.map((c) => ({
        flag: c.over_budget,
        cells: [c.name, c.budget, c.spent, c.remaining, c.over_budget ? "Over budget" : "On track"],
      })),
    ),
  ]);
});

// Net worth
const assetRows = $("#asset-rows");
const liabilityRows = $("#liability-rows");
for (const a of saved.assets ?? DEFAULTS.assets) addRow(assetRows, AMOUNT_FIELDS, a, persist);
for (const l of saved.liabilities ?? DEFAULTS.liabilities) addRow(liabilityRows, AMOUNT_FIELDS, l, persist);
$("#asset-add").addEventListener("click", () => {
  addRow(assetRows, AMOUNT_FIELDS, {}, persist);
  persist();
});
$("#liability-add").addEventListener("click", () => {
  addRow(liabilityRows, AMOUNT_FIELDS, {}, persist);
  persist();
});
$("#net-worth-form").addEventListener("input", persist);
$("#net-worth-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const body = {
    assets: toNumbers(readRows(assetRows), AMOUNT_FIELDS),
    liabilities: toNumbers(readRows(liabilityRows), AMOUNT_FIELDS),
  };
  run("#net-worth-result", "net-worth", body, (d) => [
    summary([
      ["Total assets", d.total_assets],
      ["Total liabilities", d.total_liabilities],
      ["Net worth", d.net_worth],
    ]),
  ]);
});

// Forecast
const forecastForm = $("#forecast-form");
for (const [name, value] of Object.entries({ ...DEFAULTS.forecast, ...(saved.forecast ?? {}) })) {
  forecastForm.elements[name].value = value;
}
forecastForm.addEventListener("input", persist);
forecastForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const num = (name) => {
    const v = forecastForm.elements[name].value;
    return v.trim() === "" ? NaN : Number(v);
  };
  const body = {
    starting_balance: num("starting_balance"),
    months: num("months"),
    monthly_income: num("monthly_income"),
    monthly_expenses: num("monthly_expenses"),
    monthly_growth_rate: num("growth_percent") / 100,
  };
  run("#forecast-result", "forecast", body, (d) => [
    summary([
      ["Ending balance", d.ending_balance],
      ["Lowest balance", d.lowest_balance],
      ["Months below zero", String(d.months_below_zero)],
    ]),
    table(
      ["Month", "Balance"],
      d.projection.map((r) => ({ flag: r.balance < 0, cells: [String(r.month), r.balance] })),
    ),
  ]);
});

// Persist any defaults that were just filled in, then set the footer year.
persist();
$("#year").textContent = new Date().getFullYear();

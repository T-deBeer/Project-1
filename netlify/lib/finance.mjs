// Pure finance calculations. No I/O, so they are easy to test.
import { HttpError, num, list, round2 } from "./http.mjs";

// Budget: compare spending against planned amounts per category.
export function budgetSummary({ income, categories }) {
  const planned = categories.reduce((s, c) => s + c.budget, 0);
  const spent = categories.reduce((s, c) => s + c.spent, 0);
  return {
    income: round2(income),
    total_budgeted: round2(planned),
    total_spent: round2(spent),
    left_to_spend: round2(income - spent),
    unallocated: round2(income - planned),
    categories: categories.map((c) => ({
      name: c.name,
      budget: round2(c.budget),
      spent: round2(c.spent),
      remaining: round2(c.budget - c.spent),
      over_budget: c.spent > c.budget,
    })),
  };
}

export function parseBudget(body) {
  const income = num(body.income, "income", { min: 0 });
  const categories = list(body.categories, "categories").map((c, i) => {
    if (typeof c?.name !== "string" || c.name.trim() === "") {
      throw new HttpError(400, `categories[${i}].name must be a non-empty string.`);
    }
    if (c.name.length > 80) throw new HttpError(400, `categories[${i}].name is too long.`);
    return {
      name: c.name.trim(),
      budget: num(c.budget, `categories[${i}].budget`, { min: 0 }),
      spent: num(c.spent, `categories[${i}].spent`, { min: 0 }),
    };
  });
  return { income, categories };
}

// Net worth = total assets - total liabilities.
export function netWorth({ assets, liabilities }) {
  const sum = (items) => items.reduce((s, i) => s + i.amount, 0);
  const totalAssets = sum(assets);
  const totalLiabilities = sum(liabilities);
  return {
    total_assets: round2(totalAssets),
    total_liabilities: round2(totalLiabilities),
    net_worth: round2(totalAssets - totalLiabilities),
  };
}

export function parseItems(value, name) {
  return list(value, name).map((item, i) => {
    if (typeof item?.name !== "string" || item.name.trim() === "") {
      throw new HttpError(400, `${name}[${i}].name must be a non-empty string.`);
    }
    return { name: item.name.trim().slice(0, 80), amount: num(item.amount, `${name}[${i}].amount`, { min: 0 }) };
  });
}

// Forecast: project a balance forward, assuming a fixed monthly net change.
// Returns one entry per month, including month 0 (today).
export function forecast({ startingBalance, monthlyIncome, monthlyExpenses, months, monthlyGrowthRate }) {
  const rows = [];
  let balance = startingBalance;
  for (let m = 0; m <= months; m++) {
    rows.push({ month: m, balance: round2(balance) });
    balance = balance * (1 + monthlyGrowthRate) + (monthlyIncome - monthlyExpenses);
  }
  return {
    assumptions: { monthly_income: monthlyIncome, monthly_expenses: monthlyExpenses, monthly_growth_rate: monthlyGrowthRate, months },
    ending_balance: rows[rows.length - 1].balance,
    lowest_balance: round2(Math.min(...rows.map((r) => r.balance))),
    months_below_zero: rows.filter((r) => r.balance < 0).length,
    projection: rows,
  };
}

export function parseForecast(body) {
  return {
    startingBalance: num(body.starting_balance, "starting_balance"),
    monthlyIncome: num(body.monthly_income, "monthly_income", { min: 0 }),
    monthlyExpenses: num(body.monthly_expenses, "monthly_expenses", { min: 0 }),
    months: num(body.months ?? 12, "months", { min: 1, max: 360 }),
    monthlyGrowthRate: num(body.monthly_growth_rate ?? 0, "monthly_growth_rate", { min: -0.5, max: 0.5 }),
  };
}

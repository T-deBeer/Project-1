import { handle, json, methodNotAllowed, readJson } from "../lib/http.mjs";
import { budgetSummary, parseBudget } from "../lib/finance.mjs";

export default handle(async (req) => {
  if (req.method !== "POST") return methodNotAllowed("POST");
  const body = await readJson(req);
  return json(budgetSummary(parseBudget(body)));
});

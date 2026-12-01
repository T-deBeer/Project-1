import { handle, json, methodNotAllowed, readJson } from "../lib/http.mjs";
import { forecast, parseForecast } from "../lib/finance.mjs";

export default handle(async (req) => {
  if (req.method !== "POST") return methodNotAllowed("POST");
  const body = await readJson(req);
  return json(forecast(parseForecast(body)));
});

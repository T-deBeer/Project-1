import { handle, json, methodNotAllowed, readJson } from "../lib/http.mjs";
import { netWorth, parseItems } from "../lib/finance.mjs";

export default handle(async (req) => {
  if (req.method !== "POST") return methodNotAllowed("POST");
  const body = await readJson(req);
  return json(
    netWorth({
      assets: parseItems(body.assets ?? [], "assets"),
      liabilities: parseItems(body.liabilities ?? [], "liabilities"),
    }),
  );
});

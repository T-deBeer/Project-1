import { json, methodNotAllowed } from "../lib/http.mjs";

export default async (req) => {
  if (req.method !== "GET") return methodNotAllowed("GET");
  return json({ status: "ok", time: new Date().toISOString() });
};

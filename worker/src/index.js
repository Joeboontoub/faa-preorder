// POST /notify {"id": "<order id>"} → reads that order from Firestore and sends one Telegram alert.
// The browser never sees the bot token. The order is read with the same public "get by id"
// permission a customer has, so this Worker needs no Firebase credentials at all.
import { formatMessage, parseOrder } from "./message.js";

const ID = /^[A-Za-z0-9]{20}$/;
const FRESH_MS = 10 * 60 * 1000; // only alert for orders created in the last 10 minutes

const worker = {
  async fetch(request, env) {
    const cors = corsHeaders(request, env);
    if (request.method === "OPTIONS") return new Response(null, { status: cors ? 204 : 403, headers: cors ?? {} });
    const url = new URL(request.url);
    if (request.method !== "POST" || url.pathname !== "/notify") return new Response("Not found", { status: 404 });
    if (!cors) return new Response("Forbidden", { status: 403 });

    const body = await request.json().catch(() => null);
    const id = body?.id;
    if (typeof id !== "string" || !ID.test(id)) return reply(400, "bad id", cors);

    // Send at most one alert per order, even if the page posts the id again.
    const seenKey = new Request(`https://notify.invalid/seen/${id}`);
    const cache = caches.default;
    if (await cache.match(seenKey)) return reply(200, "already sent", cors);

    const res = await fetch(
      `${env.FIRESTORE_API}/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/orders/${id}`,
    );
    if (res.status === 404) return reply(404, "no such order", cors);
    if (!res.ok) return reply(502, "firestore error", cors);
    const order = parseOrder(await res.json());
    if (!order) return reply(422, "not an order", cors);
    if (!order.createdAt || Date.now() - order.createdAt.getTime() > FRESH_MS) return reply(410, "too old", cors);

    const tg = await fetch(`${env.TELEGRAM_API}/bot${env.TELEGRAM_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: formatMessage(order, env.SITE_URL) }),
    });
    if (!tg.ok) return reply(502, "telegram error", cors);

    await cache.put(seenKey, new Response("1", { headers: { "Cache-Control": "max-age=86400" } }));
    return reply(200, "sent", cors);
  },
};

export default worker;

function reply(status, message, cors) {
  return new Response(JSON.stringify({ message }), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") ?? "";
  const allowed = env.ALLOWED_ORIGINS.split(",").map((s) => s.trim());
  if (!allowed.includes(origin)) return null;
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

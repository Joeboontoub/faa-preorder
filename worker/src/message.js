// Pure helpers (no Worker APIs), so they can be unit-tested with `node --test`.
import menu from "../../data/menu.json" with { type: "json" };

const byId = new Map(menu.map((m) => [m.id, m]));

/** Turn a Firestore REST document into a plain order, or null if it is not an order. */
export function parseOrder(docJson) {
  const f = docJson?.fields;
  if (!f?.items?.mapValue) return null;
  const items = Object.entries(f.items.mapValue.fields ?? {}).map(([id, v]) => ({
    id,
    qty: Number(v.integerValue ?? v.doubleValue ?? 0),
  }));
  return {
    id: String(docJson.name ?? "").split("/").pop(),
    items,
    name: f.name?.stringValue ?? "",
    phone: f.phone?.stringValue ?? "",
    note: f.note?.stringValue ?? "",
    pickupAt: f.pickupAt?.timestampValue ? new Date(f.pickupAt.timestampValue) : null,
    createdAt: f.createdAt?.timestampValue ? new Date(f.createdAt.timestampValue) : null,
  };
}

/** Lines and total, priced from the shop's own menu (never from the browser). */
export function priceOrder(order) {
  const lines = order.items
    .filter((l) => byId.has(l.id) && l.qty > 0)
    .map((l) => {
      const m = byId.get(l.id);
      return { name: m.name, qty: l.qty, subtotal: m.price * l.qty };
    });
  return { lines, total: lines.reduce((a, l) => a + l.subtotal, 0) };
}

const thaiTime = (d) =>
  d.toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "short" });

/** Plain-text Telegram message (no parse_mode, so customer text cannot inject markup). */
export function formatMessage(order, siteUrl) {
  const { lines, total } = priceOrder(order);
  return [
    "🥪 ออร์เดอร์ล่วงหน้าใหม่",
    `รหัส: ${order.id.slice(0, 6).toUpperCase()}`,
    `ชื่อ: ${order.name}`,
    `โทร: ${order.phone}`,
    order.pickupAt ? `รับ: ${thaiTime(order.pickupAt)}` : null,
    "",
    ...lines.map((l) => `• ${l.name} × ${l.qty} = ฿${l.subtotal}`),
    `รวม ฿${total}`,
    order.note ? `\nหมายเหตุ: ${order.note}` : null,
    "",
    `${siteUrl}/admin`,
  ]
    .filter((x) => x !== null)
    .join("\n");
}

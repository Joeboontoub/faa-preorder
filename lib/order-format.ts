import { menu, type MenuItem } from "@/data/menu";

// Plain helpers shared by the order and admin pages (no Firebase imports here).

export type OrderStatus = "new" | "preparing" | "ready" | "done" | "cancelled";

export type Order = {
  id: string;
  items: Record<string, number>;
  name: string;
  phone: string;
  note: string;
  pickupAt: Date;
  createdAt: Date | null;
  status: OrderStatus;
};

export const statusLabel: Record<OrderStatus, string> = {
  new: "รับออร์เดอร์แล้ว",
  preparing: "กำลังเตรียม",
  ready: "พร้อมให้มารับ",
  done: "รับแล้ว",
  cancelled: "ยกเลิก",
};

export const statusFlow: OrderStatus[] = ["new", "preparing", "ready", "done"];

const byId = new Map(menu.map((m) => [m.id, m]));

/** Lines and total, priced from the menu in this repo (orders never store prices). */
export function priceOrder(items: Record<string, number>) {
  const lines = Object.entries(items)
    .map(([id, qty]) => ({ item: byId.get(id), qty }))
    .filter((l): l is { item: MenuItem; qty: number } => Boolean(l.item))
    .map((l) => ({ ...l, subtotal: l.item.price * l.qty }));
  return { lines, total: lines.reduce((a, l) => a + l.subtotal, 0) };
}

/** Short code people can read out loud; the full id is what unlocks the order. */
export const shortCode = (id: string) => id.slice(0, 6).toUpperCase();

export const thaiDateTime = (d: Date) =>
  d.toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" });

import { addDoc, collection, doc, getDoc, serverTimestamp, Timestamp, type DocumentData } from "firebase/firestore";
import { firestore } from "./firebase";
import type { Order } from "./order-format";

const HISTORY_KEY = "faa-orders";

export type NewOrder = { items: Record<string, number>; name: string; phone: string; note: string; pickupAt: Date };

/** Create the order, remember its id on this device and ask the Worker to alert the shop. */
export async function placeOrder(o: NewOrder) {
  const ref = await addDoc(collection(firestore(), "orders"), {
    items: o.items,
    name: o.name.trim(),
    phone: o.phone.trim(),
    note: o.note.trim(),
    pickupAt: Timestamp.fromDate(o.pickupAt),
    status: "new",
    createdAt: serverTimestamp(),
  });
  remember(ref.id);
  notifyShop(ref.id);
  return ref.id;
}

function notifyShop(id: string) {
  const url = process.env.NEXT_PUBLIC_NOTIFY_URL;
  if (!url) return;
  // Fire and forget: the order is already saved even if the alert fails.
  fetch(`${url.replace(/\/$/, "")}/notify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
    keepalive: true,
  }).catch(() => {});
}

export function toOrder(id: string, d: DocumentData): Order {
  return {
    id,
    items: d.items ?? {},
    name: d.name ?? "",
    phone: d.phone ?? "",
    note: d.note ?? "",
    pickupAt: d.pickupAt?.toDate?.() ?? new Date(0),
    createdAt: d.createdAt?.toDate?.() ?? null,
    status: d.status ?? "new",
  };
}

export async function fetchOrder(id: string) {
  const snap = await getDoc(doc(firestore(), "orders", id));
  return snap.exists() ? toOrder(snap.id, snap.data()) : null;
}

// ---- order ids remembered on this device (nothing personal is stored) ----

export function rememberedIds(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function remember(id: string) {
  const ids = [id, ...rememberedIds().filter((x) => x !== id)].slice(0, 20);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(ids));
}

export function forget(id: string) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(rememberedIds().filter((x) => x !== id)));
}

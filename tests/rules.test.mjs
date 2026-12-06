// Firestore rules tests: guests (customers), signed-in strangers and admins.
// Run with `npm test` in this folder; it uses the local emulator only.
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, Timestamp, updateDoc } from "firebase/firestore";
import { readFileSync } from "node:fs";

const rules = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
const menu = JSON.parse(readFileSync(new URL("../data/menu.json", import.meta.url), "utf8"));

const env = await initializeTestEnvironment({
  projectId: "demo-faa-preorder",
  firestore: { rules, host: "127.0.0.1", port: 8080 },
});

let pass = 0;
let fail = 0;
async function t(name, run) {
  try {
    await run();
    pass++;
    console.log("  OK  ", name);
  } catch (e) {
    fail++;
    console.log("  FAIL", name, "-", String(e?.message ?? e).slice(0, 140));
  }
}

const inHours = (h) => Timestamp.fromMillis(Date.now() + h * 3600_000);
const good = (over = {}) => ({
  items: { m01: 2, m22: 1 },
  name: "ทดสอบ",
  phone: "0812345678",
  note: "",
  pickupAt: inHours(20),
  status: "new",
  createdAt: serverTimestamp(),
  ...over,
});

await env.withSecurityRulesDisabled(async (ctx) => {
  const db = ctx.firestore();
  await setDoc(doc(db, "admins/adminUid"), { note: "test admin" });
  await setDoc(doc(db, "orders/existing"), { ...good(), createdAt: Timestamp.now() });
});

const guest = env.unauthenticatedContext().firestore();
const stranger = env.authenticatedContext("strangerUid").firestore();
const admin = env.authenticatedContext("adminUid").firestore();
const orders = (db) => collection(db, "orders");

console.log("Rules stay in step with the menu");
await t("rules list exactly the ids in data/menu.json", async () => {
  const inRules = rules.match(/function menuIds\(\) \{\s*return \[([^\]]*)\]/)[1].match(/m\d+/g);
  const inMenu = menu.map((m) => m.id);
  if (JSON.stringify(inRules) !== JSON.stringify(inMenu)) throw new Error(`rules ${inRules} vs menu ${inMenu}`);
});

console.log("Guest (customer, not signed in)");
await t("create a valid order", () => assertSucceeds(addDoc(orders(guest), good())));
await t("create with a note and every menu item", () =>
  assertSucceeds(addDoc(orders(guest), good({ note: "ไม่ใส่ผัก", items: Object.fromEntries(menu.map((m) => [m.id, 1])) }))));
await t("read one order by id", () => assertSucceeds(getDoc(doc(guest, "orders/existing"))));
await t("DENY list all orders", () => assertFails(getDocs(orders(guest))));
await t("DENY a price field (prices come from the menu)", () => assertFails(addDoc(orders(guest), good({ total: 1 }))));
await t("DENY an unknown menu id", () => assertFails(addDoc(orders(guest), good({ items: { m99: 1 } }))));
await t("DENY quantity 0", () => assertFails(addDoc(orders(guest), good({ items: { m01: 0 } }))));
await t("DENY quantity 21", () => assertFails(addDoc(orders(guest), good({ items: { m01: 21 } }))));
await t("DENY a fractional quantity", () => assertFails(addDoc(orders(guest), good({ items: { m01: 1.5 } }))));
await t("DENY an empty order", () => assertFails(addDoc(orders(guest), good({ items: {} }))));
await t("DENY a bad phone number", () => assertFails(addDoc(orders(guest), good({ phone: "12345" }))));
await t("DENY an empty name", () => assertFails(addDoc(orders(guest), good({ name: "" }))));
await t("DENY a 301-character note", () => assertFails(addDoc(orders(guest), good({ note: "x".repeat(301) }))));
await t("DENY a pickup time in the past", () => assertFails(addDoc(orders(guest), good({ pickupAt: inHours(-1) }))));
await t("DENY a pickup time 31 days ahead", () => assertFails(addDoc(orders(guest), good({ pickupAt: inHours(31 * 24) }))));
await t("DENY a status other than new", () => assertFails(addDoc(orders(guest), good({ status: "done" }))));
await t("DENY a made-up createdAt", () => assertFails(addDoc(orders(guest), good({ createdAt: Timestamp.fromMillis(0) }))));
await t("DENY a missing field", () => {
  const o = good();
  delete o.note;
  return assertFails(addDoc(orders(guest), o));
});
await t("DENY update", () => assertFails(updateDoc(doc(guest, "orders/existing"), { status: "done" })));
await t("DENY delete", () => assertFails(deleteDoc(doc(guest, "orders/existing"))));
await t("DENY making itself admin", () => assertFails(setDoc(doc(guest, "admins/x"), {})));

console.log("Signed in, but not an admin");
await t("DENY list all orders", () => assertFails(getDocs(orders(stranger))));
await t("DENY update status", () => assertFails(updateDoc(doc(stranger, "orders/existing"), { status: "done" })));
await t("DENY making itself admin", () => assertFails(setDoc(doc(stranger, "admins/strangerUid"), {})));

console.log("Admin");
await t("list all orders", () => assertSucceeds(getDocs(orders(admin))));
await t("read own admin doc", () => assertSucceeds(getDoc(doc(admin, "admins/adminUid"))));
await t("update status", () => assertSucceeds(updateDoc(doc(admin, "orders/existing"), { status: "preparing" })));
await t("DENY an unknown status", () => assertFails(updateDoc(doc(admin, "orders/existing"), { status: "paid" })));
await t("DENY changing what was ordered", () => assertFails(updateDoc(doc(admin, "orders/existing"), { items: { m01: 9 } })));
await t("delete an order", () => assertSucceeds(deleteDoc(doc(admin, "orders/existing"))));

await env.cleanup();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

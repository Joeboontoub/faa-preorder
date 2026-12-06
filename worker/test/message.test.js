import assert from "node:assert/strict";
import { test } from "node:test";
import { formatMessage, parseOrder, priceOrder } from "../src/message.js";

const doc = {
  name: "projects/p/databases/(default)/documents/orders/AbCdEfGhIjKlMnOpQrSt",
  fields: {
    items: { mapValue: { fields: { m01: { integerValue: "2" }, m22: { integerValue: "1" }, m99: { integerValue: "5" } } } },
    name: { stringValue: "สมชาย" },
    phone: { stringValue: "0812345678" },
    note: { stringValue: "ไม่ใส่ผัก" },
    pickupAt: { timestampValue: "2026-12-07T01:30:00Z" },
    createdAt: { timestampValue: "2026-12-06T10:00:00Z" },
  },
};

test("parses a Firestore REST document", () => {
  const o = parseOrder(doc);
  assert.equal(o.id, "AbCdEfGhIjKlMnOpQrSt");
  assert.deepEqual(o.items[0], { id: "m01", qty: 2 });
  assert.equal(o.pickupAt.toISOString(), "2026-12-07T01:30:00.000Z");
});

test("rejects a document that is not an order", () => {
  assert.equal(parseOrder({ fields: {} }), null);
});

test("prices from the menu and ignores unknown ids", () => {
  const { lines, total } = priceOrder(parseOrder(doc));
  assert.equal(lines.length, 2);
  assert.equal(total, 30 * 2 + 10);
});

test("message has the code, customer, lines, total and note", () => {
  const text = formatMessage(parseOrder(doc), "https://example.web.app");
  assert.match(text, /รหัส: ABCDEF/);
  assert.match(text, /เบอร์เกอร์ไก่ชีส × 2 = ฿60/);
  assert.match(text, /รวม ฿70/);
  assert.match(text, /หมายเหตุ: ไม่ใส่ผัก/);
  assert.match(text, /https:\/\/example.web.app\/admin$/);
});

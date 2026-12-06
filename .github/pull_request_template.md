<!--
ชื่อ PR / PR title: "English / ไทย" เช่น "Add pickup reminder / เพิ่มเตือนเวลารับ" (ไม่เกินประมาณ 72 ตัวอักษร)
เขียนภาษาไทยก่อน แล้วเขียนเนื้อหาเดียวกันเป็นภาษาอังกฤษใต้เส้น ---
Write Thai first, then the same content in English below the --- line.
-->

## ทำอะไร

<!-- เปลี่ยนอะไร 1–2 ประโยค -->

## ทำไม

<!-- ปัญหาหรือเป้าหมาย  Closes #<เลข issue> -->

## ฝากผู้ตรวจ

<!-- จุดที่ไม่แน่ใจ, trade-off, งานที่จะทำต่อ -->

---

## What

<!-- What changes, in 1–2 sentences. -->

## Why

<!-- The problem or goal. Closes #<issue> -->

## Notes for the reviewer

<!-- Anything uncertain, trade-offs, follow-ups. -->

---

## ทดสอบอย่างไร / How I tested it

- [ ] `npm run check` (lint, type check, เอกสารสองภาษา / bilingual docs)
- [ ] `npm run build`
- [ ] `npm run test:rules` เมื่อแก้ `firestore.rules` หรือรูปแบบออร์เดอร์ / when `firestore.rules` or the order shape changed
- [ ] `npm run test:worker` เมื่อแก้ `worker/` / when `worker/` changed
- [ ] ลองสั่งจริงบน emulator / Placed an order on the emulators (`npm run emulators`)
- [ ] ดูหน้าเว็บที่ 390px และ 1440px / Looked at the page at 390px and 1440px (UI changes)
- [ ] แก้เอกสารครบทั้งสองภาษา / Updated both languages in the docs (if docs changed)

<!-- ภาพหน้าจอเมื่อแก้ UI / Screenshots for UI changes. ห้ามมีข้อมูลลูกค้าจริง / No real customer data. -->

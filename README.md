<h1 align="center">🥪 ฟ้าโฮมเมด — สั่งแซนวิชล่วงหน้า <sub>(Faa Homemade pre-order)</sub></h1>

<p align="center">
  เดินชมเมนูในห้องแกลเลอรี 3D เลือกใส่ตะกร้า แล้วสั่งล่วงหน้าพร้อมเลือกวันเวลารับ<br>
  <i>Walk a 3D gallery of the menu, fill a bag, and pre-order with a pickup time.</i>
</p>

<p align="center">
  <a href="https://github.com/Joeboontoub/faa-preorder/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Joeboontoub/faa-preorder/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-black">
  <img alt="three.js" src="https://img.shields.io/badge/three.js-0.187-black">
  <img alt="TypeScript 6" src="https://img.shields.io/badge/TypeScript-6-3178c6">
  <img alt="Firebase" src="https://img.shields.io/badge/Firebase-Firestore%20%2B%20Auth-ffca28">
  <img alt="Cloudflare Workers" src="https://img.shields.io/badge/Cloudflare-Workers-f38020">
</p>

<p align="center">
  <a href="CONTRIBUTING.md"><b>🤝 CONTRIBUTING</b></a>
  &nbsp;·&nbsp;
  <a href="SECURITY.md"><b>🔒 SECURITY</b></a>
  &nbsp;·&nbsp;
  <a href="AGENTS.md"><b>🤖 AGENTS.md</b></a>
  &nbsp;·&nbsp;
  <a href="#english">English ↓</a>
</p>

<p align="center"><img src="docs/hall.webp" alt="ห้องแกลเลอรี 3D ของเมนู / The 3D menu hall" width="900"></p>

> ⚠️ ไฟล์นี้มีสองภาษาในไฟล์เดียว **แก้ภาษาหนึ่งต้องแก้อีกภาษาใน commit เดียวกัน**
> This file is bilingual. **Change the Thai and English sections together, in the same commit.**

---

## 🇹🇭 ภาษาไทย

### คืออะไร

เว็บสั่งล่วงหน้าของร้าน **ฟ้าโฮมเมด** (แซนวิช ขนมปังหวาน และเครื่องดื่ม 32 รายการ เริ่มต้น 10 บาท)
เขียนใหม่ทั้งหมดจากเว็บ HTML เดิม ให้เป็น Next.js + TypeScript และแก้ปัญหาความปลอดภัยของเว็บเดิม (ดู [ทำไมถึงเขียนใหม่](#ทำไมถึงเขียนใหม่))

### ทำอะไรได้บ้าง

| หน้า | ทำอะไร |
| --- | --- |
| ห้องเมนู 3D (`/`) | เลื่อนหรือลากเพื่อเดินในระเบียงโค้ง คลิกรูปให้กล้องเข้าไปดูใกล้ ๆ คลิกอีกครั้งเพื่อเปิดหน้าเมนู ใส่ตะกร้า แล้วสั่งล่วงหน้า |
| ประวัติการสั่ง (`/order`) | ดูสถานะออร์เดอร์ที่สั่งจากเครื่องนี้ หรือวางรหัสออร์เดอร์ที่ได้หลังสั่ง |
| หลังบ้าน (`/admin`) | แอดมินล็อกอินแล้วเห็นออร์เดอร์แบบเรียลไทม์ เปลี่ยนสถานะได้ และมีเสียงเตือนเมื่อมีออร์เดอร์ใหม่ |
| แจ้งเตือน Telegram | ทุกออร์เดอร์ใหม่ส่งข้อความเข้า Telegram ของร้าน ผ่าน Cloudflare Worker (`worker/`) |

<p align="center">
  <img src="docs/hall-focus.webp" alt="คลิกรูปแล้วกล้องเข้าไปดูใกล้ ๆ" width="440">
  <img src="docs/item.webp" alt="หน้าเมนูและปุ่มใส่ตะกร้า" width="440">
</p>

### ทำไมถึงเขียนใหม่

เว็บเดิมใช้งานได้ แต่มีปัญหาที่แก้ด้วยการปะไม่ได้:

| เว็บเดิม | เว็บใหม่ |
| --- | --- |
| token ของ Telegram bot ฝังอยู่ในหน้าเว็บ ใครกด View Source ก็เอาไปใช้ได้ | token อยู่ใน Cloudflare Worker เป็น secret หน้าเว็บไม่เคยเห็น |
| หน้าหลังบ้านไม่มีล็อกอิน ใครรู้ลิงก์ก็ดูและลบออร์เดอร์ได้ | ต้องล็อกอิน และบัญชีต้องอยู่ในรายชื่อแอดมิน (Firestore rules บังคับ) |
| ใส่เบอร์โทรใครก็ได้ แล้วเห็นชื่อและออร์เดอร์ของคนนั้น | ดูได้เฉพาะด้วยรหัสออร์เดอร์สุ่ม 20 ตัว ที่มีแค่คนสั่ง |
| ราคาคำนวณในเบราว์เซอร์และบันทึกตามนั้น | ออร์เดอร์เก็บแค่รหัสเมนูกับจำนวน ราคาคิดจากเมนูของร้านเสมอ |
| รูปรวม 212 MB | รูป WebP รวม ~2 MB และโค้ด 3D โหลดแยกหลังหน้าเว็บขึ้นแล้ว |

### เทคโนโลยี

- **หน้าเว็บ:** Next.js 16 (App Router, static export), React 19, TypeScript, Tailwind CSS v4
- **3D:** three.js ล้วน ไม่มีไฟล์โมเดล ห้องและกรอบรูปสร้างจากรูปทรงในโค้ด
- **ข้อมูล:** Firebase Firestore และ Authentication พร้อม security rules ที่มีเทสต์ 31 ข้อบน emulator
- **แจ้งเตือน:** Cloudflare Worker ส่งข้อความ Telegram
- **โฮสต์:** Firebase Hosting

### เริ่มใช้งานในเครื่อง

ต้องมี Node.js 24 และ Java 21 (สำหรับ Firestore emulator)

```bash
git clone https://github.com/Joeboontoub/faa-preorder.git
cd faa-preorder
npm ci
cp .env.example .env.local      # ตั้ง NEXT_PUBLIC_USE_EMULATOR=1 เพื่อใช้ emulator
npm run emulators               # หน้าต่างที่ 1: Firestore + Auth ในเครื่อง
npm run dev                     # หน้าต่างที่ 2: http://localhost:3000
```

ขั้นตอนเต็ม (สร้างแอดมิน ตั้งค่า Worker และ deploy) อยู่ใน [CONTRIBUTING.md](CONTRIBUTING.md)

### คำสั่ง

| คำสั่ง | ทำอะไร |
| --- | --- |
| `npm run dev` | เปิดเว็บในเครื่อง |
| `npm run check` | lint, type check และตรวจเอกสารสองภาษา |
| `npm run build` | สร้างไฟล์เว็บไว้ใน `out/` |
| `npm run emulators` | เปิด Firestore และ Auth emulator |
| `npm run test:rules` | เทสต์ Firestore rules บน emulator |
| `npm run test:worker` | เทสต์ข้อความแจ้งเตือนของ Worker |
| `npm run images` | ย่อรูปต้นฉบับเป็น WebP |

### ใบอนุญาต

โค้ดใช้ [MIT](LICENSE) ส่วนรูปเมนู ชื่อร้าน และโลโก้เป็นของร้าน ไม่อยู่ในใบอนุญาตนี้

---

<a id="english"></a>

## 🇬🇧 English

### What it is

The pre-order site for **Faa Homemade**, a small sandwich shop (32 items: sandwiches, sweet breads and drinks, from
฿10). It is a full rewrite of the shop's old hand-written HTML site in Next.js + TypeScript, and it fixes the old
site's security problems (see [Why it was rewritten](#why-it-was-rewritten)).

### Features

| Page | What it does |
| --- | --- |
| 3D menu hall (`/`) | Scroll or drag to walk a curved corridor; click a photo to glide up to it, click again to open its page, add it to the bag and pre-order. |
| Order history (`/order`) | Shows the orders placed on this device, or any order whose code you paste in. |
| Admin (`/admin`) | Admins sign in to see orders live, change their status, and hear a chime for each new order. |
| Telegram alert | Every new order sends a Telegram message to the shop through a Cloudflare Worker (`worker/`). |

<p align="center"><img src="docs/hall-mobile.webp" alt="The hall on a phone" width="220"> <img src="docs/admin.webp" alt="Admin page with a test order" width="560"></p>

### Why it was rewritten

The old site worked, but had problems that could not be patched over:

| Old site | New site |
| --- | --- |
| The Telegram bot token was in the page; anyone could read it with View Source. | The token is a Cloudflare Worker secret; the page never sees it. |
| The admin page had no login; anyone with the link could read and delete orders. | Admins must sign in and be listed as admins (enforced by Firestore rules). |
| Typing any phone number showed that person's name and orders. | An order can only be read with its random 20-character code, which only the customer has. |
| Prices were computed in the browser and saved as sent. | Orders store menu ids and quantities only; prices always come from the shop's menu. |
| 212 MB of photos. | About 2 MB of WebP, and the 3D code loads after the page is shown. |

### Tech stack

- **Site:** Next.js 16 (App Router, static export), React 19, TypeScript, Tailwind CSS v4
- **3D:** plain three.js with no model files; the room and frames are built from shapes in code
- **Data:** Firebase Firestore and Authentication, with security rules covered by 31 emulator tests
- **Alerts:** a Cloudflare Worker that sends the Telegram message
- **Hosting:** Firebase Hosting

### Getting started

You need Node.js 24 and Java 21 (for the Firestore emulator).

```bash
git clone https://github.com/Joeboontoub/faa-preorder.git
cd faa-preorder
npm ci
cp .env.example .env.local      # set NEXT_PUBLIC_USE_EMULATOR=1 to use the emulators
npm run emulators               # terminal 1: local Firestore + Auth
npm run dev                     # terminal 2: http://localhost:3000
```

The full steps (creating an admin, setting up the Worker, deploying) are in [CONTRIBUTING.md](CONTRIBUTING.md).

### Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Run the site locally |
| `npm run check` | Lint, type check and the bilingual docs check |
| `npm run build` | Build the site into `out/` |
| `npm run emulators` | Start the Firestore and Auth emulators |
| `npm run test:rules` | Test the Firestore rules on the emulator |
| `npm run test:worker` | Test the Worker's alert message |
| `npm run images` | Turn the original photos into WebP |

### License

The code is [MIT](LICENSE). The menu photos, the shop name and its logo belong to the shop and are not covered.

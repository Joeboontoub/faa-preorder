<h1 align="center">🤝 วิธีร่วมพัฒนา <sub>(Contributing)</sub></h1>

<p align="center">
  คู่มือนี้พาตั้งแต่ clone โปรเจกต์จนถึง merge pull request ได้โดยไม่ต้องถามใคร<br>
  <i>This guide takes you from a fresh clone to a merged pull request without having to ask anyone.</i>
</p>

<p align="center">
  <a href="README.md"><b>← README</b></a>
  &nbsp;·&nbsp;
  <a href="SECURITY.md"><b>🔒 SECURITY.md</b></a>
  &nbsp;·&nbsp;
  <a href="AGENTS.md"><b>🤖 AGENTS.md</b></a>
  &nbsp;·&nbsp;
  <a href="#english">English ↓</a>
</p>

> ⚠️ ไฟล์นี้มีสองภาษาในไฟล์เดียว **แก้ส่วนภาษาไทยต้องแก้ส่วนภาษาอังกฤษใน commit เดียวกันเสมอ** (และกลับกัน)
> This file is bilingual. **Change the Thai and English sections together, in the same commit.**

---

## 🇹🇭 ภาษาไทย

> 🛑 **ห้ามใช้ข้อมูลลูกค้าจริง** ทั้งตอนทดสอบ ในภาพหน้าจอ issue และ PR และห้าม commit `.env.local`, token หรือรหัสผ่าน

### 1. ติดตั้ง

ต้องมี **Node.js 24**, **Java 21** (Firestore emulator ใช้) และ Git

```bash
git clone https://github.com/Joeboontoub/faa-preorder.git
cd faa-preorder
npm ci
cp .env.example .env.local
```

**ทดลองในเครื่องด้วย emulator (ไม่ต้องมีโปรเจกต์ Firebase):**

1. ใส่ `NEXT_PUBLIC_USE_EMULATOR=1` ใน `.env.local`
2. หน้าต่างที่ 1: `npm run emulators`
3. หน้าต่างที่ 2: `npm run dev` แล้วเปิด http://localhost:3000
4. หน้าต่างที่ 3: `npm run emulators:admin` สร้างแอดมินทดสอบ `admin@example.com` / `test-only-123` แล้วเข้า `/admin`
   ข้อมูลใน emulator หายเมื่อปิด ต้องรันคำสั่งนี้ใหม่ทุกครั้ง

### 2. โครงสร้างโปรเจกต์

```
app/                 หน้าเว็บ: / (ห้องเมนู), /order, /admin, globals.css, hall.css
components/hall/     ห้อง 3D: engine.ts (three.js), Hall.tsx (เมนู ตะกร้า ฟอร์มสั่ง)
components/orders/   หน้าประวัติการสั่งและหลังบ้าน
data/menu.json       เมนูทั้งหมด ใช้ร่วมกันทั้งหน้าเว็บ, Worker และเทสต์
lib/                 Firebase, สร้างและอ่านออร์เดอร์, คิดราคา
firestore.rules      กฎความปลอดภัยของฐานข้อมูล
tests/               เทสต์ rules บน emulator
worker/              Cloudflare Worker ส่งแจ้งเตือน Telegram
scripts/             ย่อรูป และตรวจเอกสารสองภาษา
```

### 3. การตัดสินใจด้านดีไซน์ (กรุณาคงไว้ หรือคุยกันก่อนเปลี่ยน)

| การตัดสินใจ | เหตุผล |
| --- | --- |
| ออร์เดอร์เก็บแค่รหัสเมนูกับจำนวน ไม่เก็บราคา | คนแก้ราคาในเบราว์เซอร์โกงไม่ได้ ราคาคิดจาก `data/menu.json` เสมอ |
| ลูกค้าไม่ต้องล็อกอิน ดูออร์เดอร์ด้วยรหัสสุ่ม 20 ตัว | สั่งง่าย และไม่มีใครเดาเบอร์โทรเพื่อดูข้อมูลคนอื่นได้ |
| token ของ Telegram อยู่ใน Worker เท่านั้น | อะไรที่อยู่ในหน้าเว็บ ใครก็อ่านได้ |
| three.js ล้วน ไม่มีไฟล์โมเดล และโหลดแยก | หน้าเว็บขึ้นเร็ว และปรับห้องได้ในโค้ด |
| static export บน Firebase Hosting | ไม่ต้องดูแล server |
| ทุกอย่างบน GitHub มีสองภาษา (ไทยก่อน แล้วอังกฤษ) | ให้คนที่ไม่เก่งภาษาอังกฤษตามงานได้ทุกขั้น และถ้าแยกไฟล์ ฉบับแปลจะค่อย ๆ ไม่ตรงกัน |

### 4. ขั้นตอนการแก้ไข

1. **เลือกหรือเปิด issue** ด้วย template และห้ามใส่ข้อมูลลูกค้าจริง
2. **สร้าง branch** จาก `main` ล่าสุด: `git switch main && git pull && git switch -c fix/short-description`
3. **แก้งาน** ให้มีเรื่องเดียวต่อ PR ถ้าแก้เมนู ให้แก้ `data/menu.json` และถ้าเพิ่มหรือลบเมนู ต้องแก้รายการ id ใน `firestore.rules` ด้วย (เทสต์จะเตือน)
4. **ตรวจในเครื่อง** ด้วยคำสั่งเดียวกับที่ CI รัน แล้วลองสั่งบน emulator และดูหน้าเว็บที่ 390px และ 1440px:
   ```bash
   npm run check && npm run build
   npm run test:rules
   npm run test:worker
   ```
5. **Commit** บรรทัดแรกใช้รูปแบบ `English / ไทย` ขึ้นต้นด้วยคำกริยา รวมไม่เกิน ~72 ตัวอักษร เช่น
   `Add pickup reminder / เพิ่มเตือนเวลารับ` ถ้ายาวเกิน ให้บรรทัดแรกเป็นอังกฤษ แล้วใส่ภาษาไทยเป็นบรรทัดแรกของเนื้อหา
   เนื้อหาอธิบายว่า*ทำไม* เป็นภาษาไทยก่อนแล้วตามด้วยอังกฤษ
6. **Push แล้วเปิด pull request** ตั้งชื่อ PR แบบเดียวกับ commit (PR จะถูก squash และชื่อ PR จะกลายเป็น commit บน `main`)
   เขียนภาษาไทยก่อน แล้วตามด้วยอังกฤษใต้เส้น `---` ใส่ `Closes #<เลข issue>`
7. **เอกสารสองภาษา** ถ้าแก้ README, CONTRIBUTING หรือ SECURITY ต้องแก้ทั้งสองภาษาใน commit เดียวกัน

### 5. รีวิวและ merge

| ตั้งค่า | ทำไม |
| --- | --- |
| `main`: ต้องผ่าน PR และ CI (`check-build`) ห้าม force push ห้ามลบ ใช้กับผู้ดูแลด้วย | โค้ดที่ build, lint หรือเทสต์ไม่ผ่านจะเข้า `main` ไม่ได้ |
| จำนวนคน approve ที่ต้องมี: **0** | ตอนนี้มีผู้ดูแลคนเดียว และ GitHub ไม่ให้ approve PR ของตัวเอง **เมื่อมีคนเข้าทีมเพิ่ม ให้เปลี่ยนเป็น 1** และเปิด "Require review from Code Owners" |
| merge ได้แบบ squash อย่างเดียว และลบ branch อัตโนมัติหลัง merge | `main` มีหนึ่ง commit ต่อหนึ่งเรื่อง |
| Dependabot, secret scanning และ push protection | ดู [SECURITY.md](SECURITY.md) |

### 6. สร้างแอดมิน

แอดมินคือบัญชีใน Firebase Authentication ที่มีเอกสาร `admins/{uid}` ใน Firestore ไม่มีใครสร้างเอกสารนี้จากหน้าเว็บได้ (rules ห้ามไว้)

1. Firebase console → Authentication → เปิด **Email/Password** → Add user
2. คัดลอก **User UID** ของบัญชีนั้น
3. Firestore → สร้าง collection `admins` → document ID = UID นั้น → ใส่ฟิลด์อะไรก็ได้ เช่น `note: "owner"`
4. เข้า `/admin` แล้วล็อกอิน

### 7. ตั้งค่า Worker และ deploy

**ทำเฉพาะผู้ดูแล และต้องตกลงกันก่อนทุกครั้ง** เพราะเปลี่ยนเว็บจริงทันที

1. สร้างบอทใน @BotFather แล้วหา chat id ของกลุ่มหรือแชทที่จะรับแจ้งเตือน
2. แก้ `worker/wrangler.toml` ให้ `FIREBASE_PROJECT_ID`, `SITE_URL` และ `ALLOWED_ORIGINS` เป็นของโปรเจกต์คุณ
3. ตั้ง secret (ไม่เคยอยู่ใน git):
   ```bash
   cd worker && npm ci
   npx wrangler secret put TELEGRAM_TOKEN
   npx wrangler secret put TELEGRAM_CHAT_ID
   npx wrangler deploy
   ```
4. ใส่ค่า Firebase ของจริงและ URL ของ Worker (`NEXT_PUBLIC_NOTIFY_URL`) ใน `.env.local` แล้วลบ `NEXT_PUBLIC_USE_EMULATOR`
5. `npm run build` แล้ว `npx firebase-tools deploy --only hosting,firestore:rules --project <project-id>`

---

<a id="english"></a>

## 🇬🇧 English

> 🛑 **Never use real customer data** in testing, screenshots, issues or PRs, and never commit `.env.local`, tokens or
> passwords.

### 1. Set up

You need **Node.js 24**, **Java 21** (for the Firestore emulator) and Git.

```bash
git clone https://github.com/Joeboontoub/faa-preorder.git
cd faa-preorder
npm ci
cp .env.example .env.local
```

**Try it locally on the emulators (no Firebase project needed):**

1. Put `NEXT_PUBLIC_USE_EMULATOR=1` in `.env.local`.
2. Terminal 1: `npm run emulators`
3. Terminal 2: `npm run dev`, then open http://localhost:3000
4. Terminal 3: `npm run emulators:admin` creates a test admin `admin@example.com` / `test-only-123`; then open `/admin`.
   Emulator data is lost when it stops, so run it again each time.

### 2. How the project is organised

```
app/                 pages: / (menu hall), /order, /admin, globals.css, hall.css
components/hall/     the 3D hall: engine.ts (three.js), Hall.tsx (menu, bag, order form)
components/orders/   order history and admin pages
data/menu.json       the whole menu, shared by the site, the Worker and the tests
lib/                 Firebase, creating and reading orders, pricing
firestore.rules      database security rules
tests/               rules tests on the emulator
worker/              Cloudflare Worker that sends the Telegram alert
scripts/             image optimisation and the bilingual docs check
```

### 3. Design decisions (please keep them, or discuss first)

| Decision | Why |
| --- | --- |
| Orders store menu ids and quantities, never prices | Editing prices in the browser cannot cheat; prices always come from `data/menu.json`. |
| Customers do not sign in; an order is read by its random 20-character id | Ordering stays easy, and nobody can guess a phone number to see someone else's data. |
| The Telegram token lives only in the Worker | Anything in the page can be read by anyone. |
| Plain three.js, no model files, loaded separately | The page shows fast, and the room can be tuned in code. |
| Static export on Firebase Hosting | No server to maintain. |
| Everything on GitHub is bilingual (Thai first, then English) | Teammates who are not strong in English can follow every step; separate translations drift. |

### 4. Making a change

1. **Pick or open an issue** with a template, and leave real customer data out of it.
2. **Create a branch** from an up-to-date `main`: `git switch main && git pull && git switch -c fix/short-description`
3. **Make the change.** One topic per PR. Menu changes go in `data/menu.json`; adding or removing an item also needs
   the id list in `firestore.rules` (the tests will tell you).
4. **Check locally** with the same commands CI runs, then place an order on the emulators and look at 390px and
   1440px:
   ```bash
   npm run check && npm run build
   npm run test:rules
   npm run test:worker
   ```
5. **Commit** with an `English / ไทย` subject, imperative, under ~72 characters, e.g.
   `Add pickup reminder / เพิ่มเตือนเวลารับ`. If both do not fit, English subject and Thai as the first body line.
   Explain _why_ in the body, in Thai and then English.
6. **Push and open a pull request.** Title it like a commit (PRs are squash-merged, so the title becomes the commit on
   `main`). Write Thai first, then English below the `---` line. Add `Closes #<issue>`.
7. **Bilingual docs.** When you change README, CONTRIBUTING or SECURITY, change both languages in the same commit.

### 5. Review and merge

| Setting | Why |
| --- | --- |
| `main`: pull request and passing CI (`check-build`) required; no force push or deletion; applies to the maintainer too | Code that fails the build, lint or tests cannot reach `main`. |
| Required approvals: **0** | There is one maintainer, and GitHub does not let you approve your own PR. **When a teammate joins, raise it to 1** and turn on "Require review from Code Owners". |
| Squash merge only; branches deleted after merge | One commit per topic on `main`. |
| Dependabot, secret scanning and push protection | See [SECURITY.md](SECURITY.md). |

### 6. Create an admin

An admin is a Firebase Authentication account that has an `admins/{uid}` document in Firestore. Nobody can create
that document from the site (the rules forbid it).

1. Firebase console → Authentication → enable **Email/Password** → Add user.
2. Copy that account's **User UID**.
3. Firestore → create the `admins` collection → document ID = that UID → any field, e.g. `note: "owner"`.
4. Open `/admin` and sign in.

### 7. Set up the Worker and deploy

**Maintainer only, and agreed beforehand every time**, because it changes the live site at once.

1. Create a bot with @BotFather and find the chat id of the chat or group that should get the alerts.
2. Edit `worker/wrangler.toml` so `FIREBASE_PROJECT_ID`, `SITE_URL` and `ALLOWED_ORIGINS` point to your project.
3. Set the secrets (never stored in git):
   ```bash
   cd worker && npm ci
   npx wrangler secret put TELEGRAM_TOKEN
   npx wrangler secret put TELEGRAM_CHAT_ID
   npx wrangler deploy
   ```
4. Put the real Firebase values and the Worker URL (`NEXT_PUBLIC_NOTIFY_URL`) in `.env.local`, and remove
   `NEXT_PUBLIC_USE_EMULATOR`.
5. `npm run build`, then `npx firebase-tools deploy --only hosting,firestore:rules --project <project-id>`.

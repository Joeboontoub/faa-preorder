<h1 align="center">🔒 ความปลอดภัย <sub>(Security policy)</sub></h1>

<p align="center">
  <a href="README.md"><b>← README</b></a>
  &nbsp;·&nbsp;
  <a href="#english">English ↓</a>
</p>

> ⚠️ ไฟล์นี้มีสองภาษาในไฟล์เดียว **แก้ภาษาหนึ่งต้องแก้อีกภาษาใน commit เดียวกัน**
> This file is bilingual. **Change the Thai and English sections together, in the same commit.**

---

## 🇹🇭 ภาษาไทย

### แจ้งช่องโหว่

**อย่าเปิด issue สาธารณะ** ให้แจ้งแบบส่วนตัวที่
[Security → Report a vulnerability](https://github.com/Joeboontoub/faa-preorder/security/advisories/new)
ผู้ดูแลจะตอบกลับภายใน 7 วัน และจะเปิดเผยรายละเอียดหลังจากแก้ไขแล้วเท่านั้น

### ขอบเขต

- เว็บไซต์, `firestore.rules` และ Worker ใน repo นี้ (ดูแลเฉพาะ `main` ล่าสุด)
- ออร์เดอร์มี**ข้อมูลส่วนตัวของลูกค้า** (ชื่อ เบอร์โทร หมายเหตุ) ซึ่งคุ้มครองตาม PDPA

### ความลับและไฟล์ที่ไม่อยู่ใน git

| อะไร | อยู่ที่ไหน |
| --- | --- |
| Telegram bot token และ chat id | Cloudflare Worker secret (`wrangler secret put`) เท่านั้น |
| `.env.local` | เครื่องของแต่ละคน ค่า Firebase web config ไม่ใช่ความลับ (อยู่ในหน้าเว็บอยู่แล้ว) ความปลอดภัยมาจาก rules |
| รหัสผ่านแอดมิน | Firebase Authentication |

### ข้อจำกัดที่รู้อยู่แล้ว

- **ใครก็ส่งออร์เดอร์ปลอมได้** เหมือนฟอร์มสั่งของทั่วไปที่ไม่ต้องล็อกอิน rules จำกัดรูปแบบ จำนวน และเวลารับ แต่ไม่ได้จำกัดจำนวนครั้ง
  ถ้าเจอสแปม ให้เปิด [Firebase App Check](https://firebase.google.com/docs/app-check) และ rate limit ของ Cloudflare
- **คนที่มีรหัสออร์เดอร์เต็ม 20 ตัวอ่านออร์เดอร์นั้นได้** รวมชื่อและเบอร์โทร จึงไม่ควรแชร์ลิงก์ออร์เดอร์ในที่สาธารณะ
- Worker ส่งแจ้งเตือนได้ครั้งเดียวต่อออร์เดอร์ และเฉพาะออร์เดอร์ที่สร้างไม่เกิน 10 นาที แต่การกันซ้ำใช้ cache ของ Cloudflare
  ซึ่งแยกตามศูนย์ข้อมูล จึงอาจได้ข้อความซ้ำในกรณีที่เกิดได้ยาก

### สิ่งที่ repo นี้ทำไว้แล้ว

| มาตรการ | ป้องกันอะไร |
| --- | --- |
| Firestore rules: ลูกค้าสร้างออร์เดอร์ได้อย่างเดียว และตรวจทุกฟิลด์ มีเทสต์ 31 ข้อบน emulator ใน CI | อ่านหรือลบออร์เดอร์คนอื่น และข้อมูลแปลกปลอม |
| ออร์เดอร์ไม่เก็บราคา คิดจากเมนูของร้าน | แก้ราคาในเบราว์เซอร์เพื่อโกง |
| หลังบ้านต้องล็อกอินและอยู่ในรายชื่อ `admins` ซึ่งแก้จากหน้าเว็บไม่ได้ | คนนอกเข้าหลังบ้าน หรือตั้งตัวเองเป็นแอดมิน |
| token ของ Telegram อยู่ใน Worker และ Worker รับเฉพาะ origin ของเว็บ | token รั่วจากหน้าเว็บ |
| Header `X-Frame-Options`, `nosniff`, `Referrer-Policy` | clickjacking และการเดาชนิดไฟล์ |
| Secret scanning + push protection | GitHub บล็อกการ push ที่มี token หรือ key |
| Dependabot (npm สามจุด และ GitHub Actions) | แจ้งเตือนและเปิด PR เมื่อมีเวอร์ชันใหม่หรือมีช่องโหว่ |
| Ruleset ของ `main` | ต้องผ่าน pull request และ CI ห้าม force push และห้ามลบ branch |
| CI ใช้สิทธิ์แค่อ่าน ไม่มี secret ไม่ deploy และล็อก action ด้วย commit SHA | action ที่ถูกแก้ไขหรือถูกยึด tag จะไม่ถูกนำมารัน |

---

<a id="english"></a>

## 🇬🇧 English

### Reporting a vulnerability

**Do not open a public issue.** Report it privately at
[Security → Report a vulnerability](https://github.com/Joeboontoub/faa-preorder/security/advisories/new).
The maintainer replies within 7 days and discloses details only after a fix is released.

### Scope

- The site, `firestore.rules` and the Worker in this repository (latest `main` only).
- Orders hold **customers' personal data** (name, phone number, note), which is protected by Thailand's PDPA.

### Secrets and files kept out of git

| What | Where it lives |
| --- | --- |
| Telegram bot token and chat id | Cloudflare Worker secrets (`wrangler secret put`) only |
| `.env.local` | Each developer's machine. The Firebase web config is not a secret (it is in the page anyway); security comes from the rules. |
| Admin passwords | Firebase Authentication |

### Known limitations

- **Anyone can send a fake order**, like any order form that needs no sign-in. The rules limit the shape, quantities
  and pickup time, but not how often. If spam appears, turn on [Firebase App Check](https://firebase.google.com/docs/app-check)
  and Cloudflare rate limiting.
- **Whoever has an order's full 20-character code can read that order**, including the name and phone number, so
  order links should not be shared publicly.
- The Worker alerts once per order, and only for orders less than 10 minutes old, but the de-duplication uses
  Cloudflare's per-data-centre cache, so a duplicate message is possible in rare cases.

### What this repository already does

| Measure | Protects against |
| --- | --- |
| Firestore rules: customers can only create orders, every field is checked; 31 emulator tests run in CI | Reading or deleting other people's orders, and malformed data |
| Orders store no prices; prices come from the shop's menu | Editing prices in the browser to cheat |
| The admin page needs a sign-in listed in `admins`, which the site cannot write | Outsiders on the admin page, or making yourself an admin |
| The Telegram token lives in the Worker, which only accepts the site's origins | The token leaking from the page |
| `X-Frame-Options`, `nosniff` and `Referrer-Policy` headers | Clickjacking and content-type sniffing |
| Secret scanning + push protection | GitHub blocks pushes that contain tokens or keys |
| Dependabot (three npm folders and GitHub Actions) | Alerts and opens PRs for new or vulnerable versions |
| Ruleset on `main` | Changes need a pull request and passing CI; no force pushes or deletion |
| CI with read-only permissions, no secrets, no deploys, actions pinned to commit SHAs | A modified or hijacked action tag cannot run |

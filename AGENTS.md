# AGENTS.md

Instructions for AI coding agents (Claude Code, Codex, Cursor, Copilot…) working in this repository.
Humans: start with [CONTRIBUTING.md](CONTRIBUTING.md), which covers the same ground in more detail.

## What this is

The pre-order site for Faa Homemade (ฟ้าโฮมเมด), a small sandwich shop. Customers walk a first-person 3D gallery of
the menu, add items to a bag and pre-order with a pickup time; admins manage orders on `/admin`; each new order sends
a Telegram alert through a Cloudflare Worker. It replaces an old hand-written HTML site that leaked its bot token and
had an admin page without a login.
Stack: Next.js 16 (App Router, **static export** to `out/`) + React 19 + TypeScript + Tailwind CSS v4, plain three.js
for the 3D hall, Firebase Firestore + Authentication, Firebase Hosting, a Cloudflare Worker in `worker/`.

## Commands

| Task                               | Command                                            |
| ---------------------------------- | -------------------------------------------------- |
| Dev server (http://localhost:3000) | `npm run dev`                                      |
| Lint + type check + bilingual docs | `npm run check`                                    |
| Production build → `out/`          | `npm run build`                                    |
| Local Firestore + Auth             | `npm run emulators` (Java 21)                      |
| Test admin on the emulators        | `npm run emulators:admin`                          |
| Firestore rules tests (emulator)   | `npm run test:rules`                               |
| Worker unit tests                  | `npm run test:worker`                              |
| Re-generate optimized images       | `npm run images` (needs the originals, see below)  |

Run `npm run check` and `npm run build` before you say a change is done; also `npm run test:rules` when
`firestore.rules` or the order shape changes, and `npm run test:worker` when `worker/` changes. For UI changes look at
the page at 390px and 1440px wide; for order changes place an order on the emulators (`NEXT_PUBLIC_USE_EMULATOR=1`
in `.env.local`). CI runs the checks on every pull request, but CI passing does not prove the 3D hall looks right.

## Where things live

- `data/menu.json`: **all** menu content (names, prices, details). Shared by the site, the Worker and the tests.
- `components/hall/engine.ts`: the three.js room, camera poses and input. `Hall.tsx`: the DOM around it (nav, item
  page, list, bag drawer, order form). `app/hall.css`: its styles, sized in design units on a 1440 × 900 frame.
- `components/orders/`: `/order` (order history) and `/admin`. `lib/`: Firebase, `placeOrder`, pricing.
- `firestore.rules` + `tests/rules.test.mjs`: database security and its emulator tests.
- `worker/`: Cloudflare Worker (`POST /notify {id}` → Telegram). Secrets are set with `wrangler secret put`.
- `public/images/menu/`: optimized WebP (`mNN.webp` square, `mNN-p.webp` 3:4 for the walls), made by
  `scripts/optimize-images.mjs` from `assets/images-original/`, which is **not in git** (51 MB, kept by the maintainer).

## Rules (and why)

1. **Never put a secret in the page or the repo.** The Telegram token and chat id live only in Worker secrets;
   `.env.local` stays out of git. Why: anything in the page can be read by anyone. The old site leaked its bot token
   this way and it had to be revoked.
2. **Orders store menu ids and quantities, never prices.** Price orders from `data/menu.json` (`lib/order-format.ts`,
   `worker/src/message.js`). Why: anything the browser sends can be edited.
3. **Every change to `firestore.rules` needs a test in `tests/rules.test.mjs`, allowed and denied cases.** When a menu
   item is added or removed, update the id list in `menuIds()`; a test fails if it drifts from `data/menu.json`.
   Why: the rules are the only thing between the public and customers' names and phone numbers.
4. **Customers read orders only by their 20-character id.** Do not add a lookup by phone number or name. Why: the old
   site let anyone type a phone number and see that person's orders (PDPA).
5. **Keep it a static export.** No Server Actions, route handlers that read the request, `cookies()`, `headers()`,
   rewrites or redirects in `next.config.ts`. Why: Firebase Hosting only serves plain files.
6. **Keep three.js and Firebase out of the first load.** Import them only through dynamic `import()` (see `Hall.tsx`,
   `lib/firebase.ts`), and keep shared constants in small modules like `components/hall/query.ts`. Why: a static
   `import` of `engine.ts` pulls ~740 KB into every page.
7. **No letter-spacing (`tracking-*`, `letter-spacing`) on Thai text,** only on Latin labels. Respect
   `prefers-reduced-motion` (the camera cuts instead of gliding). Why: spacing pulls Thai vowel and tone marks away
   from their consonants, and some visitors turn motion off.
8. **Everything on GitHub is bilingual: Thai first, then English.**
   - README.md, CONTRIBUTING.md, SECURITY.md: one file each, English under `<a id="english"></a>`, same headings in
     both languages (`npm run check:docs` enforces this in CI).
   - PR and issue bodies: Thai, `---`, English. PR/issue templates and label descriptions are bilingual.
   - PR titles and commit subjects: `English / ไทย`, imperative, under ~72 characters. If both do not fit, English
     subject and Thai as the first body line. Commit bodies: Thai, then English. PRs are squash-merged.
   - English only: branch names, label names, CI job names, code comments and this file.
     Dependabot PR titles are English only too; write bilingual comments on them.
   Why: teammates who are not strong in English must be able to follow every change; separate translations drift.
   README images live in `docs/`, compressed (each under ~150 KB).
9. **Do not invent facts in copy.** No prices, opening hours, delivery, guarantees or ingredients that are not in
   `data/menu.json`; ask instead. Why: customers will hold the shop to whatever the site says.
10. **Keep `typescript` below 7 and `@types/node` on the Node.js major in use (24).** Why: typescript-eslint does not
    support TS 7 yet, and newer Node types hide calls to APIs that do not exist at runtime.
11. **Do not weaken the repository protection.** Keep CI least-privilege (`permissions: contents: read`), without
    secrets or deploy steps, keep actions pinned to full commit SHAs, and do not remove the `check-build` job, which
    the `main` ruleset requires. Why: the repository is public.
12. **Ask the maintainer before anything hard to undo or visible to others**: `firebase deploy` (hosting or rules),
    `wrangler deploy`, changing Worker secrets, touching real Firestore data or admin accounts, pushing,
    force-pushing, deleting files or branches, and merging pull requests.
    Explain what will happen and wait for a yes; approval for one action does not cover the next.
    Why: a deploy or a rules change hits real customers at once, and a force push or a deleted branch can lose work
    that no new commit brings back.

## Workflow

- Never commit to `main` (a ruleset enforces it). Branch as `feature/…`, `fix/…`, `docs/…` or `chore/…`, then open
  a pull request. PRs are squash-merged; branches are deleted after merge.
- One topic per PR. Fill in the PR template (Thai, then English), with screenshots for UI changes and no real
  customer data.
- Stop `npm run dev` before `npm ci` or deleting `node_modules`/`.next`. On Windows the running dev server locks
  Next.js's native module, so `npm ci` fails part-way.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

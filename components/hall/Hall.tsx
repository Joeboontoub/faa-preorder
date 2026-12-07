"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { categoryLabel, categoryTag, menu, posterOf, type MenuItem } from "@/data/menu";
import { useReducedMotion, useWebGL } from "../useMotionPrefs";
import type { HallEngine } from "./engine";
import { SMALL_QUERY } from "./query";
import ShareOrderLink from "../orders/ShareOrderLink";

type View = "gallery" | "page" | "list";
type Line = { id: string; qty: number };

const LINE_URL = "https://lin.ee/xBL7G3q";
const baht = (n: number) => `฿ ${n.toFixed(2)}`;

/** "ขนมปัง: โฮลวีตฟาร์มเฮาส์" → option group; anything else → plain note. */
function splitDetails(item: MenuItem) {
  const groups: { label: string; values: string[] }[] = [];
  const notes: string[] = [];
  for (const d of item.details) {
    const m = d.match(/^([^:]+):\s*(.+)$/);
    if (m) groups.push({ label: m[1].trim(), values: m[2].split("/").map((v) => v.trim()) });
    else notes.push(d);
  }
  return { groups, notes };
}

function Icon({ d, size = 18 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}
const icons = {
  bag: "M5 8h14l-1 12H6L5 8zm4 0V6a3 3 0 0 1 6 0v2",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zm9 2-4.3-4.3",
  left: "M19 12H5m6-6-6 6 6 6",
  right: "M5 12h14m-6-6 6 6-6 6",
  close: "M6 6l12 12M18 6 6 18",
  trash: "M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13",
  back: "M15 6l-6 6 6 6",
};

export default function Hall() {
  const reduced = useReducedMotion();
  const webgl = useWebGL();
  const root = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<HallEngine | null>(null);
  const pill = useRef<HTMLDivElement>(null);
  const pageScroll = useRef<HTMLElement>(null);
  const pageImg = useRef<HTMLDivElement>(null);
  const headline = useRef<HTMLHeadingElement>(null);
  const fly = useRef<{ from: DOMRect } | null>(null);
  const timers = useRef<number[]>([]);

  const [ready, setReady] = useState(false);
  const [view, setView] = useState<View>("gallery");
  const [focus, setFocus] = useState<number | null>(null);
  const [pageIdx, setPageIdx] = useState(0);
  const [flyToken, setFlyToken] = useState(0);
  const [imgShown, setImgShown] = useState(true);
  const [details, setDetails] = useState(true);
  const [qty, setQty] = useState(1);
  const [open, setOpen] = useState<string | null>("ส่วนประกอบ");
  const [bag, setBag] = useState<Line[]>([]);
  const [fresh, setFresh] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const [placed, setPlaced] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pickupMin, setPickupMin] = useState("");
  const [query, setQuery] = useState("");
  const [linkLeft, setLinkLeft] = useState<number | null>(null);

  const item = menu[pageIdx];
  const count = bag.reduce((a, l) => a + l.qty, 0);
  const total = bag.reduce((a, l) => a + l.qty * (menu.find((m) => m.id === l.id)?.price ?? 0), 0);
  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, reduced ? 0 : ms));
  }, [reduced]);

  // ----- open an item page, flying its image from `from` -----
  const openItem = useCallback(
    (index: number, from: DOMRect | null) => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      setPageIdx(index);
      setQty(1);
      setView("page");
      setDetails(false);
      setImgShown(!from);
      fly.current = from ? { from } : null;
      setFlyToken((t) => t + 1);
      later(() => setDetails(true), 1000);
    },
    [later],
  );

  useLayoutEffect(() => {
    const f = fly.current;
    const target = pageImg.current;
    if (!f || !target) return;
    fly.current = null;
    const to = target.getBoundingClientRect();
    const el = document.createElement("div");
    el.className = "h-flyer";
    el.style.cssText = `left:${to.left}px;top:${to.top}px;width:${to.width}px;height:${to.height}px;background-image:url(${posterOf(menu[pageIdx])})`;
    document.body.appendChild(el);
    const sx = f.from.width / to.width;
    const sy = f.from.height / to.height;
    const anim = el.animate(
      [
        { transform: `translate(${f.from.left - to.left}px, ${f.from.top - to.top}px) scale(${sx}, ${sy})` },
        { transform: "none" },
      ],
      { duration: reduced ? 0 : 300, easing: "cubic-bezier(.25,.75,.25,1)", fill: "forwards" },
    );
    anim.onfinish = () => {
      setImgShown(true);
      requestAnimationFrame(() => el.remove());
    };
  }, [flyToken, pageIdx, reduced]);

  // ----- 3D engine -----
  useEffect(() => {
    if (!webgl || !host.current) return;
    let disposed = false;
    const css = getComputedStyle(root.current ?? document.documentElement);
    const v = (n: string) => css.getPropertyValue(n).trim();
    import("./engine").then(({ HallEngine }) => {
      if (disposed || !host.current) return;
      engine.current = new HallEngine(
        host.current,
        menu.map((m) => ({ name: m.name, price: m.price, tag: categoryTag[m.category], src: posterOf(m) })),
        { serif: `${v("--font-newsreader")}, ${v("--font-serif-thai")}, Georgia, serif`, mono: `${v("--font-dm-mono")}, ui-monospace, monospace` },
        window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        {
          onFocus: setFocus,
          onOpen: (i, from) => openItem(i, from),
          onReady: () => setReady(true),
          onPointer: (x, y, over) => {
            const h = host.current;
            const p = pill.current;
            if (h) h.dataset.over = over;
            if (p && !window.matchMedia("(hover: none)").matches) {
              p.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
              p.dataset.on = String(over === "focused");
            }
          },
        },
      );
    });
    return () => {
      disposed = true;
      engine.current?.dispose();
      engine.current = null;
    };
  }, [webgl, openItem]);

  // Without WebGL there is no room: show the list straight away.
  const noRoom = !webgl;
  const shownView: View = noRoom && view === "gallery" ? "list" : view;

  useEffect(() => {
    engine.current?.setActive(shownView === "gallery");
  }, [shownView]);
  useEffect(() => {
    if (engine.current) engine.current.keysEnabled = !drawer;
  }, [drawer]);

  // On touch screens the pill sits on the focused print instead of following a cursor.
  useEffect(() => {
    const p = pill.current;
    if (!p || !window.matchMedia("(hover: none)").matches) return;
    if (focus === null) return void (p.dataset.on = "false");
    const id = window.setTimeout(() => {
      const c = engine.current?.focusedCentre();
      if (!c) return;
      p.style.transform = `translate(${c.x}px, ${c.y}px) translate(-50%, -50%)`;
      p.dataset.on = "true";
    }, reduced ? 0 : 960);
    return () => clearTimeout(id);
  }, [focus, reduced]);

  // "Enter the menu" sits just after the headline's right edge on large screens.
  // A ResizeObserver re-measures when the web font swaps in and changes the width.
  useEffect(() => {
    const h = headline.current;
    if (!h) return;
    const place = () => {
      if (window.matchMedia(SMALL_QUERY).matches) return setLinkLeft(null);
      const parent = h.parentElement!.getBoundingClientRect();
      const u = Math.min(window.innerWidth / 1440, window.innerHeight / 900);
      setLinkLeft(h.getBoundingClientRect().right - parent.left + 26 * u);
    };
    const ro = new ResizeObserver(place);
    ro.observe(h);
    window.addEventListener("resize", place);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", place);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && drawer) setDrawer(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawer]);

  const toGallery = () => {
    const wasPage = view === "page";
    setView("gallery");
    if (wasPage) engine.current?.focusItem(pageIdx);
  };
  const toList = () => setView("list");

  const addToBag = () => {
    const id = item.id;
    setBag((b) => (b.some((l) => l.id === id) ? b.map((l) => (l.id === id ? { ...l, qty: Math.min(20, l.qty + qty) } : l)) : [...b, { id, qty }]));
    setFresh(id);
    setCheckout(false);
    setPlaced(null);
    setError(null);
    setDrawer(true);
    later(() => setFresh(null), 750);
  };
  const startCheckout = () => {
    // The pickup time must be in the future and within 30 days (the database rules check this too).
    const local = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    setPickupMin(local(new Date(Date.now() + 5 * 60000)));
    setError(null);
    setCheckout(true);
  };

  const submitOrder = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const pickupAt = new Date(String(f.get("pickup")));
    if (!(pickupAt.getTime() > Date.now()) || pickupAt.getTime() > Date.now() + 29 * 86400000) {
      setError("เลือกวันและเวลารับที่ยังไม่ผ่านไป และไม่เกิน 30 วัน");
      return;
    }
    setSending(true);
    setError(null);
    try {
      const { placeOrder } = await import("@/lib/orders");
      const id = await placeOrder({
        items: Object.fromEntries(bag.map((l) => [l.id, l.qty])),
        name: String(f.get("name") ?? ""),
        phone: String(f.get("phone") ?? ""),
        note: String(f.get("note") ?? ""),
        pickupAt,
      });
      setPlaced(id);
      setBag([]);
      setCheckout(false);
    } catch {
      setError("ส่งออร์เดอร์ไม่สำเร็จ ลองใหม่อีกครั้ง หรือทักร้านทาง LINE");
    } finally {
      setSending(false);
    }
  };

  const changeQty = (id: string, d: number) =>
    setBag((b) => b.map((l) => (l.id === id ? { ...l, qty: Math.max(1, Math.min(20, l.qty + d)) } : l)));

  const collection = useMemo(() => [0, 1, 2, 3].map((k) => (pageIdx + k) % menu.length), [pageIdx]);
  const listItems = menu.filter((m) => m.name.includes(query.trim()));
  const { groups, notes } = splitDetails(item);
  const hint = focus === null ? ["เลื่อนหรือลากเพื่อเดินชมเมนู", "คลิกที่รูปเพื่อดูใกล้ ๆ"] : ["คลิกที่รูปอีกครั้งเพื่อเปิดดู", "กด Esc หรือคลิกที่ว่างเพื่อถอยออกมา"];
  let line = 0;
  const rise = (): CSSProperties => ({ "--i": line++ } as CSSProperties);

  return (
    <div ref={root} className="hall" data-ready={ready || noRoom} data-view={shownView}>
      <header className="h-nav" data-solid={shownView !== "gallery"}>
        <button className="h-logo h-in" style={{ "--n": 0 } as CSSProperties} onClick={toGallery}>
          ฟ้าโฮมเมด
        </button>
        <nav className="h-links">
          <button className="h-in" style={{ "--n": 1 } as CSSProperties} onClick={toGallery}>
            ห้องเมนู
          </button>
          <button className="h-in" style={{ "--n": 2 } as CSSProperties} onClick={toList}>
            เมนูทั้งหมด
          </button>
          <a className="h-in" style={{ "--n": 3 } as CSSProperties} href="/order">
            ประวัติการสั่ง
          </a>
          <a className="h-in" style={{ "--n": 3 } as CSSProperties} href={LINE_URL}>
            LINE
          </a>
        </nav>
        <div className="h-right">
          <button className="h-search h-in" style={{ "--n": 4 } as CSSProperties} onClick={toList}>
            <span>ค้นหาเมนู…</span>
            <Icon d={icons.search} size={12} />
          </button>
          <span className="h-currency h-in" style={{ "--n": 5 } as CSSProperties}>THB</span>
          <button className="h-icon h-in" style={{ "--n": 6 } as CSSProperties} aria-label={`ตะกร้า ${count} ชิ้น`} onClick={() => setDrawer(true)}>
            <Icon d={icons.bag} />
            {count > 0 && <span className="h-badge">{count}</span>}
          </button>
        </div>
      </header>

      <main className="h-gallery">
        <div ref={host} className="h-canvas" />
        <div className="h-veil" />
      </main>

      <div className="h-gui" aria-hidden={shownView !== "gallery"}>
        <div className="h-arrows">
          <button aria-label="เมนูก่อนหน้า" onClick={() => engine.current?.step(-1)}>
            <Icon d={icons.left} size={20} />
          </button>
          <button aria-label="เมนูถัดไป" onClick={() => engine.current?.step(1)}>
            <Icon d={icons.right} size={20} />
          </button>
        </div>
        <div className="h-controls">
        <p className="h-hint">
          {hint.map((t) => (
            <span key={t} className="h-mask">
              <span style={rise()}>{t}</span>
            </span>
          ))}
        </p>
        <div className="h-toggle" role="group" aria-label="มุมมอง">
          <button data-on={shownView === "gallery"} onClick={toGallery}>GALLERY</button>
          <button data-on={shownView === "list"} onClick={toList}>LIST</button>
        </div>
        </div>
        <div className="h-caption">
          <p className="h-kicker h-mask">
            <span style={rise()}>NOW SERVING · PRE-ORDER</span>
          </p>
          <div className="h-headrow">
            <h1 ref={headline} className="h-mask">
              <span style={rise()}>FAA HOMEMADE</span>
            </h1>
            <button className="h-enter h-mask" style={linkLeft === null ? undefined : { left: linkLeft }} onClick={toList}>
              <span style={rise()}>ENTER THE MENU →</span>
            </button>
          </div>
        </div>
      </div>

      <div ref={pill} className="h-pill" data-on="false" aria-hidden>
        ดูรายละเอียด
      </div>

      {/* ---------- item page ---------- */}
      <section ref={pageScroll} className="h-page" data-open={shownView === "page"} aria-hidden={shownView !== "page"}>
        <div className="h-page-grid">
          <div className="h-page-left">
            <div className="h-sticky">
              <div ref={pageImg} className="h-print" style={{ backgroundImage: `url(${posterOf(item)})`, opacity: imgShown ? 1 : 0 }} role="img" aria-label={item.name} />
              <div className="h-meta" data-in={details}>
                <span>{String(pageIdx + 1).padStart(2, "0")}/{menu.length}</span>
                <button onClick={toGallery}>
                  <Icon d={icons.back} size={14} /> กลับไปที่ห้องเมนู
                </button>
              </div>
            </div>
          </div>
          <div className="h-page-right" data-in={details}>
            <h2 className="h-title">{item.name}</h2>
            <p className="h-artist">{categoryLabel[item.category]}</p>
            {notes.length > 0 && <p className="h-desc">{notes.join(" · ")}</p>}
            <p className="h-price">{baht(item.price)}</p>
            <p className="h-tax">สั่งล่วงหน้า แล้วเลือกวันและเวลารับตอนยืนยันออร์เดอร์</p>
            {groups.map((g) => (
              <div key={g.label} className="h-opt">
                <p>
                  {g.label} <span>{g.values.join(" / ")}</span>
                </p>
                <div className="h-chips">
                  {g.values.map((v) => (
                    <span key={v} className="h-chip" data-on>
                      {v}
                    </span>
                  ))}
                </div>
              </div>
            ))}
            <div className="h-buy">
              <div className="h-qty">
                <button aria-label="ลดจำนวน" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
                <span>{qty}</span>
                <button aria-label="เพิ่มจำนวน" onClick={() => setQty((q) => Math.min(20, q + 1))}>+</button>
              </div>
              <button className="h-add" onClick={addToBag}>
                ใส่ตะกร้า
              </button>
            </div>
            <div className="h-acc">
              {[
                ["ส่วนประกอบ", item.details.join(" · ")],
                ["วิธีรับสินค้า", "เลือกวันและเวลาที่จะมารับ ใส่ชื่อและเบอร์โทร แล้วยืนยันออร์เดอร์ ร้านจะเตรียมไว้ให้ตามเวลาที่เลือก"],
                ["ดูประวัติการสั่ง", "ทุกออร์เดอร์ได้รหัสของตัวเอง เครื่องที่ใช้สั่งจะจำไว้ให้ ดูสถานะได้ที่หน้าประวัติการสั่ง"],
              ].map(([k, body]) => (
                <div key={k} className="h-acc-row" data-open={open === k}>
                  <button onClick={() => setOpen(open === k ? null : k)} aria-expanded={open === k}>
                    {k}
                    <span>+</span>
                  </button>
                  <div className="h-acc-body">
                    <p>{body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="h-band" data-in={details}>
          <h3>MORE FROM THE MENU</h3>
          <div className="h-cards">
            {collection.map((i) => (
              <Card
                key={i}
                item={menu[i]}
                onOpen={(r) => {
                  pageScroll.current?.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
                  openItem(i, r);
                }}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ---------- list ---------- */}
      <section className="h-list" data-open={shownView === "list"} aria-hidden={shownView !== "list"}>
        <div className="h-list-head">
          <h2>FAA HOMEMADE — ALL MENU</h2>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ค้นหาเมนู…" aria-label="ค้นหาเมนู" />
        </div>
        <div className="h-cards h-wrap">
          {listItems.map((m) => (
            <Card key={m.id} item={m} onOpen={(r) => openItem(menu.indexOf(m), r)} />
          ))}
        </div>
        {listItems.length === 0 && <p className="h-empty">ไม่พบเมนูที่ค้นหา</p>}
      </section>

      {/* ---------- bag ---------- */}
      <div className="h-scrim" data-open={drawer} onClick={() => setDrawer(false)} />
      <aside className="h-drawer" data-open={drawer} aria-hidden={!drawer} aria-label="ตะกร้า">
        <div className="h-drawer-head">
          <h2>{checkout ? "ยืนยันการสั่ง" : "ตะกร้าของคุณ"}</h2>
          <button aria-label="ปิด" onClick={() => setDrawer(false)}>
            <Icon d={icons.close} size={20} />
          </button>
        </div>

        {placed ? (
          <div className="h-done">
            <p className="h-done-kicker">ORDER PLACED</p>
            <p className="h-done-code">#{placed.slice(0, 6).toUpperCase()}</p>
            <p>ร้านได้รับออร์เดอร์แล้ว เครื่องนี้จำออร์เดอร์ไว้ให้ ดูสถานะได้ที่หน้าประวัติการสั่ง</p>
            <p>ถ้าจะดูจากเครื่องอื่น เก็บลิงก์ออร์เดอร์ไว้ เลข #{placed.slice(0, 6).toUpperCase()} ใช้บอกร้าน แต่ใช้ค้นหาไม่ได้</p>
            <a className="h-add h-link-btn" href={`/order?id=${placed}`}>
              ดูสถานะออร์เดอร์ →
            </a>
            <ShareOrderLink id={placed} className="h-share-btn" />
          </div>
        ) : checkout ? (
          <form className="h-form" onSubmit={submitOrder}>
            <label>
              ชื่อ
              <input required name="name" maxLength={60} placeholder="กรอกชื่อ" autoComplete="name" />
            </label>
            <label>
              เบอร์โทร
              <input required name="phone" type="tel" inputMode="tel" pattern="0[0-9]{8,9}" placeholder="กรอกเบอร์โทร" autoComplete="tel" />
            </label>
            <label>
              วันและเวลารับ
              <input required name="pickup" type="datetime-local" min={pickupMin} />
            </label>
            <label>
              หมายเหตุถึงร้าน
              <textarea name="note" rows={3} maxLength={300} placeholder="ต้องการระบุอะไรหรือไม่…" />
            </label>
            <div className="h-foot">
              <p>
                <span>รวม</span>
                <span>{baht(total)}</span>
              </p>
              {error && <p className="h-error" role="alert">{error}</p>}
              <button className="h-add" disabled={sending}>
                {sending ? "กำลังส่ง…" : "ส่งออร์เดอร์ →"}
              </button>
              <button type="button" className="h-textbtn" onClick={() => setCheckout(false)}>
                ← กลับไปที่ตะกร้า
              </button>
            </div>
          </form>
        ) : bag.length === 0 ? (
          <p className="h-empty">ตะกร้ายังว่างอยู่</p>
        ) : (
          <>
            <ul className="h-items">
              {bag.map((l) => {
                const m = menu.find((x) => x.id === l.id)!;
                return (
                  <li key={l.id} data-fresh={fresh === l.id}>
                    <div className="h-thumb" style={{ backgroundImage: `url(${posterOf(m)})` }} />
                    <div>
                      <p className="h-item-name">{m.name}</p>
                      <p className="h-item-cat">{categoryLabel[m.category]}</p>
                      <p className="h-item-price">{baht(m.price * l.qty)}</p>
                      <div className="h-row">
                        <div className="h-qty h-qty-sm">
                          <button aria-label="ลดจำนวน" onClick={() => changeQty(l.id, -1)}>−</button>
                          <span>{l.qty}</span>
                          <button aria-label="เพิ่มจำนวน" onClick={() => changeQty(l.id, 1)}>+</button>
                        </div>
                        <button aria-label="ลบออกจากตะกร้า" onClick={() => setBag((b) => b.filter((x) => x.id !== l.id))}>
                          <Icon d={icons.trash} size={16} />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="h-foot">
              <p>
                <span>รวม</span>
                <span>{baht(total)}</span>
              </p>
              <button className="h-add" onClick={startCheckout}>
                สั่งล่วงหน้า →
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

function Card({ item, onOpen }: { item: MenuItem; onOpen: (from: DOMRect) => void }) {
  const img = useRef<HTMLDivElement>(null);
  return (
    <button className="h-card" onClick={() => onOpen(img.current!.getBoundingClientRect())}>
      <div ref={img} className="h-card-img" style={{ backgroundImage: `url(${posterOf(item)})` }} />
      <p className="h-card-name">{item.name}</p>
      <p className="h-card-cat">{categoryLabel[item.category]}</p>
      <p className="h-card-price">{baht(item.price)}</p>
    </button>
  );
}

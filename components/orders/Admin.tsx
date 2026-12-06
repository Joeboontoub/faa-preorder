"use client";

import type { User } from "firebase/auth";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { statusLabel, type Order, type OrderStatus } from "@/lib/order-format";
import OrderCard from "./OrderCard";

type Filter = OrderStatus | "active" | "all";
const filters: { id: Filter; label: string }[] = [
  { id: "active", label: "ยังไม่เสร็จ" },
  { id: "new", label: statusLabel.new },
  { id: "preparing", label: statusLabel.preparing },
  { id: "ready", label: statusLabel.ready },
  { id: "done", label: statusLabel.done },
  { id: "cancelled", label: statusLabel.cancelled },
  { id: "all", label: "ทั้งหมด" },
];
const next: Partial<Record<OrderStatus, OrderStatus>> = { new: "preparing", preparing: "ready", ready: "done" };

/** Short two-tone chime made with Web Audio, so no sound file is needed. */
function chime(ctx: AudioContext) {
  [880, 1320].forEach((f, i) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18);
    g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + i * 0.18 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.4);
    o.connect(g).connect(ctx.destination);
    o.start(ctx.currentTime + i * 0.18);
    o.stop(ctx.currentTime + i * 0.18 + 0.45);
  });
}

export default function Admin() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<Filter>("active");
  const [loginError, setLoginError] = useState("");
  const [sound, setSound] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const known = useRef<Set<string> | null>(null);

  // Sign-in state.
  useEffect(() => {
    let off = () => {};
    import("@/lib/firebase").then(async ({ firebaseAuth }) => {
      const { onAuthStateChanged } = await import("firebase/auth");
      off = onAuthStateChanged(firebaseAuth(), setUser);
    });
    return () => off();
  }, []);

  // Admin check, then live orders. The rules refuse the list to anyone who is not an admin anyway.
  useEffect(() => {
    if (!user) return;
    let off = () => {};
    let cancelled = false;
    (async () => {
      const { firestore } = await import("@/lib/firebase");
      const { toOrder } = await import("@/lib/orders");
      const { collection, doc, getDoc, limit, onSnapshot, orderBy, query } = await import("firebase/firestore");
      const db = firestore();
      const ok = (await getDoc(doc(db, "admins", user.uid)).catch(() => null))?.exists() ?? false;
      if (cancelled) return;
      setIsAdmin(ok);
      if (!ok) return;
      off = onSnapshot(query(collection(db, "orders"), orderBy("createdAt", "desc"), limit(300)), (snap) => {
        const list = snap.docs.map((d) => toOrder(d.id, d.data({ serverTimestamps: "estimate" })));
        const seen = known.current;
        if (seen && list.some((o) => !seen.has(o.id)) && audio.current) chime(audio.current);
        known.current = new Set(list.map((o) => o.id));
        setOrders(list);
      });
    })();
    return () => {
      cancelled = true;
      off();
    };
  }, [user]);

  const login = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setLoginError("");
    try {
      const { firebaseAuth } = await import("@/lib/firebase");
      const { signInWithEmailAndPassword } = await import("firebase/auth");
      await signInWithEmailAndPassword(firebaseAuth(), String(f.get("email")), String(f.get("password")));
    } catch {
      setLoginError("อีเมลหรือรหัสผ่านไม่ถูกต้อง");
    }
  };

  const logout = async () => {
    const { firebaseAuth } = await import("@/lib/firebase");
    const { signOut } = await import("firebase/auth");
    await signOut(firebaseAuth());
    setIsAdmin(null);
    setOrders([]);
    known.current = null;
  };

  const setStatus = async (id: string, status: OrderStatus) => {
    const { firestore } = await import("@/lib/firebase");
    const { doc, updateDoc } = await import("firebase/firestore");
    await updateDoc(doc(firestore(), "orders", id), { status });
  };

  const remove = async (o: Order) => {
    if (!window.confirm(`ลบออร์เดอร์ของ ${o.name} ถาวร? ย้อนกลับไม่ได้`)) return;
    const { firestore } = await import("@/lib/firebase");
    const { deleteDoc, doc } = await import("firebase/firestore");
    await deleteDoc(doc(firestore(), "orders", o.id));
  };

  const enableSound = () => {
    audio.current ??= new AudioContext();
    void audio.current.resume();
    chime(audio.current);
    setSound(true);
  };

  if (user === undefined) return <p className="mt-10 font-mono text-ink/60">กำลังโหลด…</p>;

  if (!user)
    return (
      <form onSubmit={login} className="mt-10 flex max-w-sm flex-col gap-4">
        <label className="flex flex-col gap-1.5 font-mono text-sm">
          อีเมล
          <input name="email" type="email" required autoComplete="username" className="border border-ink/35 bg-transparent px-4 py-3 font-serif text-[15px] outline-none focus:border-chip" />
        </label>
        <label className="flex flex-col gap-1.5 font-mono text-sm">
          รหัสผ่าน
          <input name="password" type="password" required autoComplete="current-password" className="border border-ink/35 bg-transparent px-4 py-3 font-serif text-[15px] outline-none focus:border-chip" />
        </label>
        {loginError && <p className="text-sm text-[#ff9b85]" role="alert">{loginError}</p>}
        <button className="h-12 bg-ink font-cond text-lg font-medium text-chip-ink hover:bg-[#e2d8c8]">เข้าสู่ระบบ</button>
      </form>
    );

  if (isAdmin === false)
    return (
      <div className="mt-10">
        <p>บัญชีนี้ไม่มีสิทธิ์ใช้หลังบ้าน</p>
        <button onClick={logout} className="mt-4 font-mono text-sm text-ink/60 underline">ออกจากระบบ</button>
      </div>
    );

  const shown = orders.filter((o) =>
    filter === "all" ? true : filter === "active" ? !["done", "cancelled"].includes(o.status) : o.status === filter,
  );
  if (filter === "active") shown.sort((a, b) => a.pickupAt.getTime() - b.pickupAt.getTime());

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center gap-3 font-mono text-sm">
        <span className="text-ink/60">{user.email}</span>
        <button onClick={logout} className="text-ink/60 underline hover:text-ink">ออกจากระบบ</button>
        <button
          onClick={enableSound}
          className={`ml-auto rounded-full border px-4 py-1.5 ${sound ? "border-chip text-chip" : "border-ink/35"}`}
        >
          {sound ? "🔔 เปิดเสียงแจ้งเตือนแล้ว" : "🔕 เปิดเสียงแจ้งเตือน"}
        </button>
      </div>

      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="สถานะ">
        {filters.map((f) => {
          const n = f.id === "all" ? orders.length : orders.filter((o) => (f.id === "active" ? !["done", "cancelled"].includes(o.status) : o.status === f.id)).length;
          return (
            <button
              key={f.id}
              role="tab"
              aria-selected={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={`h-9 border px-3.5 font-mono text-sm ${filter === f.id ? "border-chip bg-chip text-chip-ink" : "border-ink/35"}`}
            >
              {f.label} ({n})
            </button>
          );
        })}
      </div>
      {filter === "active" && <p className="mt-3 font-mono text-xs text-ink/50">เรียงตามเวลารับ ใกล้สุดขึ้นก่อน</p>}

      <div className="mt-6 space-y-5">
        {shown.length === 0 && <p className="font-mono text-ink/60">ไม่มีออร์เดอร์</p>}
        {shown.map((o) => (
          <OrderCard key={o.id} order={o}>
            <p className="mt-3 font-mono text-sm">
              โทร{" "}
              <a href={`tel:${o.phone}`} className="underline">
                {o.phone}
              </a>
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {next[o.status] && (
                <button onClick={() => setStatus(o.id, next[o.status]!)} className="h-10 bg-ink px-4 font-cond text-base font-medium text-chip-ink hover:bg-[#e2d8c8]">
                  เปลี่ยนเป็น “{statusLabel[next[o.status]!]}”
                </button>
              )}
              {o.status !== "cancelled" && o.status !== "done" && (
                <button onClick={() => setStatus(o.id, "cancelled")} className="h-10 border border-ink/35 px-4 font-mono text-sm">
                  ยกเลิก
                </button>
              )}
              {(o.status === "cancelled" || o.status === "done") && (
                <button onClick={() => setStatus(o.id, "new")} className="h-10 border border-ink/35 px-4 font-mono text-sm">
                  ย้อนเป็นออร์เดอร์ใหม่
                </button>
              )}
              <button onClick={() => remove(o)} className="ml-auto h-10 px-2 font-mono text-sm text-[#ff9b85]">
                ลบ
              </button>
            </div>
          </OrderCard>
        ))}
      </div>
    </div>
  );
}

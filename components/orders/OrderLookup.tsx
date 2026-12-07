"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import type { Order } from "@/lib/order-format";
import OrderCard from "./OrderCard";
import ShareOrderLink from "./ShareOrderLink";

const ID = /^[A-Za-z0-9]{20}$/;

type State = { status: "loading" } | { status: "ready"; orders: Order[]; missing: string[] } | { status: "error" };

export default function OrderLookup() {
  const params = useSearchParams();
  const router = useRouter();
  const wanted = params.get("id");
  const [state, setState] = useState<State>({ status: "loading" });
  const [code, setCode] = useState("");
  const [bad, setBad] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { fetchOrder, rememberedIds, remember } = await import("@/lib/orders");
        // An id in the link is remembered too, so a customer who opens it on another phone keeps it.
        if (wanted && ID.test(wanted)) remember(wanted);
        const ids = rememberedIds();
        const found = await Promise.all(ids.map((id) => fetchOrder(id).catch(() => null)));
        if (cancelled) return;
        setState({
          status: "ready",
          orders: found.filter((o): o is Order => o !== null),
          missing: ids.filter((_, i) => !found[i]),
        });
      } catch {
        if (!cancelled) setState({ status: "error" });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [wanted]);

  const lookup = (e: FormEvent) => {
    e.preventDefault();
    const id = code.trim().split("id=").pop()!.trim();
    if (!ID.test(id)) return setBad(true);
    setBad(false);
    setState({ status: "loading" });
    router.replace(`/order?id=${id}`);
  };

  const forgetOrder = async (id: string) => {
    const { forget } = await import("@/lib/orders");
    forget(id);
    if (state.status === "ready") setState({ ...state, orders: state.orders.filter((o) => o.id !== id) });
  };

  return (
    <>
      <p className="mt-4 max-w-xl text-ink/60">
        ออร์เดอร์ที่สั่งจากเครื่องนี้จะแสดงอยู่ด้านล่าง ถ้าสั่งจากเครื่องอื่น ให้วางลิงก์หรือรหัสเต็ม 20 ตัวที่ได้หลังสั่ง
      </p>
      <form onSubmit={lookup} className="mt-6 flex max-w-xl gap-2">
        <label className="sr-only" htmlFor="code">
          รหัสออร์เดอร์
        </label>
        <input
          id="code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="วางรหัสหรือลิงก์ออร์เดอร์"
          className="min-w-0 flex-1 border border-ink/35 bg-transparent px-4 py-3 text-[15px] outline-none focus:border-chip"
        />
        <button className="bg-ink px-5 font-cond text-lg font-medium text-chip-ink hover:bg-[#e2d8c8]">ค้นหา</button>
      </form>
      {bad && <p className="mt-2 text-sm text-[#ff9b85]">รหัสต้องมี 20 ตัวอักษร (ตัวอักษรอังกฤษและตัวเลข)</p>}

      <section className="mt-10 space-y-6" aria-live="polite">
        {state.status === "loading" && <p className="font-mono text-ink/60">กำลังโหลด…</p>}
        {state.status === "error" && <p className="text-[#ff9b85]">โหลดออร์เดอร์ไม่สำเร็จ ลองรีเฟรชหน้านี้อีกครั้ง</p>}
        {state.status === "ready" && state.orders.length === 0 && (
          <p className="font-mono text-ink/60">ยังไม่มีออร์เดอร์ในเครื่องนี้</p>
        )}
        {state.status === "ready" &&
          state.orders.map((o) => (
            <OrderCard key={o.id} order={o}>
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
                <ShareOrderLink id={o.id} className="font-mono text-xs text-chip hover:text-ink" />
                <button onClick={() => forgetOrder(o.id)} className="font-mono text-xs text-ink/50 hover:text-ink">
                  ลบออกจากเครื่องนี้
                </button>
              </div>
            </OrderCard>
          ))}
        {state.status === "ready" && state.missing.length > 0 && (
          <p className="font-mono text-sm text-ink/50">ไม่พบ {state.missing.length} ออร์เดอร์ (อาจถูกร้านลบไปแล้ว)</p>
        )}
      </section>
    </>
  );
}

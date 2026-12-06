import { priceOrder, shortCode, statusFlow, statusLabel, thaiDateTime, type Order } from "@/lib/order-format";

export default function OrderCard({ order, children }: { order: Order; children?: React.ReactNode }) {
  const { lines, total } = priceOrder(order.items);
  const step = statusFlow.indexOf(order.status);
  return (
    <article className="border border-ink/15 bg-band p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-cond text-3xl font-semibold">#{shortCode(order.id)}</p>
        <p className={`font-mono text-sm ${order.status === "cancelled" ? "text-[#ff9b85]" : "text-chip"}`}>
          {statusLabel[order.status]}
        </p>
      </div>
      {order.status !== "cancelled" && (
        <ol className="mt-4 grid grid-cols-4 gap-1" aria-label="ขั้นตอน">
          {statusFlow.map((s, i) => (
            <li key={s} className={`h-1 ${i <= step ? "bg-chip" : "bg-ink/15"}`} title={statusLabel[s]} />
          ))}
        </ol>
      )}
      <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-[15px]">
        <dt className="text-ink/60">ชื่อ</dt>
        <dd>{order.name}</dd>
        <dt className="text-ink/60">วันเวลารับ</dt>
        <dd>{thaiDateTime(order.pickupAt)}</dd>
        {order.note && (
          <>
            <dt className="text-ink/60">หมายเหตุ</dt>
            <dd>{order.note}</dd>
          </>
        )}
      </dl>
      <ul className="mt-5 divide-y divide-ink/10 border-y border-ink/15">
        {lines.map((l) => (
          <li key={l.item.id} className="flex justify-between gap-4 py-2 text-[15px]">
            <span>
              {l.item.name} <span className="font-mono text-ink/60">× {l.qty}</span>
            </span>
            <span className="font-mono">฿{l.subtotal}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 flex justify-between font-mono">
        <span>รวม</span>
        <span>฿ {total.toFixed(2)}</span>
      </p>
      {children}
    </article>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import PageShell from "@/components/orders/PageShell";
import OrderLookup from "@/components/orders/OrderLookup";

export const metadata: Metadata = { title: "ประวัติการสั่ง | ฟ้าโฮมเมด", robots: { index: false } };

export default function OrderPage() {
  return (
    <PageShell kicker="YOUR ORDERS" title="ประวัติการสั่ง">
      {/* The order id is read from ?id= in the browser, which needs a Suspense boundary in a static export. */}
      <Suspense fallback={<p className="mt-10 font-mono text-ink/60">กำลังโหลด…</p>}>
        <OrderLookup />
      </Suspense>
    </PageShell>
  );
}

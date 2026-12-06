import Link from "next/link";
import type { ReactNode } from "react";

/** Header and frame for the plain pages (order status, admin), styled like the hall's item page. */
export default function PageShell({ kicker, title, children }: { kicker: string; title: string; children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-page">
      <header className="flex h-[52px] items-center border-b border-ink/15 px-4 sm:px-7">
        <Link href="/" className="text-lg font-medium sm:text-xl">
          ฟ้าโฮมเมด
        </Link>
        <Link href="/" className="ml-auto font-mono text-sm text-ink/60 hover:text-ink">
          ← กลับไปที่ห้องเมนู
        </Link>
      </header>
      <main className="mx-auto max-w-3xl px-5 pt-12 pb-24">
        <p className="font-mono text-xs tracking-[0.14em] text-chip">{kicker}</p>
        <h1 className="mt-2 font-cond text-4xl font-semibold sm:text-5xl">{title}</h1>
        {children}
      </main>
    </div>
  );
}

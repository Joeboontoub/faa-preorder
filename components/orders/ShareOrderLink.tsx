"use client";

import { useEffect, useRef, useState } from "react";

type Status = "idle" | "copied" | "manual";

/**
 * Share or copy the full order link (/order?id=<20 chars>), the only way to open an order on another device.
 * Phones get the native share sheet; elsewhere the link is copied, and if that is blocked it is shown to copy by hand.
 */
export default function ShareOrderLink({ id, className, label = "แชร์ / คัดลอกลิงก์ออร์เดอร์" }: { id: string; className?: string; label?: string }) {
  const [status, setStatus] = useState<Status>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const share = async () => {
    const url = `${window.location.origin}/order?id=${id}`;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (touch && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "ออร์เดอร์ Faa Homemade", url });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return; // the user closed the share sheet
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setStatus("idle"), 2500);
    } catch {
      setStatus("manual");
    }
  };

  return (
    <>
      <button type="button" onClick={share} className={className}>
        {status === "copied" ? "คัดลอกลิงก์แล้ว ✓" : label}
      </button>
      {status === "manual" && (
        <input
          readOnly
          aria-label="ลิงก์ออร์เดอร์"
          value={`${window.location.origin}/order?id=${id}`}
          onFocus={(e) => e.currentTarget.select()}
          className="w-full border border-ink/35 bg-transparent px-3 py-2 font-mono text-xs text-ink"
        />
      )}
      <span className="sr-only" aria-live="polite">
        {status === "copied" ? "คัดลอกลิงก์แล้ว" : ""}
      </span>
    </>
  );
}

import type { Metadata } from "next";
import Admin from "@/components/orders/Admin";
import PageShell from "@/components/orders/PageShell";

export const metadata: Metadata = { title: "หลังบ้าน | ฟ้าโฮมเมด", robots: { index: false, follow: false } };

export default function AdminPage() {
  return (
    <PageShell kicker="BACK OFFICE" title="หลังบ้าน">
      <Admin />
    </PageShell>
  );
}

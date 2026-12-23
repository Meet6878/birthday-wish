import { Suspense } from "react";
import { missingEnv } from "@/lib/env";
import { publicSiteUrl } from "@/lib/site-url";
import { requestNow } from "@/lib/request-time";
import { requireAdmin } from "@/lib/session";
import { listWishes } from "@/lib/wishes";
import AdminLoading from "@/components/admin/AdminLoading";
import Dashboard from "@/components/admin/Dashboard";
import SetupMessage from "@/components/admin/SetupMessage";

export const metadata = { title: "Your wishes" };

export default function DashboardPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <DashboardData />
    </Suspense>
  );
}

async function DashboardData() {
  const now = await requestNow();
  const missing = missingEnv();
  if (missing.length) return <SetupMessage missing={missing} />;
  await requireAdmin("/admin");
  const wishes = await listWishes(now);
  return <Dashboard wishes={wishes} siteUrl={publicSiteUrl()} />;
}

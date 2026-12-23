import { Suspense } from "react";
import { missingEnv } from "@/lib/env";
import { requestNow } from "@/lib/request-time";
import { requireAdmin } from "@/lib/session";
import AdminLoading from "@/components/admin/AdminLoading";
import Account from "@/components/admin/Account";
import SetupMessage from "@/components/admin/SetupMessage";

export const metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AccountData />
    </Suspense>
  );
}

async function AccountData() {
  await requestNow();
  const missing = missingEnv();
  if (missing.length) return <SetupMessage missing={missing} />;
  const admin = await requireAdmin("/admin/account");
  return <Account email={admin.email} />;
}

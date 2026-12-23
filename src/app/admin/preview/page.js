import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/session";
import NightShell from "@/components/wish/NightShell";
import PreviewFrame from "@/components/admin/PreviewFrame";

// The live preview's iframe. It holds no data of its own: the editor sends the
// wish by postMessage (same origin only). The session is still checked here.
export default function PreviewPage() {
  return (
    <Suspense fallback={<NightShell />}>
      <Preview />
    </Suspense>
  );
}

async function Preview() {
  await connection();
  await requireAdmin("/admin/preview");
  return <PreviewFrame />;
}

import { Suspense } from "react";
import NightShell from "@/components/wish/NightShell";
import DemoWishPage from "@/components/wish/DemoWishPage";

// /w/demo works with no database and no env vars.
export default function DemoPage() {
  return (
    <Suspense fallback={<NightShell />}>
      <DemoWishPage />
    </Suspense>
  );
}

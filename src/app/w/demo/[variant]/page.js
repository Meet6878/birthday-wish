import { Suspense } from "react";
import NightShell from "@/components/wish/NightShell";
import DemoWishPage from "@/components/wish/DemoWishPage";
import { DEMO_VARIANT_IDS } from "@/data/demo-variants";

// Test variants (made-up data): hindi, long-name, one-photo, fifteen-photos, empty, ...
export function generateStaticParams() {
  return DEMO_VARIANT_IDS.map((variant) => ({ variant }));
}

export default function DemoVariantPage({ params, searchParams }) {
  return (
    <Suspense fallback={<NightShell />}>
      <DemoWishPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}

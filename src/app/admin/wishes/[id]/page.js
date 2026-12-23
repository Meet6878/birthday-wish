import { Suspense } from "react";
import { notFound } from "next/navigation";
import { missingEnv } from "@/lib/env";
import { publicSiteUrl } from "@/lib/site-url";
import { requestNow } from "@/lib/request-time";
import { requireAdmin } from "@/lib/session";
import { getWishForEditor } from "@/lib/wishes";
import AdminLoading from "@/components/admin/AdminLoading";
import Editor from "@/components/admin/editor/Editor";
import SetupMessage from "@/components/admin/SetupMessage";

export const metadata = { title: "Edit wish" };

export default function EditorPage({ params }) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <EditorData params={params} />
    </Suspense>
  );
}

async function EditorData({ params }) {
  const { id } = await params;
  const now = await requestNow();
  const missing = missingEnv();
  if (missing.length) return <SetupMessage missing={missing} />;
  await requireAdmin(`/admin/wishes/${id}`);
  const wish = await getWishForEditor(id, now);
  if (!wish) notFound();
  return <Editor initial={wish} now={now} siteUrl={publicSiteUrl()} />;
}

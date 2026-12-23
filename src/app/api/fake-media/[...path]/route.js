// Test-only stand-in for Cloudinary (lib/media-fake.js). Answers 404 unless
// the test server set MEDIA_FAKE_DIR, so it does nothing in production.

import { readForUrl, receiveUpload } from "@/lib/media-fake";

const enabled = () => Boolean(process.env.MEDIA_FAKE_DIR);
const missing = () => new Response("Not found", { status: 404 });

export async function POST(request, { params }) {
  const { path } = await params;
  if (!enabled() || path.join("/") !== "upload") return missing();
  const form = await request.formData().catch(() => null);
  if (!form) return Response.json({ error: { message: "Invalid upload" } }, { status: 400 });
  const { status, body } = await receiveUpload(form);
  return Response.json(body, { status });
}

export async function GET(request, { params }) {
  const { path } = await params;
  if (!enabled() || path[0] !== "file") return missing();
  const file = await readForUrl(path.slice(1).join("/"));
  if (!file) return missing();
  return new Response(file.body, { headers: { "Content-Type": file.type, "Cache-Control": "no-store" } });
}

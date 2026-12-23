// POST /api/upload/sign: signed fields for one direct upload. The session is
// checked here on the server (401 without it), then the input with zod, then
// that the wish exists. Only our own parameters are signed (lib/media.js).

import { z } from "zod";
import mongoose from "mongoose";
import { connectDb } from "@/lib/db";
import { getAdmin } from "@/lib/session";
import { signUpload } from "@/lib/media";
import Wish from "@/models/Wish";

const Body = z.object({
  kind: z.enum(["photo", "music"]),
  wishId: z.string().refine((v) => mongoose.isValidObjectId(v)),
});
const json = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request) {
  if (!(await getAdmin())) return json({ error: "signed-out" }, 401);
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid" }, 400);
  await connectDb();
  if (!(await Wish.exists({ _id: parsed.data.wishId }))) return json({ error: "not-found" }, 404);
  return json(await signUpload(parsed.data));
}

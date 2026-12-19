import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { requireCan } from "@/shared/authz/can";
import { BUCKETS, presignGet, presignPut } from "@/shared/lib/storage";

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/avif"] as const;

const bodySchema = z.object({
  fileName: z.string().min(1).max(200),
  contentType: z.enum(ALLOWED, { message: "Upload a JPG, PNG, WebP or AVIF image." }),
  folder: z.enum(["products", "brand", "categories"]).default("products"),
});

/** Presigned direct-to-Neon-Object-Storage upload URL for staff image uploads. */
export async function POST(req: NextRequest) {
  const auth = await requireCan("products.manage");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 403 });
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
  }
  const { fileName, contentType, folder } = parsed.data;

  const safeName = fileName.replace(/[^a-zA-Z0-9.\-_]/g, "_").slice(-80);
  const fileKey = `assets/${folder}/${crypto.randomUUID()}-${safeName}`;

  try {
    const [uploadUrl, previewUrl] = await Promise.all([
      presignPut(BUCKETS.uploads, fileKey, contentType),
      presignGet(BUCKETS.uploads, fileKey),
    ]);
    return NextResponse.json({ uploadUrl, fileKey, previewUrl });
  } catch (err) {
    console.error("[api/uploads/images] presign failed:", err);
    return NextResponse.json({ error: "Image storage isn't configured yet." }, { status: 500 });
  }
}

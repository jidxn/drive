"use client";

import { Images, Star, Upload, X } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

import { Message } from "@/shared/components/common/message";
import { cn } from "@/shared/lib/utils";

export type UploadedImage = {
  url: string;
  fileKey: string;
  isPrimary: boolean;
};

const MAX_IMAGES = 8;

export function ImageUploader({
  images,
  onChange,
}: {
  images: UploadedImage[];
  onChange: (images: UploadedImage[]) => void;
}) {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remainingSlots = MAX_IMAGES - images.length;
  const isFull = remainingSlots <= 0;

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;

    const incoming = Array.from(files);
    const toUpload = incoming.slice(0, remainingSlots);
    const overflow = incoming.length - toUpload.length;

    setIsUploading(true);
    setError(
      overflow > 0 ? `Only ${MAX_IMAGES} images allowed — ${overflow} file${overflow === 1 ? "" : "s"} skipped.` : null,
    );

    try {
      const uploaded: UploadedImage[] = [];
      for (const file of toUpload) {
        const res = await fetch("/api/uploads/images", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileName: file.name,
            contentType: file.type,
            folder: "products",
          }),
        });
        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(body.error ?? "Upload failed.");
        }
        const { uploadUrl, fileKey, previewUrl } = (await res.json()) as {
          uploadUrl: string;
          fileKey: string;
          previewUrl: string;
        };

        let put: Response;
        try {
          put = await fetch(uploadUrl, {
            method: "PUT",
            headers: { "Content-Type": file.type },
            body: file,
          });
        } catch {
          throw new Error("Could not reach object storage. Check the bucket CORS policy for this origin.");
        }
        if (!put.ok) {
          throw new Error("Storage rejected the upload. Check bucket credentials and permissions.");
        }

        uploaded.push({ url: previewUrl, fileKey, isPrimary: false });
      }
      const next = [...images, ...uploaded];
      if (!next.some((i) => i.isPrimary) && next.length > 0) {
        next[0] = { ...next[0], isPrimary: true };
      }
      onChange(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setIsUploading(false);
    }
  }

  function removeImage(fileKey: string) {
    const next = images.filter((i) => i.fileKey !== fileKey);
    if (next.length > 0 && !next.some((i) => i.isPrimary)) {
      next[0] = { ...next[0], isPrimary: true };
    }
    onChange(next);
  }

  function makePrimary(fileKey: string) {
    onChange(images.map((i) => ({ ...i, isPrimary: i.fileKey === fileKey })));
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm text-neutral">
        <span className="flex items-center gap-2 font-semibold text-ink">
          <Images className="size-4 text-neutral" />
          Product photos
        </span>
        <span className="text-xs tabular-nums">
          {images.length}/{MAX_IMAGES}
        </span>
      </div>

      <label
        className={cn(
          "flex w-full items-center justify-center gap-2 rounded-lg border border-dashed p-5 text-sm font-medium transition-colors",
          isFull || isUploading
            ? "cursor-not-allowed border-border bg-surface-2 text-neutral opacity-60"
            : "cursor-pointer border-input text-neutral hover:border-primary hover:bg-primary-soft/40 hover:text-primary",
        )}
      >
        <Upload className="size-5" />
        <span>{isUploading ? "Uploading…" : isFull ? `Maximum ${MAX_IMAGES} images reached` : "Upload images"}</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          multiple
          className="hidden"
          disabled={isUploading || isFull}
          onChange={(e) => {
            void handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </label>

      {images.length > 0 && (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {images.map((img) => (
            <div
              key={img.fileKey}
              className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-surface-2"
            >
              <Image src={img.url} alt="" fill unoptimized className="object-cover" />
              <button
                type="button"
                onClick={() => removeImage(img.fileKey)}
                className="absolute top-1 right-1 rounded-full bg-danger p-1 text-white opacity-90 transition-opacity sm:opacity-0 sm:group-hover:opacity-100"
                aria-label="Remove image"
              >
                <X className="size-3" />
              </button>
              {img.isPrimary ? (
                <span
                  title="Primary image"
                  className="absolute bottom-1 left-1 grid size-5 place-content-center rounded-full bg-ink/70"
                >
                  <Star className="size-3.5 fill-warning text-warning" />
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => makePrimary(img.fileKey)}
                  className="absolute bottom-1 left-1 rounded border border-border bg-surface/90 px-1.5 py-0.5 text-[10px] font-semibold text-ink opacity-95 transition-opacity sm:opacity-0 sm:group-hover:opacity-100"
                >
                  Primary
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {error && <Message variant="error">{error}</Message>}
      {images.length === 0 && !error && (
        <p className="text-xs text-neutral">No images yet — a placeholder will be shown until you upload one.</p>
      )}
    </div>
  );
}

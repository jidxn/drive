import "server-only";

import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { serverEnv } from "@/shared/config/env";

/**
 * Neon Object Storage (S3-compatible). Replaces the old app's Cloudflare R2.
 *
 * - Buckets are declared in neon.ts and created by `neon deploy`. Keep BUCKETS in sync.
 * - Neon requires path-style addressing and SigV4.
 * - Credentials are branch-scoped: each Neon branch has its own buckets and keys.
 * - Pattern: store the object KEY in Postgres, never the bytes or a URL, and
 *   presign on read (private buckets).
 */
export const BUCKETS = {
  /** Private. Product images, receipts and other uploads. */
  uploads: "uploads",
} as const;
export type BucketName = (typeof BUCKETS)[keyof typeof BUCKETS];

const globalForS3 = globalThis as unknown as { __maxdriveS3?: S3Client };

function createClient() {
  const env = serverEnv();
  return new S3Client({
    endpoint: env.AWS_ENDPOINT_URL_S3,
    region: env.AWS_REGION,
    credentials: { accessKeyId: env.AWS_ACCESS_KEY_ID, secretAccessKey: env.AWS_SECRET_ACCESS_KEY },
    forcePathStyle: true,
  });
}

export const s3 = (globalForS3.__maxdriveS3 ??= createClient());

export async function putObject(
  bucket: BucketName,
  key: string,
  body: Uint8Array | string,
  opts: { contentType?: string; cacheControl?: string } = {},
) {
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: opts.contentType,
      CacheControl: opts.cacheControl,
    }),
  );
}

/** Time-limited GET URL for a private object. Default 1 hour. */
export function presignGet(bucket: BucketName, key: string, expiresIn = 3600) {
  return getSignedUrl(s3, new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn });
}

/** Time-limited PUT URL so the browser can upload directly. Default 10 minutes. */
export function presignPut(bucket: BucketName, key: string, contentType: string, expiresIn = 600) {
  return getSignedUrl(s3, new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: contentType }), {
    expiresIn,
  });
}

export async function deleteObject(bucket: BucketName, key: string) {
  await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

/** Cheap reachability + credential check, used by /api/health. */
export async function checkBucket(bucket: BucketName) {
  await s3.send(new HeadBucketCommand({ Bucket: bucket }));
}

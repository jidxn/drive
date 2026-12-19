import "server-only";

import { and, eq, type SQL } from "drizzle-orm";
import { connection } from "next/server";

import { db } from "@/shared/db";
import { customer, sale } from "@/shared/db/schema";
import { BUCKETS, presignGet } from "@/shared/lib/storage";

async function findOrder(where: SQL) {
  const row = await db.query.sale.findFirst({
    where,
    with: {
      items: {
        with: {
          product: {
            columns: { slug: true },
            with: { images: true },
          },
        },
      },
    },
  });
  if (!row) return null;
  await connection();
  const items = await Promise.all(
    row.items.map(async (item) => {
      if (!item.product) return { ...item, product: null };
      const images = await Promise.all(
        item.product.images.map(async (img) => ({
          ...img,
          url: await presignGet(BUCKETS.uploads, img.fileKey),
        })),
      );
      return { ...item, product: { ...item.product, images } };
    }),
  );
  return { ...row, items };
}

export async function getOrderByNumberAndToken(saleNumber: string, accessToken: string) {
  return findOrder(and(eq(sale.saleNumber, saleNumber), eq(sale.accessToken, accessToken))!);
}

export async function getOrderForBuyer(saleNumber: string, buyerUserId: string) {
  return findOrder(and(eq(sale.saleNumber, saleNumber), eq(sale.buyerUserId, buyerUserId))!);
}

export async function getCustomerByUserId(userId: string) {
  return db.query.customer.findFirst({
    where: eq(customer.userId, userId),
  });
}

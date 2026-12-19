import "server-only";

import { and, asc, desc, eq, gte, isNull, lt } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";

import { db } from "@/shared/db";
import { service, serviceBooking } from "@/shared/db/schema";

export async function listActiveServices() {
  "use cache";
  cacheTag("services");
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  return db.query.service.findMany({
    where: and(eq(service.isActive, true), isNull(service.deletedAt)),
    orderBy: [asc(service.sortOrder), asc(service.name)],
  });
}

export async function listAllServices() {
  return db.query.service.findMany({
    where: isNull(service.deletedAt),
    orderBy: [asc(service.sortOrder), asc(service.name)],
  });
}

export async function listBookingsBetween(start: Date, end: Date) {
  return db.query.serviceBooking.findMany({
    where: and(gte(serviceBooking.scheduledAt, start), lt(serviceBooking.scheduledAt, end)),
    orderBy: [asc(serviceBooking.scheduledAt)],
    with: { items: true },
  });
}

export async function getBookingById(id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  return db.query.serviceBooking.findFirst({
    where: eq(serviceBooking.id, id),
    with: { items: true, customer: true },
  });
}

export async function getBookingByNumberAndToken(bookingNumber: string, token: string) {
  if (!token) return null;
  return db.query.serviceBooking.findFirst({
    where: and(eq(serviceBooking.bookingNumber, bookingNumber), eq(serviceBooking.accessToken, token)),
    with: { items: true },
  });
}

export async function getBookingForBuyer(bookingNumber: string, buyerUserId: string) {
  return db.query.serviceBooking.findFirst({
    where: and(eq(serviceBooking.bookingNumber, bookingNumber), eq(serviceBooking.buyerUserId, buyerUserId)),
    with: { items: true },
  });
}

export async function listBookingsForBuyer(buyerUserId: string) {
  return db.query.serviceBooking.findMany({
    where: eq(serviceBooking.buyerUserId, buyerUserId),
    orderBy: [desc(serviceBooking.scheduledAt)],
    with: { items: true },
  });
}

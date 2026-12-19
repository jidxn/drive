import { relations } from "drizzle-orm";
import { boolean, index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { timestamps } from "./_helpers";
import { customer } from "./customers";
import { product } from "./products";
import { sale } from "./sales";
import { appUser } from "./users";

/** Workshop service catalog (oil change, diagnostics, AC regas, …). */
export const service = pgTable(
  "service",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    category: text("category"),
    summary: text("summary"),
    description: text("description"),
    durationMinutes: integer("duration_minutes").notNull().default(60),
    /** Integer minor units. "from" price when priceIsFrom = true. */
    basePriceMinor: integer("base_price_minor").notNull().default(0),
    priceIsFrom: boolean("price_is_from").notNull().default(false),
    /** lucide icon name for the storefront card. */
    icon: text("icon"),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [index("service_is_active_idx").on(table.isActive)],
);

export const BOOKING_STATUSES = [
  "requested",
  "confirmed",
  "checked_in",
  "in_progress",
  "completed",
  "cancelled",
  "no_show",
] as const;

/** A customer's appointment at the workshop. */
export const serviceBooking = pgTable(
  "service_booking",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingNumber: text("booking_number").notNull().unique(),
    customerId: uuid("customer_id").references(() => customer.id, { onDelete: "set null" }),
    buyerUserId: uuid("buyer_user_id").references(() => appUser.id, { onDelete: "set null" }),
    customerName: text("customer_name").notNull(),
    customerEmail: text("customer_email"),
    customerPhone: text("customer_phone").notNull(),
    /** Snapshot, e.g. "2017 Toyota Corolla · GR-1234-22". */
    vehicleDescription: text("vehicle_description").notNull(),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    status: text("status", { enum: BOOKING_STATUSES }).notNull().default("requested"),
    source: text("source", { enum: ["online", "phone", "walk_in"] })
      .notNull()
      .default("online"),
    estimatedTotalMinor: integer("estimated_total_minor").notNull().default(0),
    customerNotes: text("customer_notes"),
    internalNotes: text("internal_notes"),
    accessToken: text("access_token")
      .notNull()
      .$defaultFn(() => crypto.randomUUID().replace(/-/g, "")),
    reminderSentAt: timestamp("reminder_sent_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index("service_booking_scheduled_at_idx").on(table.scheduledAt),
    index("service_booking_status_idx").on(table.status),
    index("service_booking_customer_id_idx").on(table.customerId),
    index("service_booking_buyer_user_id_idx").on(table.buyerUserId),
  ],
);

export const serviceBookingItem = pgTable(
  "service_booking_item",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => serviceBooking.id, { onDelete: "cascade" }),
    serviceId: uuid("service_id").references(() => service.id, { onDelete: "set null" }),
    serviceName: text("service_name").notNull(),
    priceMinor: integer("price_minor").notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
  },
  (table) => [index("service_booking_item_booking_id_idx").on(table.bookingId)],
);

export const WORK_ORDER_STATUSES = [
  "open",
  "in_progress",
  "awaiting_parts",
  "completed",
  "invoiced",
  "cancelled",
] as const;

/** Job card: the actual work done on a vehicle (labour + parts). */
export const workOrder = pgTable(
  "work_order",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workOrderNumber: text("work_order_number").notNull().unique(),
    bookingId: uuid("booking_id").references(() => serviceBooking.id, { onDelete: "set null" }),
    customerId: uuid("customer_id").references(() => customer.id, { onDelete: "set null" }),
    customerName: text("customer_name").notNull(),
    vehicleDescription: text("vehicle_description").notNull(),
    mileageIn: integer("mileage_in"),
    technicianUserId: uuid("technician_user_id").references(() => appUser.id, { onDelete: "set null" }),
    status: text("status", { enum: WORK_ORDER_STATUSES }).notNull().default("open"),
    complaint: text("complaint"),
    diagnosis: text("diagnosis"),
    labourTotalMinor: integer("labour_total_minor").notNull().default(0),
    partsTotalMinor: integer("parts_total_minor").notNull().default(0),
    totalAmountMinor: integer("total_amount_minor").notNull().default(0),
    saleId: uuid("sale_id").references(() => sale.id, { onDelete: "set null" }),
    startedAt: timestamp("started_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index("work_order_status_idx").on(table.status),
    index("work_order_technician_idx").on(table.technicianUserId),
    index("work_order_customer_id_idx").on(table.customerId),
  ],
);

export const workOrderItem = pgTable(
  "work_order_item",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workOrderId: uuid("work_order_id")
      .notNull()
      .references(() => workOrder.id, { onDelete: "cascade" }),
    type: text("type", { enum: ["labour", "part"] }).notNull(),
    productId: uuid("product_id").references(() => product.id, { onDelete: "set null" }),
    serviceId: uuid("service_id").references(() => service.id, { onDelete: "set null" }),
    description: text("description").notNull(),
    quantity: integer("quantity").notNull().default(1),
    unitPriceMinor: integer("unit_price_minor").notNull(),
    subtotalMinor: integer("subtotal_minor").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("work_order_item_work_order_id_idx").on(table.workOrderId)],
);

export const serviceRelations = relations(service, () => ({}));

export const serviceBookingRelations = relations(serviceBooking, ({ one, many }) => ({
  customer: one(customer, { fields: [serviceBooking.customerId], references: [customer.id] }),
  buyer: one(appUser, { fields: [serviceBooking.buyerUserId], references: [appUser.id] }),
  items: many(serviceBookingItem),
}));

export const serviceBookingItemRelations = relations(serviceBookingItem, ({ one }) => ({
  booking: one(serviceBooking, { fields: [serviceBookingItem.bookingId], references: [serviceBooking.id] }),
  service: one(service, { fields: [serviceBookingItem.serviceId], references: [service.id] }),
}));

export const workOrderRelations = relations(workOrder, ({ one, many }) => ({
  booking: one(serviceBooking, { fields: [workOrder.bookingId], references: [serviceBooking.id] }),
  customer: one(customer, { fields: [workOrder.customerId], references: [customer.id] }),
  technician: one(appUser, { fields: [workOrder.technicianUserId], references: [appUser.id] }),
  sale: one(sale, { fields: [workOrder.saleId], references: [sale.id] }),
  items: many(workOrderItem),
}));

export const workOrderItemRelations = relations(workOrderItem, ({ one }) => ({
  workOrder: one(workOrder, { fields: [workOrderItem.workOrderId], references: [workOrder.id] }),
  product: one(product, { fields: [workOrderItem.productId], references: [product.id] }),
}));

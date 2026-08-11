import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  decimal,
} from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'

// Better Auth tables
export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name'),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  role: text('role').default('staff'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt'),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt'),
  scope: text('scope'),
  idToken: text('idToken'),
  password: text('password'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
  createdAt: timestamp('createdAt').defaultNow(),
  updatedAt: timestamp('updatedAt').defaultNow(),
})

// CRM tables
export const customers = pgTable('customers', {
  id: text('id').primaryKey(),
  restaurantId: text('restaurantId')
    .notNull()
    .references(() => restaurants.id, { onDelete: 'cascade' }),
  firstName: text('firstName').notNull(),
  lastName: text('lastName').notNull(),
  email: text('email'),
  phone: text('phone').notNull(),
  status: text('status').default('active'),
  lifetimeValue: decimal('lifetimeValue', { precision: 10, scale: 2 }).default(
    '0'
  ),
  totalVisits: integer('totalVisits').default(0),
  lastVisit: timestamp('lastVisit'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const customerInteractions = pgTable('customer_interactions', {
  id: text('id').primaryKey(),
  restaurantId: text('restaurantId')
    .notNull()
    .references(() => restaurants.id, { onDelete: 'cascade' }),
  customerId: text('customerId')
    .notNull()
    .references(() => customers.id, { onDelete: 'cascade' }),
  type: text('type').notNull(),
  notes: text('notes'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})

export const restaurantTables = pgTable('restaurant_tables', {
  id: text('id').primaryKey(),
  restaurantId: text('restaurantId')
    .notNull()
    .references(() => restaurants.id, { onDelete: 'cascade' }),
  tableNumber: integer('tableNumber').notNull(),
  capacity: integer('capacity').notNull(),
  status: text('status').default('available'),
  section: text('section'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const reservations = pgTable('reservations', {
  id: text('id').primaryKey(),
  restaurantId: text('restaurantId')
    .notNull()
    .references(() => restaurants.id, { onDelete: 'cascade' }),
  customerId: text('customerId')
    .notNull()
    .references(() => customers.id, { onDelete: 'cascade' }),
  tableId: text('tableId').references(() => restaurantTables.id),
  reservationDate: timestamp('reservationDate').notNull(),
  partySize: integer('partySize').notNull(),
  status: text('status').default('confirmed'),
  notes: text('notes'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const waitlist = pgTable('waitlist', {
  id: text('id').primaryKey(),
  restaurantId: text('restaurantId')
    .notNull()
    .references(() => restaurants.id, { onDelete: 'cascade' }),
  customerId: text('customerId')
    .notNull()
    .references(() => customers.id, { onDelete: 'cascade' }),
  partySize: integer('partySize').notNull(),
  status: text('status').default('waiting'),
  position: integer('position').notNull(),
  notes: text('notes'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

// Relations
export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
  restaurants: many(restaurants),
  staffAssignments: many(staffAssignments),
}))

export const customersRelations = relations(customers, ({ many, one }) => ({
  interactions: many(customerInteractions),
  reservations: many(reservations),
  waitlist: many(waitlist),
  restaurant: one(restaurants, {
    fields: [customers.restaurantId],
    references: [restaurants.id],
  }),
}))

export const reservationsRelations = relations(
  reservations,
  ({ one }) => ({
    customer: one(customers, {
      fields: [reservations.customerId],
      references: [customers.id],
    }),
    table: one(restaurantTables, {
      fields: [reservations.tableId],
      references: [restaurantTables.id],
    }),
    restaurant: one(restaurants, {
      fields: [reservations.restaurantId],
      references: [restaurants.id],
    }),
  })
)

export const waitlistRelations = relations(waitlist, ({ one }) => ({
  customer: one(customers, {
    fields: [waitlist.customerId],
    references: [customers.id],
  }),
  restaurant: one(restaurants, {
    fields: [waitlist.restaurantId],
    references: [restaurants.id],
  }),
}))

// Admin & Multi-location tables
export const restaurants = pgTable('restaurants', {
  id: text('id').primaryKey(),
  ownerId: text('ownerId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  address: text('address'),
  phone: text('phone'),
  email: text('email'),
  cuisineType: text('cuisineType'),
  timezone: text('timezone').default('UTC'),
  operatingHours: text('operatingHours'),
  maxCapacity: integer('maxCapacity'),
  taxRate: decimal('taxRate', { precision: 6, scale: 4 }).default('0.08875'),
  currency: text('currency').default('USD'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const staffAssignments = pgTable('staff_assignments', {
  id: text('id').primaryKey(),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  restaurantId: text('restaurantId')
    .notNull()
    .references(() => restaurants.id, { onDelete: 'cascade' }),
  role: text('role').notNull(),
  permissions: text('permissions'),
  isActive: boolean('isActive').default(true),
  assignedAt: timestamp('assignedAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const menuItems = pgTable('menu_items', {
  id: text('id').primaryKey(),
  restaurantId: text('restaurantId')
    .notNull()
    .references(() => restaurants.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  description: text('description'),
  category: text('category').notNull(),
  price: decimal('price', { precision: 10, scale: 2 }).notNull(),
  cost: decimal('cost', { precision: 10, scale: 2 }),
  prepTime: integer('prepTime'),
  isAvailable: boolean('isAvailable').default(true),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const orders = pgTable('orders', {
  id: text('id').primaryKey(),
  orderNumber: integer('orderNumber')
    .notNull()
    .generatedAlwaysAsIdentity(),
  restaurantId: text('restaurantId')
    .notNull()
    .references(() => restaurants.id, { onDelete: 'cascade' }),
  reservationId: text('reservationId').references(() => reservations.id),
  customerId: text('customerId').references(() => customers.id),
  tableId: text('tableId').references(() => restaurantTables.id),
  staffId: text('staffId').references(() => user.id),
  total: decimal('total', { precision: 10, scale: 2 }).notNull(),
  tax: decimal('tax', { precision: 10, scale: 2 }).default('0'),
  status: text('status').default('pending'),
  paymentStatus: text('paymentStatus').default('unpaid'),
  paymentMethod: text('paymentMethod'),
  paystackPaymentId: text('paystackPaymentId'),
  notes: text('notes'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const orderItems = pgTable('order_items', {
  id: text('id').primaryKey(),
  orderId: text('orderId')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  menuItemId: text('menuItemId')
    .notNull()
    .references(() => menuItems.id),
  quantity: integer('quantity').notNull(),
  price: decimal('price', { precision: 10, scale: 2 }).notNull(),
  status: text('status').default('pending'),
  specialInstructions: text('specialInstructions'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})

export const inventory = pgTable('inventory', {
  id: text('id').primaryKey(),
  restaurantId: text('restaurantId')
    .notNull()
    .references(() => restaurants.id, { onDelete: 'cascade' }),
  itemName: text('itemName').notNull(),
  category: text('category'),
  supplier: text('supplier'),
  quantity: decimal('quantity', { precision: 10, scale: 2 }).notNull(),
  unit: text('unit').notNull(),
  costPerUnit: decimal('costPerUnit', { precision: 10, scale: 2 }),
  reorderLevel: decimal('reorderLevel', { precision: 10, scale: 2 }),
  lastRestocked: timestamp('lastRestocked'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const analyticsEvents = pgTable('analytics_events', {
  id: text('id').primaryKey(),
  restaurantId: text('restaurantId')
    .notNull()
    .references(() => restaurants.id, { onDelete: 'cascade' }),
  eventType: text('eventType').notNull(),
  data: text('data'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})

// Relations
export const restaurantsRelations = relations(restaurants, ({ many, one }) => ({
  owner: one(user, {
    fields: [restaurants.ownerId],
    references: [user.id],
  }),
  staffAssignments: many(staffAssignments),
  menuItems: many(menuItems),
  orders: many(orders),
  inventory: many(inventory),
  analyticsEvents: many(analyticsEvents),
  customers: many(customers),
  tables: many(restaurantTables),
  reservations: many(reservations),
  waitlist: many(waitlist),
}))

export const staffAssignmentsRelations = relations(
  staffAssignments,
  ({ one }) => ({
    user: one(user, {
      fields: [staffAssignments.userId],
      references: [user.id],
    }),
    restaurant: one(restaurants, {
      fields: [staffAssignments.restaurantId],
      references: [restaurants.id],
    }),
  })
)

export const menuItemsRelations = relations(menuItems, ({ many, one }) => ({
  restaurant: one(restaurants, {
    fields: [menuItems.restaurantId],
    references: [restaurants.id],
  }),
  orderItems: many(orderItems),
}))

export const ordersRelations = relations(orders, ({ many, one }) => ({
  restaurant: one(restaurants, {
    fields: [orders.restaurantId],
    references: [restaurants.id],
  }),
  reservation: one(reservations, {
    fields: [orders.reservationId],
    references: [reservations.id],
  }),
  customer: one(customers, {
    fields: [orders.customerId],
    references: [customers.id],
  }),
  items: many(orderItems),
}))

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  menuItem: one(menuItems, {
    fields: [orderItems.menuItemId],
    references: [menuItems.id],
  }),
}))

export const inventoryRelations = relations(inventory, ({ one }) => ({
  restaurant: one(restaurants, {
    fields: [inventory.restaurantId],
    references: [restaurants.id],
  }),
}))

export const analyticsEventsRelations = relations(
  analyticsEvents,
  ({ one }) => ({
    restaurant: one(restaurants, {
      fields: [analyticsEvents.restaurantId],
      references: [restaurants.id],
    }),
  })
)

// ---------------------------------------------------------------------------
// Suppliers, waste tracking, feedback, role permissions, audit log
// ---------------------------------------------------------------------------
export const suppliers = pgTable('suppliers', {
  id: text('id').primaryKey(),
  restaurantId: text('restaurantId')
    .notNull()
    .references(() => restaurants.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  category: text('category'),
  contactName: text('contactName'),
  phone: text('phone'),
  email: text('email'),
  notes: text('notes'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const suppliersRelations = relations(suppliers, ({ one }) => ({
  restaurant: one(restaurants, {
    fields: [suppliers.restaurantId],
    references: [restaurants.id],
  }),
}))

export const wasteLogs = pgTable('waste_logs', {
  id: text('id').primaryKey(),
  restaurantId: text('restaurantId')
    .notNull()
    .references(() => restaurants.id, { onDelete: 'cascade' }),
  inventoryItemId: text('inventoryItemId').references(() => inventory.id),
  itemName: text('itemName').notNull(),
  quantity: text('quantity').notNull(),
  unit: text('unit'),
  reason: text('reason').notNull(),
  cost: decimal('cost', { precision: 10, scale: 2 }).default('0'),
  loggedByUserId: text('loggedByUserId').references(() => user.id),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})

export const wasteLogsRelations = relations(wasteLogs, ({ one }) => ({
  restaurant: one(restaurants, {
    fields: [wasteLogs.restaurantId],
    references: [restaurants.id],
  }),
  inventoryItem: one(inventory, {
    fields: [wasteLogs.inventoryItemId],
    references: [inventory.id],
  }),
  loggedBy: one(user, {
    fields: [wasteLogs.loggedByUserId],
    references: [user.id],
  }),
}))

export const feedbackEntries = pgTable('feedback_entries', {
  id: text('id').primaryKey(),
  restaurantId: text('restaurantId')
    .notNull()
    .references(() => restaurants.id, { onDelete: 'cascade' }),
  customerId: text('customerId').references(() => customers.id),
  orderId: text('orderId').references(() => orders.id),
  guestName: text('guestName'),
  rating: integer('rating').notNull(),
  comment: text('comment'),
  status: text('status').default('new'),
  loggedByUserId: text('loggedByUserId').references(() => user.id),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const feedbackEntriesRelations = relations(feedbackEntries, ({ one }) => ({
  restaurant: one(restaurants, {
    fields: [feedbackEntries.restaurantId],
    references: [restaurants.id],
  }),
  customer: one(customers, {
    fields: [feedbackEntries.customerId],
    references: [customers.id],
  }),
}))

// Per-restaurant, per-role permission toggles. Seeded with sensible defaults
// the first time a restaurant's roles page is opened; editable after that.
export const rolePermissions = pgTable('role_permissions', {
  id: text('id').primaryKey(),
  restaurantId: text('restaurantId')
    .notNull()
    .references(() => restaurants.id, { onDelete: 'cascade' }),
  role: text('role').notNull(), // 'admin' | 'manager' | 'staff'
  permissionKey: text('permissionKey').notNull(),
  allowed: boolean('allowed').notNull().default(false),
})

export const rolePermissionsRelations = relations(rolePermissions, ({ one }) => ({
  restaurant: one(restaurants, {
    fields: [rolePermissions.restaurantId],
    references: [restaurants.id],
  }),
}))

// Append-only log of sensitive actions (exports, deletions, permission
// changes) for compliance/accountability purposes.
export const auditLogs = pgTable('audit_logs', {
  id: text('id').primaryKey(),
  restaurantId: text('restaurantId')
    .notNull()
    .references(() => restaurants.id, { onDelete: 'cascade' }),
  actorUserId: text('actorUserId').references(() => user.id),
  action: text('action').notNull(),
  detail: text('detail'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  restaurant: one(restaurants, {
    fields: [auditLogs.restaurantId],
    references: [restaurants.id],
  }),
  actor: one(user, {
    fields: [auditLogs.actorUserId],
    references: [user.id],
  }),
}))

// ---------------------------------------------------------------------------
// Inferred row types, for use across server actions and components without
// re-declaring shapes by hand.
// ---------------------------------------------------------------------------
export type User = typeof user.$inferSelect
export type Customer = typeof customers.$inferSelect
export type CustomerInteraction = typeof customerInteractions.$inferSelect
export type RestaurantTable = typeof restaurantTables.$inferSelect
export type ReservationRow = typeof reservations.$inferSelect
export type WaitlistRow = typeof waitlist.$inferSelect
export type Restaurant = typeof restaurants.$inferSelect
export type StaffAssignment = typeof staffAssignments.$inferSelect
export type MenuItemRow = typeof menuItems.$inferSelect
export type OrderRow = typeof orders.$inferSelect
export type OrderItemRow = typeof orderItems.$inferSelect
export type InventoryRow = typeof inventory.$inferSelect
export type AnalyticsEvent = typeof analyticsEvents.$inferSelect
export type Supplier = typeof suppliers.$inferSelect
export type WasteLog = typeof wasteLogs.$inferSelect
export type FeedbackEntry = typeof feedbackEntries.$inferSelect
export type RolePermission = typeof rolePermissions.$inferSelect
export type AuditLog = typeof auditLogs.$inferSelect

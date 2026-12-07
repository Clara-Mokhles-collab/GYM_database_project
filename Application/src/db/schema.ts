import { relations } from 'drizzle-orm';
import {
  date,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  time,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';

// Auth mapping table required by Cloud SQL + Firebase Auth integration
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 1. members
export const members = pgTable('members', {
  member_id: serial('member_id').primaryKey(),
  name: varchar('name', { length: 120 }).notNull(),
  phone: varchar('phone', { length: 40 }).notNull(),
  email: varchar('email', { length: 160 }).notNull().unique(),
  date_of_birth: date('date_of_birth', { mode: 'string' }).notNull(),
  gender: varchar('gender', { length: 20 }).notNull(),
});

// 2. trainers
export const trainers = pgTable('trainers', {
  trainer_id: serial('trainer_id').primaryKey(),
  name: varchar('name', { length: 120 }).notNull(),
  phone: varchar('phone', { length: 40 }).notNull(),
  email: varchar('email', { length: 160 }).notNull().unique(),
  specialization: varchar('specialization', { length: 120 }).notNull(),
});

// 3. membership_plans
export const membershipPlans = pgTable('membership_plans', {
  plan_id: serial('plan_id').primaryKey(),
  plan_name: varchar('plan_name', { length: 120 }).notNull(),
  duration_months: integer('duration_months').notNull(),
  price: numeric('price', { precision: 10, scale: 2 }).notNull(),
});

// 4. subscriptions
export const subscriptions = pgTable('subscriptions', {
  subscription_id: serial('subscription_id').primaryKey(),
  member_id: integer('member_id')
    .notNull()
    .references(() => members.member_id, { onDelete: 'restrict' }),
  plan_id: integer('plan_id')
    .notNull()
    .references(() => membershipPlans.plan_id, { onDelete: 'restrict' }),
  start_date: date('start_date', { mode: 'string' }).notNull(),
  end_date: date('end_date', { mode: 'string' }).notNull(),
  status: varchar('status', { length: 30 }).notNull(),
});

// 5. payments
export const payments = pgTable('payments', {
  payment_id: serial('payment_id').primaryKey(),
  subscription_id: integer('subscription_id')
    .notNull()
    .references(() => subscriptions.subscription_id, { onDelete: 'restrict' }),
  amount: numeric('amount', { precision: 10, scale: 2 }).notNull(),
  payment_date: date('payment_date', { mode: 'string' }).notNull(),
  payment_method: varchar('payment_method', { length: 40 }).notNull(),
});

// 6. gym_sessions
export const gymSessions = pgTable('gym_sessions', {
  session_id: serial('session_id').primaryKey(),
  trainer_id: integer('trainer_id')
    .notNull()
    .references(() => trainers.trainer_id, { onDelete: 'restrict' }),
  session_date: date('session_date', { mode: 'string' }).notNull(),
  session_name: varchar('session_name', { length: 140 }).notNull(),
  start_time: time('start_time').notNull(),
  end_time: time('end_time').notNull(),
  capacity: integer('capacity').notNull(),
});

// 7. session_bookings
export const sessionBookings = pgTable('session_bookings', {
  booking_id: serial('booking_id').primaryKey(),
  member_id: integer('member_id')
    .notNull()
    .references(() => members.member_id, { onDelete: 'restrict' }),
  session_id: integer('session_id')
    .notNull()
    .references(() => gymSessions.session_id, { onDelete: 'restrict' }),
  attendance_status: varchar('attendance_status', { length: 30 }).notNull(),
  booking_date: date('booking_date', { mode: 'string' }).notNull(),
});

export const membersRelations = relations(members, ({ many }) => ({
  subscriptions: many(subscriptions),
  bookings: many(sessionBookings),
}));

export const trainersRelations = relations(trainers, ({ many }) => ({
  sessions: many(gymSessions),
}));

export const membershipPlansRelations = relations(membershipPlans, ({ many }) => ({
  subscriptions: many(subscriptions),
}));

export const subscriptionsRelations = relations(subscriptions, ({ one, many }) => ({
  member: one(members, {
    fields: [subscriptions.member_id],
    references: [members.member_id],
  }),
  plan: one(membershipPlans, {
    fields: [subscriptions.plan_id],
    references: [membershipPlans.plan_id],
  }),
  payments: many(payments),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  subscription: one(subscriptions, {
    fields: [payments.subscription_id],
    references: [subscriptions.subscription_id],
  }),
}));

export const gymSessionsRelations = relations(gymSessions, ({ one, many }) => ({
  trainer: one(trainers, {
    fields: [gymSessions.trainer_id],
    references: [trainers.trainer_id],
  }),
  bookings: many(sessionBookings),
}));

export const sessionBookingsRelations = relations(sessionBookings, ({ one }) => ({
  member: one(members, {
    fields: [sessionBookings.member_id],
    references: [members.member_id],
  }),
  session: one(gymSessions, {
    fields: [sessionBookings.session_id],
    references: [gymSessions.session_id],
  }),
}));

import { relations } from 'drizzle-orm';
import { integer, pgTable, serial, text, timestamp, boolean, jsonb } from 'drizzle-orm/pg-core';

// 1. Users Table (Password-based auth using bcrypt)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  name: text('name'),
  photoUrl: text('photo_url'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 2. Events Table
export const events = pgTable('events', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  coverImage: text('cover_image'),
  startDate: timestamp('start_date').notNull(),
  endDate: timestamp('end_date').notNull(),
  location: text('location').notNull(),
  isPrivate: boolean('is_private').default(false).notNull(),
  capacity: integer('capacity'), // null = unlimited
  approvalRequired: boolean('approval_required').default(false).notNull(),
  organizerId: integer('organizer_id').references(() => users.id).notNull(),
  themeColor: text('theme_color').default('#3b82f6').notNull(), // hex color code
  createdAt: timestamp('created_at').defaultNow(),
});

// 3. Registrations (RSVPs) Table
export const registrations = pgTable('registrations', {
  id: serial('id').primaryKey(),
  eventId: integer('event_id')
    .references(() => events.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
  guestName: text('guest_name').notNull(),
  guestEmail: text('guest_email').notNull(),
  status: text('status').default('approved').notNull(), // 'approved', 'pending', 'waitlisted', 'rejected'
  ticketType: text('ticket_type').default('free').notNull(), // 'free', 'paid'
  customAnswers: jsonb('custom_answers'), // Custom Q&A key-value map
  referralCode: text('referral_code'), // tracks who referred them
  createdAt: timestamp('created_at').defaultNow(),
});

// 4. Calendars Table
export const calendars = pgTable('calendars', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  isPrivate: boolean('is_private').default(false).notNull(),
  ownerId: integer('owner_id').references(() => users.id).notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 5. Calendar Events Table (Many-to-Many map)
export const calendarEvents = pgTable('calendar_events', {
  id: serial('id').primaryKey(),
  calendarId: integer('calendar_id')
    .references(() => calendars.id, { onDelete: 'cascade' })
    .notNull(),
  eventId: integer('event_id')
    .references(() => events.id, { onDelete: 'cascade' })
    .notNull(),
});

// 6. Messages (Event Live Chat) Table
export const messages = pgTable('messages', {
  id: serial('id').primaryKey(),
  eventId: integer('event_id')
    .references(() => events.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  message: text('message').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 7. Referrals Tracker Table
export const referrals = pgTable('referrals', {
  id: serial('id').primaryKey(),
  eventId: integer('event_id')
    .references(() => events.id, { onDelete: 'cascade' })
    .notNull(),
  referrerId: integer('referrer_id').references(() => users.id).notNull(),
  refereeId: integer('referee_id').references(() => users.id).notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// -- Relations definitions --

export const usersRelations = relations(users, ({ many }) => ({
  events: many(events),
  registrations: many(registrations),
  calendars: many(calendars),
  messages: many(messages),
}));

export const eventsRelations = relations(events, ({ one, many }) => ({
  organizer: one(users, {
    fields: [events.organizerId],
    references: [users.id],
  }),
  registrations: many(registrations),
  calendarEvents: many(calendarEvents),
  messages: many(messages),
  referrals: many(referrals),
}));

export const registrationsRelations = relations(registrations, ({ one }) => ({
  event: one(events, {
    fields: [registrations.eventId],
    references: [events.id],
  }),
  user: one(users, {
    fields: [registrations.userId],
    references: [users.id],
  }),
}));

export const calendarsRelations = relations(calendars, ({ one, many }) => ({
  owner: one(users, {
    fields: [calendars.ownerId],
    references: [users.id],
  }),
  calendarEvents: many(calendarEvents),
}));

export const calendarEventsRelations = relations(calendarEvents, ({ one }) => ({
  calendar: one(calendars, {
    fields: [calendarEvents.calendarId],
    references: [calendars.id],
  }),
  event: one(events, {
    fields: [calendarEvents.eventId],
    references: [events.id],
  }),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  event: one(events, {
    fields: [messages.eventId],
    references: [events.id],
  }),
  user: one(users, {
    fields: [messages.userId],
    references: [users.id],
  }),
}));

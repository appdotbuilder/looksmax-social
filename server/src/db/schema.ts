import { serial, text, pgTable, timestamp, integer, boolean, pgEnum, varchar } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums for activity and routine types
export const activityTypeEnum = pgEnum('activity_type', ['workout', 'skincare', 'diet', 'other']);
export const routineTypeEnum = pgEnum('routine_type', ['skincare', 'workout', 'diet', 'lifestyle']);

// Users table
export const usersTable = pgTable('users', {
  id: serial('id').primaryKey(),
  username: varchar('username', { length: 30 }).notNull().unique(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  profile_picture_url: text('profile_picture_url'),
  bio: text('bio'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Posts table
export const postsTable = pgTable('posts', {
  id: serial('id').primaryKey(),
  user_id: integer('user_id').references(() => usersTable.id).notNull(),
  content: text('content').notNull(),
  image_urls: text('image_urls'), // JSON array stored as text
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Comments table
export const commentsTable = pgTable('comments', {
  id: serial('id').primaryKey(),
  post_id: integer('post_id').references(() => postsTable.id).notNull(),
  user_id: integer('user_id').references(() => usersTable.id).notNull(),
  content: text('content').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Likes table
export const likesTable = pgTable('likes', {
  id: serial('id').primaryKey(),
  post_id: integer('post_id').references(() => postsTable.id).notNull(),
  user_id: integer('user_id').references(() => usersTable.id).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Follows table
export const followsTable = pgTable('follows', {
  id: serial('id').primaryKey(),
  follower_id: integer('follower_id').references(() => usersTable.id).notNull(),
  following_id: integer('following_id').references(() => usersTable.id).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Transformations table for before/after photos
export const transformationsTable = pgTable('transformations', {
  id: serial('id').primaryKey(),
  user_id: integer('user_id').references(() => usersTable.id).notNull(),
  title: varchar('title', { length: 200 }).notNull(),
  description: text('description'),
  before_image_url: text('before_image_url').notNull(),
  after_image_url: text('after_image_url').notNull(),
  transformation_date: timestamp('transformation_date'),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Progress logs table for tracking activities
export const progressLogsTable = pgTable('progress_logs', {
  id: serial('id').primaryKey(),
  user_id: integer('user_id').references(() => usersTable.id).notNull(),
  activity_type: activityTypeEnum('activity_type').notNull(),
  title: varchar('title', { length: 200 }).notNull(),
  description: text('description'),
  notes: text('notes'),
  created_at: timestamp('created_at').defaultNow().notNull(),
});

// Routines table for sharing routines
export const routinesTable = pgTable('routines', {
  id: serial('id').primaryKey(),
  user_id: integer('user_id').references(() => usersTable.id).notNull(),
  routine_type: routineTypeEnum('routine_type').notNull(),
  title: varchar('title', { length: 200 }).notNull(),
  description: text('description'),
  steps: text('steps').notNull(), // JSON array stored as text
  tags: text('tags'), // JSON array stored as text
  is_public: boolean('is_public').default(true).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(usersTable, ({ many }) => ({
  posts: many(postsTable),
  comments: many(commentsTable),
  likes: many(likesTable),
  followers: many(followsTable, { relationName: 'followers' }),
  following: many(followsTable, { relationName: 'following' }),
  transformations: many(transformationsTable),
  progressLogs: many(progressLogsTable),
  routines: many(routinesTable),
}));

export const postsRelations = relations(postsTable, ({ one, many }) => ({
  user: one(usersTable, {
    fields: [postsTable.user_id],
    references: [usersTable.id],
  }),
  comments: many(commentsTable),
  likes: many(likesTable),
}));

export const commentsRelations = relations(commentsTable, ({ one }) => ({
  post: one(postsTable, {
    fields: [commentsTable.post_id],
    references: [postsTable.id],
  }),
  user: one(usersTable, {
    fields: [commentsTable.user_id],
    references: [usersTable.id],
  }),
}));

export const likesRelations = relations(likesTable, ({ one }) => ({
  post: one(postsTable, {
    fields: [likesTable.post_id],
    references: [postsTable.id],
  }),
  user: one(usersTable, {
    fields: [likesTable.user_id],
    references: [usersTable.id],
  }),
}));

export const followsRelations = relations(followsTable, ({ one }) => ({
  follower: one(usersTable, {
    fields: [followsTable.follower_id],
    references: [usersTable.id],
    relationName: 'followers',
  }),
  following: one(usersTable, {
    fields: [followsTable.following_id],
    references: [usersTable.id],
    relationName: 'following',
  }),
}));

export const transformationsRelations = relations(transformationsTable, ({ one }) => ({
  user: one(usersTable, {
    fields: [transformationsTable.user_id],
    references: [usersTable.id],
  }),
}));

export const progressLogsRelations = relations(progressLogsTable, ({ one }) => ({
  user: one(usersTable, {
    fields: [progressLogsTable.user_id],
    references: [usersTable.id],
  }),
}));

export const routinesRelations = relations(routinesTable, ({ one }) => ({
  user: one(usersTable, {
    fields: [routinesTable.user_id],
    references: [usersTable.id],
  }),
}));

// TypeScript types for the table schemas
export type User = typeof usersTable.$inferSelect;
export type NewUser = typeof usersTable.$inferInsert;

export type Post = typeof postsTable.$inferSelect;
export type NewPost = typeof postsTable.$inferInsert;

export type Comment = typeof commentsTable.$inferSelect;
export type NewComment = typeof commentsTable.$inferInsert;

export type Like = typeof likesTable.$inferSelect;
export type NewLike = typeof likesTable.$inferInsert;

export type Follow = typeof followsTable.$inferSelect;
export type NewFollow = typeof followsTable.$inferInsert;

export type Transformation = typeof transformationsTable.$inferSelect;
export type NewTransformation = typeof transformationsTable.$inferInsert;

export type ProgressLog = typeof progressLogsTable.$inferSelect;
export type NewProgressLog = typeof progressLogsTable.$inferInsert;

export type Routine = typeof routinesTable.$inferSelect;
export type NewRoutine = typeof routinesTable.$inferInsert;

// Export all tables for relation queries
export const tables = {
  users: usersTable,
  posts: postsTable,
  comments: commentsTable,
  likes: likesTable,
  follows: followsTable,
  transformations: transformationsTable,
  progressLogs: progressLogsTable,
  routines: routinesTable,
};
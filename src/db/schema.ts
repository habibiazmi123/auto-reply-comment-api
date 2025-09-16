import { pgTable, serial, varchar, text, timestamp, boolean, uuid, jsonb, integer } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { uniqueIndex } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(),
  name: varchar("name", { length: 255 }),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const accounts = pgTable("accounts", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .references(() => users.id)
    .notNull(),
  provider: varchar("provider", { length: 50 }).notNull(), // 'instagram' | 'youtube'
  externalId: varchar("external_id", { length: 255 }).notNull(),
  username: varchar("username", { length: 255 }),
  accessToken: text("access_token").notNull(),
  refreshToken: text("refresh_token"),
  tokenExpiresAt: timestamp("token_expires_at"),
  metadata: jsonb("metadata"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const contents = pgTable("contents", {
  id: uuid("id").defaultRandom().primaryKey(),
  accountId: uuid("account_id")
    .references(() => accounts.id)
    .notNull(),
  externalId: varchar("external_id", { length: 255 }).notNull(),
  type: varchar("type", { length: 50 }).notNull(), // 'post' | 'video'
  title: varchar("title", { length: 500 }),
  description: text("description"),
  url: varchar("url", { length: 500 }),
  thumbnailUrl: varchar("thumbnail_url", { length: 500 }),
  metadata: jsonb("metadata"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  accountVideoUnique: uniqueIndex("contents_account_externalid_unique").on(
    table.accountId,
    table.externalId
  )
}));

export const templates = pgTable("templates", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .references(() => users.id)
    .notNull(),
  contentId: uuid("content_id").references(() => contents.id),
  name: varchar("name", { length: 255 }).notNull(),
  templateText: text("template_text").notNull(),
  variables: jsonb("variables"), // For template variables like {username}, {content_title}
  isDefault: boolean("is_default").default(false),
  isActive: boolean("is_active").default(true),
  delayMinutes: integer("delay_minutes").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const comments = pgTable("comments", {
  id: uuid("id").defaultRandom().primaryKey(),
  contentId: uuid("content_id")
    .references(() => contents.id)
    .notNull(),
  externalCommentId: varchar("external_comment_id", { length: 255 }).notNull(),
  commenterName: varchar("commenter_name", { length: 255 }),
  commenterExternalId: varchar("commenter_external_id", { length: 255 }),
  text: text("text").notNull(),
  isReplied: boolean("is_replied").default(false),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const replies = pgTable("replies", {
  id: uuid("id").defaultRandom().primaryKey(),
  commentId: uuid("comment_id")
    .references(() => comments.id)
    .notNull(),
  templateId: uuid("template_id").references(() => templates.id),
  replyText: text("reply_text").notNull(),
  status: varchar("status", { length: 50 }).default("pending"), // 'pending' | 'sent' | 'failed'
  externalReplyId: varchar("external_reply_id", { length: 255 }),
  errorMessage: text("error_message"),
  scheduledAt: timestamp("scheduled_at"),
  sentAt: timestamp("sent_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  accounts: many(accounts),
  templates: many(templates),
}));

export const accountsRelations = relations(accounts, ({ one, many }) => ({
  user: one(users, { fields: [accounts.userId], references: [users.id] }),
  contents: many(contents),
}));

export const contentsRelations = relations(contents, ({ one, many }) => ({
  account: one(accounts, { fields: [contents.accountId], references: [accounts.id] }),
  templates: many(templates),
  comments: many(comments),
}));

export const templatesRelations = relations(templates, ({ one }) => ({
  user: one(users, { fields: [templates.userId], references: [users.id] }),
  content: one(contents, { fields: [templates.contentId], references: [contents.id] }),
}));

export const commentsRelations = relations(comments, ({ one, many }) => ({
  content: one(contents, { fields: [comments.contentId], references: [contents.id] }),
  replies: many(replies),
}));

export const repliesRelations = relations(replies, ({ one }) => ({
  comment: one(comments, { fields: [replies.commentId], references: [comments.id] }),
  template: one(templates, { fields: [replies.templateId], references: [templates.id] }),
}));

import { createInsertSchema } from "drizzle-zod";
import { relations } from "drizzle-orm";
import { index, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { z } from "zod/v4";
import { users } from "./users";

export const forumPosts = pgTable(
  "forum_posts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    boardSlug: varchar("board_slug", { length: 40 }).notNull(),
    ownerUserId: text("owner_user_id")
      .notNull()
      .references(() => users.clerkUserId),
    title: varchar("title", { length: 200 }).notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("forum_posts_created_at_idx").on(table.createdAt),
    index("forum_posts_board_created_at_idx").on(table.boardSlug, table.createdAt),
    index("forum_posts_owner_created_at_idx").on(table.ownerUserId, table.createdAt),
  ],
);

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    forumPostId: uuid("forum_post_id")
      .notNull()
      .references(() => forumPosts.id, { onDelete: "cascade" }),
    ownerUserId: text("owner_user_id")
      .notNull()
      .references(() => users.clerkUserId),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("messages_created_at_idx").on(table.createdAt),
    index("messages_owner_created_at_idx").on(table.ownerUserId, table.createdAt),
    index("messages_post_created_at_idx").on(table.forumPostId, table.createdAt),
  ],
);

export const forumPostsRelations = relations(forumPosts, ({ many, one }) => ({
  owner: one(users, { fields: [forumPosts.ownerUserId], references: [users.clerkUserId] }),
  messages: many(messages),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  post: one(forumPosts, {
    fields: [messages.forumPostId],
    references: [forumPosts.id],
  }),
  owner: one(users, { fields: [messages.ownerUserId], references: [users.clerkUserId] }),
}));

export const insertForumPostSchema = createInsertSchema(forumPosts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertForumPost = z.infer<typeof insertForumPostSchema>;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type ForumPost = typeof forumPosts.$inferSelect;
export type Message = typeof messages.$inferSelect;

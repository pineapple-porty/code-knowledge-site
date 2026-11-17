import { createInsertSchema } from "drizzle-zod";
import { pgTable, text, timestamp, unique, varchar } from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export const users = pgTable("users", {
  clerkUserId: text("clerk_user_id").primaryKey(),
  username: varchar("username", { length: 40 }),
  displayName: varchar("display_name", { length: 100 }).notNull(),
  profileImageUrl: text("profile_image_url"),
  description: text("description"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [unique("users_username_key").on(table.username)]);

export const insertUserSchema = createInsertSchema(users).omit({
  createdAt: true,
  updatedAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

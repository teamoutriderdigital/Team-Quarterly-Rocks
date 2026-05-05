import {
  boolean,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── Rocks ────────────────────────────────────────────────────────────────────

export const rocks = mysqlTable("rocks", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  owner: mysqlEnum("owner", ["Jack", "Darko", "Daniel"]).notNull(),
  quarter: mysqlEnum("quarter", ["Q1 2026", "Q2 2026", "Q3 2026", "Q4 2026"]).notNull().default("Q1 2026"),
  smartObjective: text("smartObjective"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  deadline: timestamp("deadline").notNull(),
  status: mysqlEnum("status", ["Not Started", "In Progress", "At Risk", "Completed"]).notNull().default("Not Started"),
  // Manual override progress (0-100). If null, auto-calculated from subtasks.
  manualProgress: int("manualProgress"),
  notes: text("notes"),
  archived: boolean("archived").default(false).notNull(),
  // "Discussed in L10" flag for at-risk view
  discussedInL10: boolean("discussedInL10").default(false).notNull(),
  // Comma-separated tags e.g. "sales,pipeline,company-rock"
  tags: varchar("tags", { length: 500 }),
  // Rock type: individual or company-wide
  rockType: mysqlEnum("rockType", ["individual", "company"]).notNull().default("individual"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Rock = typeof rocks.$inferSelect;
export type InsertRock = typeof rocks.$inferInsert;

// ─── Subtasks ─────────────────────────────────────────────────────────────────

export const subtasks = mysqlTable("subtasks", {
  id: int("id").autoincrement().primaryKey(),
  rockId: int("rockId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  owner: mysqlEnum("owner", ["Jack", "Darko", "Daniel"]),
  dueDate: timestamp("dueDate"),
  completed: boolean("completed").default(false).notNull(),
  notes: text("notes"),
  sortOrder: int("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Subtask = typeof subtasks.$inferSelect;
export type InsertSubtask = typeof subtasks.$inferInsert;

// ─── Milestones ───────────────────────────────────────────────────────────────

export const milestones = mysqlTable("milestones", {
  id: int("id").autoincrement().primaryKey(),
  rockId: int("rockId").notNull(),
  description: varchar("description", { length: 255 }).notNull(),
  targetDate: timestamp("targetDate").notNull(),
  status: mysqlEnum("status", ["Not Started", "In Progress", "Complete", "Missed"]).notNull().default("Not Started"),
  achievementNotes: text("achievementNotes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Milestone = typeof milestones.$inferSelect;
export type InsertMilestone = typeof milestones.$inferInsert;

// ─── Comments ─────────────────────────────────────────────────────────────────

export const comments = mysqlTable("comments", {
  id: int("id").autoincrement().primaryKey(),
  rockId: int("rockId").notNull(),
  authorName: varchar("authorName", { length: 100 }).notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Comment = typeof comments.$inferSelect;
export type InsertComment = typeof comments.$inferInsert;

// ─── App Settings ─────────────────────────────────────────────────────────────

export const appSettings = mysqlTable("app_settings", {
  key: varchar("key", { length: 100 }).primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AppSetting = typeof appSettings.$inferSelect;

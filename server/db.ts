import { and, asc, desc, eq, isNull, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { comments, milestones, rocks, subtasks, users, type InsertComment, type InsertMilestone, type InsertRock, type InsertSubtask, type InsertUser } from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ─── Users ────────────────────────────────────────────────────────────────────

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};

  const textFields = ["name", "email", "loginMethod"] as const;
  for (const field of textFields) {
    const value = user[field];
    if (value === undefined) continue;
    const normalized = value ?? null;
    values[field] = normalized;
    updateSet[field] = normalized;
  }
  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();

  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

// ─── Rocks ────────────────────────────────────────────────────────────────────

export async function getRocks(quarter?: string, owner?: string, archived = false) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [eq(rocks.archived, archived)];
  if (quarter) conditions.push(eq(rocks.quarter, quarter as "Q1 2026" | "Q2 2026" | "Q3 2026" | "Q4 2026"));
  if (owner) conditions.push(eq(rocks.owner, owner as "Jack" | "Darko" | "Daniel"));
  return db.select().from(rocks).where(and(...conditions)).orderBy(asc(rocks.owner), asc(rocks.createdAt));
}

export async function getRockById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(rocks).where(eq(rocks.id, id)).limit(1);
  return result[0];
}

export async function createRock(data: InsertRock) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(rocks).values(data);
  return result[0];
}

export async function updateRock(id: number, data: Partial<InsertRock>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(rocks).set(data).where(eq(rocks.id, id));
}

export async function deleteRock(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(rocks).where(eq(rocks.id, id));
}

// ─── Subtasks ─────────────────────────────────────────────────────────────────

export async function getSubtasksByRock(rockId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(subtasks).where(eq(subtasks.rockId, rockId)).orderBy(asc(subtasks.sortOrder), asc(subtasks.createdAt));
}

export async function getSubtasksByRocks(rockIds: number[]) {
  const db = await getDb();
  if (!db || rockIds.length === 0) return [];
  return db.select().from(subtasks).where(sql`${subtasks.rockId} IN (${sql.join(rockIds.map(id => sql`${id}`), sql`, `)})`).orderBy(asc(subtasks.sortOrder));
}

export async function createSubtask(data: InsertSubtask) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(subtasks).values(data);
}

export async function toggleSubtask(id: number, completed: boolean) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(subtasks).set({ completed }).where(eq(subtasks.id, id));
}

export async function updateSubtask(id: number, data: Partial<InsertSubtask>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(subtasks).set(data).where(eq(subtasks.id, id));
}

export async function deleteSubtask(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(subtasks).where(eq(subtasks.id, id));
}

// ─── Milestones ───────────────────────────────────────────────────────────────

export async function getMilestonesByRock(rockId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(milestones).where(eq(milestones.rockId, rockId)).orderBy(asc(milestones.targetDate));
}

export async function getMilestonesByRocks(rockIds: number[]) {
  const db = await getDb();
  if (!db || rockIds.length === 0) return [];
  return db.select().from(milestones).where(sql`${milestones.rockId} IN (${sql.join(rockIds.map(id => sql`${id}`), sql`, `)})`).orderBy(asc(milestones.targetDate));
}

export async function createMilestone(data: InsertMilestone) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(milestones).values(data);
}

export async function updateMilestone(id: number, data: Partial<InsertMilestone>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(milestones).set(data).where(eq(milestones.id, id));
}

export async function deleteMilestone(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(milestones).where(eq(milestones.id, id));
}

// ─── Comments ─────────────────────────────────────────────────────────────────

export async function getCommentsByRock(rockId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(comments).where(eq(comments.rockId, rockId)).orderBy(desc(comments.createdAt));
}

export async function createComment(data: InsertComment) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(comments).values(data);
}

// ─── Progress Calculation ─────────────────────────────────────────────────────

export function calcRockProgress(rock: { manualProgress: number | null }, subtaskList: { completed: boolean }[]): number {
  if (subtaskList.length === 0) {
    return rock.manualProgress ?? 0;
  }
  const completed = subtaskList.filter(s => s.completed).length;
  return Math.round((completed / subtaskList.length) * 100);
}

// ─── Seed Data ────────────────────────────────────────────────────────────────

export async function seedDatabase() {
  const db = await getDb();
  if (!db) return;

  // Check if already seeded
  const existing = await db.select().from(rocks).limit(1);
  if (existing.length > 0) return;

  const q1Deadline = new Date("2026-03-31T23:59:59Z");

  // ── Rock 1: Daniel – Build Freelancer Team ──────────────────────────────────
  await db.insert(rocks).values({
    title: "Build Production-Ready Freelancer Team (15+ Vetted)",
    owner: "Daniel",
    quarter: "Q1 2026",
    smartObjective: "Recruit, vet, and approve 15 freelancers (8 general SEO writers, 3 niche specialists, 2 technical writers, 1 link builder, 1 designer) with 4-5 star ratings by March 31, 2026. Deliver 30 pieces through freelancer network in Q1 with <5% client complaint rate.",
    createdAt: new Date("2026-01-01"),
    deadline: q1Deadline,
    status: "In Progress",
    manualProgress: null,
    notes: "Applications pipeline is open. Screening process underway.",
  });
  const rock1 = (await db.select().from(rocks).orderBy(desc(rocks.id)).limit(1))[0]!;
  await db.insert(subtasks).values([
    { rockId: rock1.id, name: "Source 50+ freelancer applications", dueDate: new Date("2026-01-15"), completed: true, sortOrder: 1 },
    { rockId: rock1.id, name: "Screen and shortlist 25 candidates", dueDate: new Date("2026-01-31"), completed: false, sortOrder: 2 },
    { rockId: rock1.id, name: "Send test projects to 20 candidates", dueDate: new Date("2026-02-15"), completed: false, sortOrder: 3 },
    { rockId: rock1.id, name: "Approve final 15 freelancers", dueDate: new Date("2026-02-28"), completed: false, sortOrder: 4 },
    { rockId: rock1.id, name: "Deliver 30 live projects through network", dueDate: new Date("2026-03-31"), completed: false, sortOrder: 5 },
  ]);
  await db.insert(milestones).values([
    { rockId: rock1.id, description: "50 applications received", targetDate: new Date("2026-01-15"), status: "Complete", achievementNotes: "Received 58 applications via LinkedIn and referrals." },
    { rockId: rock1.id, description: "25 candidates shortlisted", targetDate: new Date("2026-01-31"), status: "In Progress" },
    { rockId: rock1.id, description: "15 freelancers approved", targetDate: new Date("2026-02-28"), status: "Not Started" },
    { rockId: rock1.id, description: "30 pieces delivered", targetDate: new Date("2026-03-31"), status: "Not Started" },
  ]);

  // ── Rock 2: Daniel – Zero Client Cancellations ──────────────────────────────
  await db.insert(rocks).values({
    title: "Zero Client Cancellations in Q1",
    owner: "Daniel",
    quarter: "Q1 2026",
    smartObjective: "Achieve zero client cancellations in Q1 2026 while maintaining all clients at 8+ satisfaction scores through automated Looker dashboards, 100% on-time weekly emails (12 consecutive weeks), and monthly surveys with >70% response rate by March 31, 2026.",
    createdAt: new Date("2026-01-01"),
    deadline: q1Deadline,
    status: "In Progress",
    manualProgress: null,
    notes: "Dashboard setup in progress. First weekly email sent on time.",
  });
  const rock2 = (await db.select().from(rocks).orderBy(desc(rocks.id)).limit(1))[0]!;
  await db.insert(subtasks).values([
    { rockId: rock2.id, name: "Looker dashboards live for all 8+ clients", dueDate: new Date("2026-01-31"), completed: false, sortOrder: 1 },
    { rockId: rock2.id, name: "Weekly emails sent on-time for 12 weeks", dueDate: new Date("2026-03-31"), completed: false, sortOrder: 2 },
    { rockId: rock2.id, name: "Monthly surveys deployed with >70% response", dueDate: new Date("2026-03-31"), completed: false, sortOrder: 3 },
    { rockId: rock2.id, name: "All clients scoring 8+ by end of Q1", dueDate: new Date("2026-03-31"), completed: false, sortOrder: 4 },
    { rockId: rock2.id, name: "Zero cancellation notices received", dueDate: new Date("2026-03-31"), completed: false, sortOrder: 5 },
  ]);
  await db.insert(milestones).values([
    { rockId: rock2.id, description: "All Looker dashboards live", targetDate: new Date("2026-01-31"), status: "In Progress" },
    { rockId: rock2.id, description: "8 weeks of on-time emails", targetDate: new Date("2026-02-28"), status: "Not Started" },
    { rockId: rock2.id, description: "Zero cancellations achieved", targetDate: new Date("2026-03-31"), status: "Not Started" },
  ]);

  // ── Rock 3: Daniel – Free 20 Hours/Week for Jack ────────────────────────────
  await db.insert(rocks).values({
    title: "Free 20 Hours/Week of Jack's Time for Sales",
    owner: "Daniel",
    quarter: "Q1 2026",
    smartObjective: "Free 20 hours per week of Jack's time by implementing Darko→Daniel→Client workflow (no Jack review on routine work), Jack's calendar limited to max 2 internal meetings/day with mornings blocked for sales, and Daniel handling 100% of client questions <24hr turnaround. Jack's HubSpot tracking shows 15+ hrs/week on sales activities by March 31, 2026.",
    createdAt: new Date("2026-01-01"),
    deadline: q1Deadline,
    status: "In Progress",
    manualProgress: null,
    notes: "Workflow mapping complete. Calendar rules being set up.",
  });
  const rock3 = (await db.select().from(rocks).orderBy(desc(rocks.id)).limit(1))[0]!;
  await db.insert(subtasks).values([
    { rockId: rock3.id, name: "Implement new workflow (no Jack routine review)", dueDate: new Date("2026-01-15"), completed: false, sortOrder: 1 },
    { rockId: rock3.id, name: "Set up Jack's calendar blocking rules", dueDate: new Date("2026-01-15"), completed: false, sortOrder: 2 },
    { rockId: rock3.id, name: "Daniel handles all client questions protocol", dueDate: new Date("2026-01-31"), completed: false, sortOrder: 3 },
    { rockId: rock3.id, name: "Track Jack's time weekly in HubSpot", dueDate: new Date("2026-03-31"), completed: false, sortOrder: 4 },
    { rockId: rock3.id, name: "Achieve 15+ hrs/week sales activities", dueDate: new Date("2026-03-31"), completed: false, sortOrder: 5 },
  ]);
  await db.insert(milestones).values([
    { rockId: rock3.id, description: "New workflow implemented", targetDate: new Date("2026-01-15"), status: "Not Started" },
    { rockId: rock3.id, description: "Jack averaging 12+ hrs sales", targetDate: new Date("2026-02-15"), status: "Not Started" },
    { rockId: rock3.id, description: "Jack consistently 15+ hrs sales", targetDate: new Date("2026-03-31"), status: "Not Started" },
  ]);

  // ── Rock 4: Jack – Operate as $10K Work CEO ─────────────────────────────────
  await db.insert(rocks).values({
    title: "Operate as $10K Work CEO",
    owner: "Jack",
    quarter: "Q1 2026",
    smartObjective: "By end of Q1 2026, 70-80% of work time is spent on $10K activities (selling, partnerships, closing). Track time weekly in 3 buckets: $10K work, $1K work, $100 work. At least 6 of the last 8 weeks show majority of time in $1K/$10K bucket. Explicitly stop doing: QA, delivery, tool fiddling, side-quest building.",
    createdAt: new Date("2026-01-01"),
    deadline: q1Deadline,
    status: "In Progress",
    manualProgress: null,
    notes: "Time tracking system being set up. Delegation in progress.",
  });
  const rock4 = (await db.select().from(rocks).orderBy(desc(rocks.id)).limit(1))[0]!;
  await db.insert(subtasks).values([
    { rockId: rock4.id, name: "Set up time tracking system (3 buckets)", dueDate: new Date("2026-01-15"), completed: false, sortOrder: 1 },
    { rockId: rock4.id, name: "Delegate QA to Daniel", dueDate: new Date("2026-01-15"), completed: false, sortOrder: 2 },
    { rockId: rock4.id, name: "Delegate delivery tracking to Daniel", dueDate: new Date("2026-01-15"), completed: false, sortOrder: 3 },
    { rockId: rock4.id, name: "6 of 8 weeks majority in $1K/$10K", dueDate: new Date("2026-03-31"), completed: false, sortOrder: 4 },
  ]);
  await db.insert(milestones).values([
    { rockId: rock4.id, description: "Tracking system live", targetDate: new Date("2026-01-15"), status: "Not Started" },
    { rockId: rock4.id, description: "4 of 8 weeks achieving target", targetDate: new Date("2026-02-28"), status: "Not Started" },
    { rockId: rock4.id, description: "6 of 8 weeks achieving target", targetDate: new Date("2026-03-31"), status: "Not Started" },
  ]);

  // ── Rock 5: Jack – Personal Selling Engine ──────────────────────────────────
  await db.insert(rocks).values({
    title: "Personal Selling Engine Installed",
    owner: "Jack",
    quarter: "Q1 2026",
    smartObjective: "Run a simple, repeatable selling cadence every week with minimum 5-8 sales conversations per week consistently. Can articulate who I sell to, what problem I solve, and how the conversation flows by March 31, 2026.",
    createdAt: new Date("2026-01-01"),
    deadline: q1Deadline,
    status: "Not Started",
    manualProgress: null,
    notes: "",
  });
  const rock5 = (await db.select().from(rocks).orderBy(desc(rocks.id)).limit(1))[0]!;
  await db.insert(subtasks).values([
    { rockId: rock5.id, name: "Define weekly selling rhythm", dueDate: new Date("2026-01-15"), completed: false, sortOrder: 1 },
    { rockId: rock5.id, name: "Achieve 5-8 conversations/week for 4 weeks", dueDate: new Date("2026-02-15"), completed: false, sortOrder: 2 },
    { rockId: rock5.id, name: "Achieve 5-8 conversations/week for 8 weeks", dueDate: new Date("2026-03-15"), completed: false, sortOrder: 3 },
    { rockId: rock5.id, name: "Document who/what/how", dueDate: new Date("2026-03-31"), completed: false, sortOrder: 4 },
  ]);
  await db.insert(milestones).values([
    { rockId: rock5.id, description: "First 4 weeks consistent", targetDate: new Date("2026-01-31"), status: "Not Started" },
    { rockId: rock5.id, description: "8 weeks consistent", targetDate: new Date("2026-02-28"), status: "Not Started" },
    { rockId: rock5.id, description: "Fully installed system", targetDate: new Date("2026-03-31"), status: "Not Started" },
  ]);

  // ── Rock 6: Jack – Founder Offload Complete ─────────────────────────────────
  await db.insert(rocks).values({
    title: "Founder Offload Complete",
    owner: "Jack",
    quarter: "Q1 2026",
    smartObjective: "80% of work that is not $1K+ leverage work is owned by someone else or killed by March 31, 2026. 'Jack Does Not Do' list exists and is respected. EA + SEO Manager own: delivery tracking, reporting, SOP adherence. Jack intervenes only on revenue risk and strategic decisions.",
    createdAt: new Date("2026-01-01"),
    deadline: q1Deadline,
    status: "Not Started",
    manualProgress: null,
    notes: "",
  });
  const rock6 = (await db.select().from(rocks).orderBy(desc(rocks.id)).limit(1))[0]!;
  await db.insert(subtasks).values([
    { rockId: rock6.id, name: "Create 'Jack Does Not Do' list", dueDate: new Date("2026-01-15"), completed: false, sortOrder: 1 },
    { rockId: rock6.id, name: "Transfer delivery tracking to Daniel", dueDate: new Date("2026-01-31"), completed: false, sortOrder: 2 },
    { rockId: rock6.id, name: "Transfer reporting to Daniel", dueDate: new Date("2026-01-31"), completed: false, sortOrder: 3 },
    { rockId: rock6.id, name: "80% offloaded by end of quarter", dueDate: new Date("2026-03-31"), completed: false, sortOrder: 4 },
  ]);
  await db.insert(milestones).values([
    { rockId: rock6.id, description: "'Jack Does Not Do' list created", targetDate: new Date("2026-01-15"), status: "Not Started" },
    { rockId: rock6.id, description: "50% offloaded", targetDate: new Date("2026-02-15"), status: "Not Started" },
    { rockId: rock6.id, description: "80% offloaded", targetDate: new Date("2026-03-31"), status: "Not Started" },
  ]);

  // ── Rock 7: Darko – Placeholder ─────────────────────────────────────────────
  await db.insert(rocks).values({
    title: "SEO Delivery Excellence — Q1 2026",
    owner: "Darko",
    quarter: "Q1 2026",
    smartObjective: "Maintain 100% on-time delivery for all client SEO deliverables in Q1 2026, with zero quality escalations and all technical audits completed within agreed SLAs.",
    createdAt: new Date("2026-01-01"),
    deadline: q1Deadline,
    status: "Not Started",
    manualProgress: null,
    notes: "Rock to be detailed in first L10 meeting.",
  });
  const rock7 = (await db.select().from(rocks).orderBy(desc(rocks.id)).limit(1))[0]!;
  await db.insert(subtasks).values([
    { rockId: rock7.id, name: "Audit all active client deliverables", dueDate: new Date("2026-01-15"), completed: false, sortOrder: 1 },
    { rockId: rock7.id, name: "Set up delivery tracking dashboard", dueDate: new Date("2026-01-31"), completed: false, sortOrder: 2 },
    { rockId: rock7.id, name: "Complete all Q1 technical audits", dueDate: new Date("2026-03-15"), completed: false, sortOrder: 3 },
    { rockId: rock7.id, name: "Zero quality escalations for 12 weeks", dueDate: new Date("2026-03-31"), completed: false, sortOrder: 4 },
  ]);
  await db.insert(milestones).values([
    { rockId: rock7.id, description: "Delivery audit complete", targetDate: new Date("2026-01-15"), status: "Not Started" },
    { rockId: rock7.id, description: "Tracking dashboard live", targetDate: new Date("2026-01-31"), status: "Not Started" },
    { rockId: rock7.id, description: "All Q1 audits complete", targetDate: new Date("2026-03-31"), status: "Not Started" },
  ]);

  // ── Seed some comments ───────────────────────────────────────────────────────
  await db.insert(comments).values([
    { rockId: rock1.id, authorName: "Daniel", content: "Applications pipeline is open! We received 58 applications — exceeding our target of 50. Moving to screening phase now. @Jack @Darko great momentum to start Q1.", createdAt: new Date("2026-01-16T09:00:00Z") },
    { rockId: rock1.id, authorName: "Jack", content: "Excellent start @Daniel. Let's make sure we keep quality bar high during screening.", createdAt: new Date("2026-01-16T10:30:00Z") },
    { rockId: rock2.id, authorName: "Daniel", content: "First weekly client email sent on time. Looker dashboard setup is 60% complete.", createdAt: new Date("2026-01-12T14:00:00Z") },
    { rockId: rock4.id, authorName: "Jack", content: "Starting time tracking this week. Goal is to identify which tasks I can delegate immediately.", createdAt: new Date("2026-01-05T08:00:00Z") },
  ]);

  console.log("[Seed] Database seeded successfully with 7 rocks, subtasks, milestones, and comments.");
}

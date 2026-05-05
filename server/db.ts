import { and, asc, desc, eq, isNull, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { appSettings, comments, milestones, rocks, subtasks, users, type InsertComment, type InsertMilestone, type InsertRock, type InsertSubtask, type InsertUser } from "../drizzle/schema";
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

// ─── Q2 2026 Seed ─────────────────────────────────────────────────────────────

export async function seedQ2Database() {
  const db = await getDb();
  if (!db) return;

  // Check if Q2 already seeded
  const existing = await db.select().from(rocks).where(eq(rocks.quarter, "Q2 2026")).limit(1);
  if (existing.length > 0) return;

  const q2 = (d: string) => new Date(d + "T23:59:59Z");

  // ── COMPANY ROCK 1: Jack – 10 Qualified Sales Calls/Week ───────────────────
  await db.insert(rocks).values({
    title: "10 Qualified Sales Calls/Week",
    owner: "Jack",
    quarter: "Q2 2026",
    rockType: "company",
    tags: "sales,pipeline,company-rock",
    smartObjective: "Average 10+ qualified sales calls booked per week for the final 4 weeks of Q2 (June 1–30, 2026). Tracked via CRM weekly scorecard.",
    createdAt: new Date("2026-04-06"),
    deadline: q2("2026-06-30"),
    status: "Not Started",
    notes: "Company accountability rock. Reviewed every L10.",
  });
  const cRock1 = (await db.select().from(rocks).orderBy(desc(rocks.id)).limit(1))[0]!;
  await db.insert(subtasks).values([
    { rockId: cRock1.id, name: "Setter hired and trained", dueDate: q2("2026-05-15"), completed: false, sortOrder: 1 },
    { rockId: cRock1.id, name: "Cold email system live (500+ emails/week)", dueDate: q2("2026-04-30"), completed: false, sortOrder: 2 },
    { rockId: cRock1.id, name: "Average 10+ calls/week for final 4 weeks", dueDate: q2("2026-06-30"), completed: false, sortOrder: 3 },
  ]);
  await db.insert(milestones).values([
    { rockId: cRock1.id, description: "Cold email system live", targetDate: q2("2026-04-30"), status: "Not Started" },
    { rockId: cRock1.id, description: "Setter booking 5+ calls/week", targetDate: q2("2026-06-15"), status: "Not Started" },
    { rockId: cRock1.id, description: "10+ calls/week sustained for 4 weeks", targetDate: q2("2026-06-30"), status: "Not Started" },
  ]);

  // ── COMPANY ROCK 2: Jack – Sign 15 New Retainer Clients ────────────────────
  await db.insert(rocks).values({
    title: "Sign 15 New Retainer Clients",
    owner: "Jack",
    quarter: "Q2 2026",
    rockType: "company",
    tags: "sales,revenue,company-rock",
    smartObjective: "Sign 15 new HDL/Outrider retainer contracts by June 30, 2026. Tracked via signed contracts in CRM.",
    createdAt: new Date("2026-04-06"),
    deadline: q2("2026-06-30"),
    status: "Not Started",
    notes: "Company accountability rock. Reviewed every L10.",
  });
  const cRock2 = (await db.select().from(rocks).orderBy(desc(rocks.id)).limit(1))[0]!;
  await db.insert(subtasks).values([
    { rockId: cRock2.id, name: "5 new clients signed by May 15", dueDate: q2("2026-05-15"), completed: false, sortOrder: 1 },
    { rockId: cRock2.id, name: "10 new clients signed by June 1", dueDate: q2("2026-06-01"), completed: false, sortOrder: 2 },
    { rockId: cRock2.id, name: "15 new clients signed by June 30", dueDate: q2("2026-06-30"), completed: false, sortOrder: 3 },
  ]);
  await db.insert(milestones).values([
    { rockId: cRock2.id, description: "5 clients signed", targetDate: q2("2026-05-15"), status: "Not Started" },
    { rockId: cRock2.id, description: "10 clients signed", targetDate: q2("2026-06-01"), status: "Not Started" },
    { rockId: cRock2.id, description: "15 clients signed", targetDate: q2("2026-06-30"), status: "Not Started" },
  ]);

  // ── COMPANY ROCK 3: Daniel – Onboarding in ≤10 Days ────────────────────────
  await db.insert(rocks).values({
    title: "Onboarding in ≤10 Days",
    owner: "Daniel",
    quarter: "Q2 2026",
    rockType: "company",
    tags: "operations,onboarding,company-rock",
    smartObjective: "100% of Q2 clients go live within 10 business days of signing. Tracked via onboarding pipeline dashboard.",
    createdAt: new Date("2026-04-06"),
    deadline: q2("2026-06-30"),
    status: "Not Started",
    notes: "Company accountability rock. Reviewed every L10.",
  });
  const cRock3 = (await db.select().from(rocks).orderBy(desc(rocks.id)).limit(1))[0]!;
  await db.insert(subtasks).values([
    { rockId: cRock3.id, name: "Onboarding SOP documented and tested", dueDate: q2("2026-05-31"), completed: false, sortOrder: 1 },
    { rockId: cRock3.id, name: "First 5 Q2 clients onboarded in ≤10 days", dueDate: q2("2026-05-31"), completed: false, sortOrder: 2 },
    { rockId: cRock3.id, name: "100% of Q2 clients onboarded in ≤10 days", dueDate: q2("2026-06-30"), completed: false, sortOrder: 3 },
  ]);
  await db.insert(milestones).values([
    { rockId: cRock3.id, description: "Onboarding SOP complete", targetDate: q2("2026-05-31"), status: "Not Started" },
    { rockId: cRock3.id, description: "All Q2 clients onboarded on time", targetDate: q2("2026-06-30"), status: "Not Started" },
  ]);

  // ── COMPANY ROCK 4: Daniel – Pass Vacation Test ─────────────────────────────
  await db.insert(rocks).values({
    title: "Pass Vacation Test (1 Person)",
    owner: "Daniel",
    quarter: "Q2 2026",
    rockType: "company",
    tags: "operations,resilience,company-rock",
    smartObjective: "One team member takes 5 consecutive days off with zero client escalations. Coverage plan documented and tested by June 15, 2026.",
    createdAt: new Date("2026-04-06"),
    deadline: q2("2026-06-15"),
    status: "Not Started",
    notes: "Company accountability rock. Reviewed every L10.",
  });
  const cRock4 = (await db.select().from(rocks).orderBy(desc(rocks.id)).limit(1))[0]!;
  await db.insert(subtasks).values([
    { rockId: cRock4.id, name: "Document role coverage plan for each team member", dueDate: q2("2026-05-31"), completed: false, sortOrder: 1 },
    { rockId: cRock4.id, name: "Execute vacation test (1 person, 5 days)", dueDate: q2("2026-06-15"), completed: false, sortOrder: 2 },
    { rockId: cRock4.id, name: "Zero escalations during test period", dueDate: q2("2026-06-15"), completed: false, sortOrder: 3 },
  ]);
  await db.insert(milestones).values([
    { rockId: cRock4.id, description: "Coverage plan documented", targetDate: q2("2026-05-31"), status: "Not Started" },
    { rockId: cRock4.id, description: "Vacation test executed successfully", targetDate: q2("2026-06-15"), status: "Not Started" },
  ]);

  // ── JACK INDIVIDUAL ROCK 1: Hire a Setter ───────────────────────────────────
  await db.insert(rocks).values({
    title: "Hire a Setter",
    owner: "Jack",
    quarter: "Q2 2026",
    rockType: "individual",
    tags: "sales,hiring,pipeline",
    smartObjective: "Hire, train, and have a setter booking 5+ qualified calls/week by May 15, 2026. Setter is the single point of failure for 10 calls/week goal.",
    createdAt: new Date("2026-04-06"),
    deadline: q2("2026-05-15"),
    status: "Not Started",
    notes: "Critical dependency. If this slips, entire sales rock is at risk.",
  });
  const jRock1 = (await db.select().from(rocks).orderBy(desc(rocks.id)).limit(1))[0]!;
  await db.insert(subtasks).values([
    { rockId: jRock1.id, name: "Post setter job description", dueDate: q2("2026-04-15"), completed: false, sortOrder: 1 },
    { rockId: jRock1.id, name: "Interview and select setter", dueDate: q2("2026-04-30"), completed: false, sortOrder: 2 },
    { rockId: jRock1.id, name: "Complete setter training", dueDate: q2("2026-05-10"), completed: false, sortOrder: 3 },
    { rockId: jRock1.id, name: "Setter booking 5+ calls/week", dueDate: q2("2026-05-15"), completed: false, sortOrder: 4 },
  ]);
  await db.insert(milestones).values([
    { rockId: jRock1.id, description: "Setter hired", targetDate: q2("2026-04-30"), status: "Not Started" },
    { rockId: jRock1.id, description: "Setter trained and booking 5+ calls/week", targetDate: q2("2026-05-15"), status: "Not Started" },
  ]);

  // ── JACK INDIVIDUAL ROCK 2: Launch Cold Email System ───────────────────────
  await db.insert(rocks).values({
    title: "Launch Cold Email System",
    owner: "Jack",
    quarter: "Q2 2026",
    rockType: "individual",
    tags: "sales,marketing,pipeline",
    smartObjective: "Cold email system live by April 30: 500+ emails/week, 2+ calls/week booked from email channel. Infrastructure, lists, and copy ready.",
    createdAt: new Date("2026-04-06"),
    deadline: q2("2026-04-30"),
    status: "Not Started",
    notes: "Critical dependency. Infrastructure, lists, and copy must be ready in 3 weeks.",
  });
  const jRock2 = (await db.select().from(rocks).orderBy(desc(rocks.id)).limit(1))[0]!;
  await db.insert(subtasks).values([
    { rockId: jRock2.id, name: "Set up email sending infrastructure", dueDate: q2("2026-04-15"), completed: false, sortOrder: 1 },
    { rockId: jRock2.id, name: "Build prospect lists (500+ contacts)", dueDate: q2("2026-04-20"), completed: false, sortOrder: 2 },
    { rockId: jRock2.id, name: "Write email copy and sequences", dueDate: q2("2026-04-25"), completed: false, sortOrder: 3 },
    { rockId: jRock2.id, name: "System live: 500+ emails/week", dueDate: q2("2026-04-30"), completed: false, sortOrder: 4 },
    { rockId: jRock2.id, name: "2+ calls/week booked from email", dueDate: q2("2026-05-15"), completed: false, sortOrder: 5 },
  ]);
  await db.insert(milestones).values([
    { rockId: jRock2.id, description: "Cold email system live", targetDate: q2("2026-04-30"), status: "Not Started" },
    { rockId: jRock2.id, description: "2+ calls/week from email", targetDate: q2("2026-05-15"), status: "Not Started" },
  ]);

  // ── JACK INDIVIDUAL ROCK 3: Close 15 Clients ───────────────────────────────
  await db.insert(rocks).values({
    title: "Close 15 Clients",
    owner: "Jack",
    quarter: "Q2 2026",
    rockType: "individual",
    tags: "sales,revenue,closing",
    smartObjective: "Personal accountability for the company rock: sign 15 new HDL/Outrider retainer clients by June 30, 2026. Jack sells, doesn't build.",
    createdAt: new Date("2026-04-06"),
    deadline: q2("2026-06-30"),
    status: "Not Started",
    notes: "Jack sells, doesn't build. Every hour on systems instead of sales is lost revenue.",
  });
  const jRock3 = (await db.select().from(rocks).orderBy(desc(rocks.id)).limit(1))[0]!;
  await db.insert(subtasks).values([
    { rockId: jRock3.id, name: "5 clients closed by May 15", dueDate: q2("2026-05-15"), completed: false, sortOrder: 1 },
    { rockId: jRock3.id, name: "10 clients closed by June 1", dueDate: q2("2026-06-01"), completed: false, sortOrder: 2 },
    { rockId: jRock3.id, name: "15 clients closed by June 30", dueDate: q2("2026-06-30"), completed: false, sortOrder: 3 },
  ]);
  await db.insert(milestones).values([
    { rockId: jRock3.id, description: "5 clients closed", targetDate: q2("2026-05-15"), status: "Not Started" },
    { rockId: jRock3.id, description: "10 clients closed", targetDate: q2("2026-06-01"), status: "Not Started" },
    { rockId: jRock3.id, description: "15 clients closed", targetDate: q2("2026-06-30"), status: "Not Started" },
  ]);

  // ── JACK INDIVIDUAL ROCK 4: Define Founder Brand Channel ───────────────────
  await db.insert(rocks).values({
    title: "Define Founder Brand Channel",
    owner: "Jack",
    quarter: "Q2 2026",
    rockType: "individual",
    tags: "marketing,brand,content",
    smartObjective: "Pick ONE channel, post 3x/week for 8 weeks. Decision made by May 15, 2026. Builds future pipeline.",
    createdAt: new Date("2026-04-06"),
    deadline: q2("2026-05-15"),
    status: "Not Started",
    notes: "Future pipeline investment. Pick one channel and commit.",
  });
  const jRock4 = (await db.select().from(rocks).orderBy(desc(rocks.id)).limit(1))[0]!;
  await db.insert(subtasks).values([
    { rockId: jRock4.id, name: "Evaluate channel options (LinkedIn, YouTube, X, etc.)", dueDate: q2("2026-04-20"), completed: false, sortOrder: 1 },
    { rockId: jRock4.id, name: "Pick ONE channel and commit", dueDate: q2("2026-05-15"), completed: false, sortOrder: 2 },
    { rockId: jRock4.id, name: "Post 3x/week for first 4 weeks", dueDate: q2("2026-06-15"), completed: false, sortOrder: 3 },
    { rockId: jRock4.id, name: "Post 3x/week for 8 weeks total", dueDate: q2("2026-06-30"), completed: false, sortOrder: 4 },
  ]);
  await db.insert(milestones).values([
    { rockId: jRock4.id, description: "Channel decision made", targetDate: q2("2026-05-15"), status: "Not Started" },
    { rockId: jRock4.id, description: "4 weeks of 3x/week posting", targetDate: q2("2026-06-15"), status: "Not Started" },
    { rockId: jRock4.id, description: "8 weeks of 3x/week posting", targetDate: q2("2026-06-30"), status: "Not Started" },
  ]);

  // ── DANIEL INDIVIDUAL ROCK 1: Onboarding SOP ───────────────────────────────
  await db.insert(rocks).values({
    title: "Onboarding SOP <10 Days",
    owner: "Daniel",
    quarter: "Q2 2026",
    rockType: "individual",
    tags: "operations,onboarding,sop",
    smartObjective: "Documented onboarding process, tested on 3+ clients, repeatable by anyone. Complete by May 31, 2026.",
    createdAt: new Date("2026-04-06"),
    deadline: q2("2026-05-31"),
    status: "Not Started",
    notes: "Supports company onboarding rock.",
  });
  const dRock1 = (await db.select().from(rocks).orderBy(desc(rocks.id)).limit(1))[0]!;
  await db.insert(subtasks).values([
    { rockId: dRock1.id, name: "Map current onboarding process end-to-end", dueDate: q2("2026-04-20"), completed: false, sortOrder: 1 },
    { rockId: dRock1.id, name: "Document SOP with step-by-step instructions", dueDate: q2("2026-05-10"), completed: false, sortOrder: 2 },
    { rockId: dRock1.id, name: "Test SOP on 3+ clients", dueDate: q2("2026-05-25"), completed: false, sortOrder: 3 },
    { rockId: dRock1.id, name: "SOP repeatable by anyone on team", dueDate: q2("2026-05-31"), completed: false, sortOrder: 4 },
  ]);
  await db.insert(milestones).values([
    { rockId: dRock1.id, description: "SOP draft complete", targetDate: q2("2026-05-10"), status: "Not Started" },
    { rockId: dRock1.id, description: "SOP tested on 3+ clients", targetDate: q2("2026-05-31"), status: "Not Started" },
  ]);

  // ── DANIEL INDIVIDUAL ROCK 2: Vacation Test Coverage Plan ──────────────────
  await db.insert(rocks).values({
    title: "Vacation Test Coverage Plan",
    owner: "Daniel",
    quarter: "Q2 2026",
    rockType: "individual",
    tags: "operations,resilience,coverage",
    smartObjective: "Document who covers what for each role. Test with 1 person taking 5 days off by June 15, 2026.",
    createdAt: new Date("2026-04-06"),
    deadline: q2("2026-06-15"),
    status: "Not Started",
    notes: "Supports company vacation test rock.",
  });
  const dRock2 = (await db.select().from(rocks).orderBy(desc(rocks.id)).limit(1))[0]!;
  await db.insert(subtasks).values([
    { rockId: dRock2.id, name: "Document coverage responsibilities per role", dueDate: q2("2026-05-15"), completed: false, sortOrder: 1 },
    { rockId: dRock2.id, name: "Review and sign off coverage plan with team", dueDate: q2("2026-05-31"), completed: false, sortOrder: 2 },
    { rockId: dRock2.id, name: "Execute test: 1 person, 5 days off", dueDate: q2("2026-06-15"), completed: false, sortOrder: 3 },
  ]);
  await db.insert(milestones).values([
    { rockId: dRock2.id, description: "Coverage plan documented", targetDate: q2("2026-05-31"), status: "Not Started" },
    { rockId: dRock2.id, description: "Vacation test executed", targetDate: q2("2026-06-15"), status: "Not Started" },
  ]);

  // ── DANIEL INDIVIDUAL ROCK 3: Client Communication Cadence ─────────────────
  await db.insert(rocks).values({
    title: "Client Communication Cadence",
    owner: "Daniel",
    quarter: "Q2 2026",
    rockType: "individual",
    tags: "operations,retention,communication",
    smartObjective: "Standardized client touchpoints documented and implemented by May 15, 2026. Supports retention.",
    createdAt: new Date("2026-04-06"),
    deadline: q2("2026-05-15"),
    status: "Not Started",
    notes: "Supports retention goal.",
  });
  const dRock3 = (await db.select().from(rocks).orderBy(desc(rocks.id)).limit(1))[0]!;
  await db.insert(subtasks).values([
    { rockId: dRock3.id, name: "Audit current client communication touchpoints", dueDate: q2("2026-04-20"), completed: false, sortOrder: 1 },
    { rockId: dRock3.id, name: "Define standardized cadence (weekly/monthly/quarterly)", dueDate: q2("2026-04-30"), completed: false, sortOrder: 2 },
    { rockId: dRock3.id, name: "Document and implement cadence", dueDate: q2("2026-05-15"), completed: false, sortOrder: 3 },
  ]);
  await db.insert(milestones).values([
    { rockId: dRock3.id, description: "Communication cadence documented and live", targetDate: q2("2026-05-15"), status: "Not Started" },
  ]);

  // ── DANIEL INDIVIDUAL ROCK 4: Reporting Automation v1 ──────────────────────
  await db.insert(rocks).values({
    title: "Reporting Automation v1",
    owner: "Daniel",
    quarter: "Q2 2026",
    rockType: "individual",
    tags: "operations,efficiency,automation",
    smartObjective: "Weekly client reports generated in <30 minutes by June 15, 2026. Supports operational efficiency.",
    createdAt: new Date("2026-04-06"),
    deadline: q2("2026-06-15"),
    status: "Not Started",
    notes: "Supports efficiency goal.",
  });
  const dRock4 = (await db.select().from(rocks).orderBy(desc(rocks.id)).limit(1))[0]!;
  await db.insert(subtasks).values([
    { rockId: dRock4.id, name: "Audit current reporting process and time", dueDate: q2("2026-04-20"), completed: false, sortOrder: 1 },
    { rockId: dRock4.id, name: "Identify automation opportunities", dueDate: q2("2026-04-30"), completed: false, sortOrder: 2 },
    { rockId: dRock4.id, name: "Build v1 automated reporting system", dueDate: q2("2026-05-31"), completed: false, sortOrder: 3 },
    { rockId: dRock4.id, name: "Reports generated in <30 min consistently", dueDate: q2("2026-06-15"), completed: false, sortOrder: 4 },
  ]);
  await db.insert(milestones).values([
    { rockId: dRock4.id, description: "Reporting automation v1 live", targetDate: q2("2026-06-15"), status: "Not Started" },
  ]);

  // ── DARKO INDIVIDUAL ROCK 1: 3 Delivery Workflow Automations ───────────────
  await db.insert(rocks).values({
    title: "3 Delivery Workflow Automations",
    owner: "Darko",
    quarter: "Q2 2026",
    rockType: "individual",
    tags: "delivery,automation,efficiency",
    smartObjective: "3 tasks that previously took 2+ hours now take <30 minutes each. Complete by June 15, 2026. Supports delivery capacity.",
    createdAt: new Date("2026-04-06"),
    deadline: q2("2026-06-15"),
    status: "Not Started",
    notes: "Darko capacity estimate: can handle 15-20 clients. Monitor weekly.",
  });
  const drRock1 = (await db.select().from(rocks).orderBy(desc(rocks.id)).limit(1))[0]!;
  await db.insert(subtasks).values([
    { rockId: drRock1.id, name: "Identify 3 tasks taking 2+ hours", dueDate: q2("2026-04-20"), completed: false, sortOrder: 1 },
    { rockId: drRock1.id, name: "Build automation #1 (<30 min)", dueDate: q2("2026-05-15"), completed: false, sortOrder: 2 },
    { rockId: drRock1.id, name: "Build automation #2 (<30 min)", dueDate: q2("2026-05-31"), completed: false, sortOrder: 3 },
    { rockId: drRock1.id, name: "Build automation #3 (<30 min)", dueDate: q2("2026-06-15"), completed: false, sortOrder: 4 },
  ]);
  await db.insert(milestones).values([
    { rockId: drRock1.id, description: "Automation #1 complete", targetDate: q2("2026-05-15"), status: "Not Started" },
    { rockId: drRock1.id, description: "Automation #2 complete", targetDate: q2("2026-05-31"), status: "Not Started" },
    { rockId: drRock1.id, description: "All 3 automations complete", targetDate: q2("2026-06-15"), status: "Not Started" },
  ]);

  // ── DARKO INDIVIDUAL ROCK 2: Case Studies System ───────────────────────────
  await db.insert(rocks).values({
    title: "Case Studies System",
    owner: "Darko",
    quarter: "Q2 2026",
    rockType: "individual",
    tags: "delivery,sales-support,content",
    smartObjective: "Automated data pull + template system so case studies can be produced in <1 hour each. Complete by May 31, 2026.",
    createdAt: new Date("2026-04-06"),
    deadline: q2("2026-05-31"),
    status: "Not Started",
    notes: "Supports sales team with proof of results.",
  });
  const drRock2 = (await db.select().from(rocks).orderBy(desc(rocks.id)).limit(1))[0]!;
  await db.insert(subtasks).values([
    { rockId: drRock2.id, name: "Design case study template", dueDate: q2("2026-04-25"), completed: false, sortOrder: 1 },
    { rockId: drRock2.id, name: "Build automated data pull system", dueDate: q2("2026-05-15"), completed: false, sortOrder: 2 },
    { rockId: drRock2.id, name: "Produce 3 test case studies in <1 hr each", dueDate: q2("2026-05-31"), completed: false, sortOrder: 3 },
  ]);
  await db.insert(milestones).values([
    { rockId: drRock2.id, description: "Case studies system complete", targetDate: q2("2026-05-31"), status: "Not Started" },
  ]);

  // ── DARKO INDIVIDUAL ROCK 3: Medical Tourism Council Site ──────────────────
  await db.insert(rocks).values({
    title: "Medical Tourism Council Site",
    owner: "Darko",
    quarter: "Q2 2026",
    rockType: "individual",
    tags: "delivery,experimentation,web",
    smartObjective: "Site launched as agent testing playground by June 30, 2026. Experimentation project.",
    createdAt: new Date("2026-04-06"),
    deadline: q2("2026-06-30"),
    status: "Not Started",
    notes: "Experimentation project. Agent testing playground.",
  });
  const drRock3 = (await db.select().from(rocks).orderBy(desc(rocks.id)).limit(1))[0]!;
  await db.insert(subtasks).values([
    { rockId: drRock3.id, name: "Define site scope and requirements", dueDate: q2("2026-04-30"), completed: false, sortOrder: 1 },
    { rockId: drRock3.id, name: "Build site structure and content", dueDate: q2("2026-05-31"), completed: false, sortOrder: 2 },
    { rockId: drRock3.id, name: "Launch site (agent testing playground)", dueDate: q2("2026-06-30"), completed: false, sortOrder: 3 },
  ]);
  await db.insert(milestones).values([
    { rockId: drRock3.id, description: "Medical Tourism Council site live", targetDate: q2("2026-06-30"), status: "Not Started" },
  ]);

  console.log("[Seed] Q2 2026 database seeded: 4 company rocks + 4 Jack + 4 Daniel + 3 Darko = 15 rocks.");
}

// ─── App Settings ─────────────────────────────────────────────────────────────

const DEFAULT_ACTIVE_QUARTER = "Q2 2026";

export async function getActiveQuarter(): Promise<string> {
  const db = await getDb();
  if (!db) return DEFAULT_ACTIVE_QUARTER;
  const result = await db.select().from(appSettings).where(eq(appSettings.key, "activeQuarter")).limit(1);
  return result[0]?.value ?? DEFAULT_ACTIVE_QUARTER;
}

export async function setActiveQuarter(quarter: string): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(appSettings)
    .values({ key: "activeQuarter", value: quarter })
    .onDuplicateKeyUpdate({ set: { value: quarter } });
}

// ─── Clear All Rocks (admin only) ─────────────────────────────────────────────

export async function clearAllRocks(): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  // Delete in dependency order
  await db.delete(comments);
  await db.delete(milestones);
  await db.delete(subtasks);
  await db.delete(rocks);
}

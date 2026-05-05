import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { buildAndSendDiscordReminder } from "./discordReminder";
import {
  calcRockProgress,
  createComment,
  createMilestone,
  createRock,
  createSubtask,
  deleteRock,
  deleteMilestone,
  deleteSubtask,
  getCommentsByRock,
  getMilestonesByRock,
  getMilestonesByRocks,
  getRockById,
  getRocks,
  getSubtasksByRock,
  getSubtasksByRocks,
  clearAllRocks,
  getActiveQuarter,
  seedDatabase,
  seedQ2Database,
  setActiveQuarter,
  toggleSubtask,
  updateMilestone,
  updateRock,
  updateSubtask,
} from "./db";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const OWNERS = ["Jack", "Darko", "Daniel"] as const;
const QUARTERS = ["Q1 2026", "Q2 2026", "Q3 2026", "Q4 2026"] as const;
const STATUSES = ["Not Started", "In Progress", "At Risk", "Completed"] as const;
const MILESTONE_STATUSES = ["Not Started", "In Progress", "Complete", "Missed"] as const;

// ─── Rocks Router ─────────────────────────────────────────────────────────────

const rocksRouter = router({
  list: publicProcedure
    .input(z.object({ quarter: z.string().optional(), owner: z.string().optional(), archived: z.boolean().optional() }))
    .query(async ({ input }) => {
      await seedDatabase();
      await seedQ2Database();
      return getRocks(input.quarter, input.owner, input.archived ?? false);
    }),

  get: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const rock = await getRockById(input.id);
      if (!rock) throw new TRPCError({ code: "NOT_FOUND" });
      return rock;
    }),

  create: protectedProcedure
    .input(z.object({
      title: z.string().min(1),
      owner: z.enum(OWNERS),
      quarter: z.enum(QUARTERS),
      smartObjective: z.string().optional(),
      deadline: z.date(),
      status: z.enum(STATUSES).optional(),
      notes: z.string().optional(),
      tags: z.string().optional(),
      rockType: z.enum(["individual", "company"]).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN", message: "Only admin can create rocks" });
      await createRock({
        title: input.title,
        owner: input.owner,
        quarter: input.quarter,
        smartObjective: input.smartObjective,
        deadline: input.deadline,
        status: input.status ?? "Not Started",
        notes: input.notes,
        tags: input.tags,
        rockType: input.rockType ?? "individual",
      });
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.number(),
      title: z.string().min(1).optional(),
      owner: z.enum(OWNERS).optional(),
      quarter: z.enum(QUARTERS).optional(),
      smartObjective: z.string().optional(),
      deadline: z.date().optional(),
      status: z.enum(STATUSES).optional(),
      manualProgress: z.number().min(0).max(100).nullable().optional(),
      notes: z.string().optional(),
      discussedInL10: z.boolean().optional(),
      archived: z.boolean().optional(),
      tags: z.string().nullable().optional(),
      rockType: z.enum(["individual", "company"]).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const rock = await getRockById(input.id);
      if (!rock) throw new TRPCError({ code: "NOT_FOUND" });
      // Owner can edit their own rock; admin can edit any
      const isOwner = rock.owner === ctx.user.name;
      const isAdmin = ctx.user.role === "admin";
      if (!isOwner && !isAdmin) throw new TRPCError({ code: "FORBIDDEN" });
      const { id, ...data } = input;
      await updateRock(id, data);
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const rock = await getRockById(input.id);
      if (!rock) throw new TRPCError({ code: "NOT_FOUND" });
      const isOwner = rock.owner === ctx.user.name;
      const isAdmin = ctx.user.role === "admin";
      if (!isOwner && !isAdmin) throw new TRPCError({ code: "FORBIDDEN" });
      await deleteRock(input.id);
    }),
});

// ─── Subtasks Router ──────────────────────────────────────────────────────────

const subtasksRouter = router({
  list: publicProcedure
    .input(z.object({ rockId: z.number() }))
    .query(({ input }) => getSubtasksByRock(input.rockId)),

  toggle: protectedProcedure
    .input(z.object({ id: z.number(), completed: z.boolean() }))
    .mutation(async ({ input }) => {
      await toggleSubtask(input.id, input.completed);
    }),

  create: protectedProcedure
    .input(z.object({
      rockId: z.number(),
      name: z.string().min(1),
      owner: z.enum(OWNERS).optional(),
      dueDate: z.date().optional(),
      notes: z.string().optional(),
      sortOrder: z.number().optional(),
    }))
    .mutation(async ({ input }) => {
      await createSubtask(input);
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.number(),
      name: z.string().optional(),
      dueDate: z.date().nullable().optional(),
      notes: z.string().optional(),
      completed: z.boolean().optional(),
    }))
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      await updateSubtask(id, data);
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await deleteSubtask(input.id);
    }),
});

// ─── Milestones Router ────────────────────────────────────────────────────────

const milestonesRouter = router({
  list: publicProcedure
    .input(z.object({ rockId: z.number() }))
    .query(({ input }) => getMilestonesByRock(input.rockId)),

  create: protectedProcedure
    .input(z.object({
      rockId: z.number(),
      description: z.string().min(1),
      targetDate: z.date(),
      status: z.enum(MILESTONE_STATUSES).optional(),
      achievementNotes: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      await createMilestone({ ...input, status: input.status ?? "Not Started" });
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.number(),
      description: z.string().optional(),
      targetDate: z.date().optional(),
      status: z.enum(MILESTONE_STATUSES).optional(),
      achievementNotes: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      await updateMilestone(id, data);
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await deleteMilestone(input.id);
    }),
});

// ─── Comments Router ──────────────────────────────────────────────────────────

const commentsRouter = router({
  list: publicProcedure
    .input(z.object({ rockId: z.number() }))
    .query(({ input }) => getCommentsByRock(input.rockId)),

  create: protectedProcedure
    .input(z.object({
      rockId: z.number(),
      content: z.string().min(1),
    }))
    .mutation(async ({ input, ctx }) => {
      await createComment({
        rockId: input.rockId,
        authorName: ctx.user.name ?? "Unknown",
        content: input.content,
      });
    }),
});

// ─── Dashboard Router ─────────────────────────────────────────────────────────

const dashboardRouter = router({
  teamStats: publicProcedure
    .input(z.object({ quarter: z.string().optional() }))
    .query(async ({ input }) => {
      await seedDatabase();
      await seedQ2Database();
      const quarter = input.quarter ?? "Q1 2026";
      const allRocks = await getRocks(quarter, undefined, false);
      if (allRocks.length === 0) return { rocks: [], subtasks: [], milestones: [], teamProgress: 0, memberStats: [] };

      const rockIds = allRocks.map(r => r.id);
      const allSubtasks = await getSubtasksByRocks(rockIds);
      const allMilestones = await getMilestonesByRocks(rockIds);

      const subtasksByRock = new Map<number, typeof allSubtasks>();
      for (const s of allSubtasks) {
        if (!subtasksByRock.has(s.rockId)) subtasksByRock.set(s.rockId, []);
        subtasksByRock.get(s.rockId)!.push(s);
      }

      const rocksWithProgress = allRocks.map(rock => ({
        ...rock,
        progress: calcRockProgress(rock, subtasksByRock.get(rock.id) ?? []),
      }));

      const teamProgress = rocksWithProgress.length > 0
        ? Math.round(rocksWithProgress.reduce((sum, r) => sum + r.progress, 0) / rocksWithProgress.length)
        : 0;

      const memberStats = OWNERS.map(owner => {
        const memberRocks = rocksWithProgress.filter(r => r.owner === owner);
        const memberProgress = memberRocks.length > 0
          ? Math.round(memberRocks.reduce((sum, r) => sum + r.progress, 0) / memberRocks.length)
          : 0;
        return { owner, rocks: memberRocks, progress: memberProgress };
      });

      // Upcoming milestones (next 14 days)
      const now = new Date();
      const in14Days = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
      const upcomingMilestones = allMilestones
        .filter(m => m.targetDate >= now && m.targetDate <= in14Days && m.status !== "Complete")
        .sort((a, b) => a.targetDate.getTime() - b.targetDate.getTime())
        .slice(0, 5);

      // At-risk rocks
      const atRiskRocks = rocksWithProgress.filter(r => {
        const daysLeft = Math.ceil((r.deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        return r.status === "At Risk" || (r.progress < 50 && daysLeft < 30) || r.status === "Not Started";
      });

      return { rocks: rocksWithProgress, subtasks: allSubtasks, milestones: allMilestones, teamProgress, memberStats, upcomingMilestones, atRiskRocks };
    }),

  rockDetail: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const rock = await getRockById(input.id);
      if (!rock) throw new TRPCError({ code: "NOT_FOUND" });
      const subtaskList = await getSubtasksByRock(input.id);
      const milestoneList = await getMilestonesByRock(input.id);
      const commentList = await getCommentsByRock(input.id);
      const progress = calcRockProgress(rock, subtaskList);
      return { rock, subtasks: subtaskList, milestones: milestoneList, comments: commentList, progress };
    }),
});

// ─── Reminders Router ──────────────────────────────────────────────────────

const remindersRouter = router({
  sendToDiscord: protectedProcedure
    .mutation(async ({ ctx }) => {
      if (ctx.user.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "Only admins can send Discord reminders" });
      }
      const quarter = await getActiveQuarter();
      const result = await buildAndSendDiscordReminder(quarter);
      if (!result.ok) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: result.error ?? "Failed to send Discord reminder" });
      }
      return { success: true, quarter };
    }),
});

// ─── Settings Router ────────────────────────────────────────────────────────

const settingsRouter = router({
  getActiveQuarter: publicProcedure.query(async () => {
    return { quarter: await getActiveQuarter() };
  }),

  setActiveQuarter: protectedProcedure
    .input(z.object({ quarter: z.enum(QUARTERS) }))
    .mutation(async ({ ctx, input }) => {
      if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN", message: "Only admins can change the active quarter" });
      await setActiveQuarter(input.quarter);
      return { success: true, quarter: input.quarter };
    }),

  clearAllRocks: protectedProcedure
    .mutation(async ({ ctx }) => {
      if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN", message: "Only admins can clear all rocks" });
      await clearAllRocks();
      return { success: true };
    }),
});

// ─── App Router ───────────────────────────────────────────────────────────────

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  rocks: rocksRouter,
  subtasks: subtasksRouter,
  milestones: milestonesRouter,
  comments: commentsRouter,
  dashboard: dashboardRouter,
  settings: settingsRouter,
  reminders: remindersRouter,
});

export type AppRouter = typeof appRouter;

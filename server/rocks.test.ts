import { describe, expect, it } from "vitest";
import { calcRockProgress } from "./db";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// ─── calcRockProgress unit tests ─────────────────────────────────────────────

describe("calcRockProgress", () => {
  it("returns 0 when no subtasks and no manual progress", () => {
    expect(calcRockProgress({ manualProgress: null }, [])).toBe(0);
  });

  it("returns manualProgress when no subtasks exist", () => {
    expect(calcRockProgress({ manualProgress: 75 }, [])).toBe(75);
  });

  it("calculates 0% when no subtasks are completed", () => {
    const subtasks = [
      { completed: false },
      { completed: false },
      { completed: false },
    ];
    expect(calcRockProgress({ manualProgress: null }, subtasks)).toBe(0);
  });

  it("calculates 100% when all subtasks are completed", () => {
    const subtasks = [
      { completed: true },
      { completed: true },
      { completed: true },
    ];
    expect(calcRockProgress({ manualProgress: null }, subtasks)).toBe(100);
  });

  it("calculates 50% when half subtasks are completed", () => {
    const subtasks = [
      { completed: true },
      { completed: true },
      { completed: false },
      { completed: false },
    ];
    expect(calcRockProgress({ manualProgress: null }, subtasks)).toBe(50);
  });

  it("calculates 40% when 2 of 5 subtasks are completed", () => {
    const subtasks = [
      { completed: true },
      { completed: true },
      { completed: false },
      { completed: false },
      { completed: false },
    ];
    expect(calcRockProgress({ manualProgress: null }, subtasks)).toBe(40);
  });

  it("ignores manualProgress when subtasks exist", () => {
    const subtasks = [{ completed: true }, { completed: false }];
    // Manual progress is 80 but subtasks give 50%
    expect(calcRockProgress({ manualProgress: 80 }, subtasks)).toBe(50);
  });

  it("rounds to nearest integer", () => {
    const subtasks = [
      { completed: true },
      { completed: false },
      { completed: false },
    ];
    // 1/3 = 33.33... → rounds to 33
    expect(calcRockProgress({ manualProgress: null }, subtasks)).toBe(33);
  });
});

// ─── Auth router tests ────────────────────────────────────────────────────────

import { COOKIE_NAME } from "../shared/const";

function makeCtx(overrides: Partial<TrpcContext> = {}): TrpcContext {
  const clearedCookies: { name: string; options: Record<string, unknown> }[] = [];
  return {
    user: {
      id: 1,
      openId: "test-user",
      email: "test@example.com",
      name: "Jack",
      loginMethod: "manus",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {
      clearCookie: (name: string, options: Record<string, unknown>) => {
        clearedCookies.push({ name, options });
      },
      _clearedCookies: clearedCookies,
    } as unknown as TrpcContext["res"],
    ...overrides,
  };
}

describe("auth.logout", () => {
  it("clears the session cookie and returns success", async () => {
    const ctx = makeCtx();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.logout();
    expect(result).toEqual({ success: true });
    const cleared = (ctx.res as any)._clearedCookies;
    expect(cleared).toHaveLength(1);
    expect(cleared[0].name).toBe(COOKIE_NAME);
    expect(cleared[0].options).toMatchObject({ maxAge: -1, httpOnly: true });
  });
});

describe("auth.me", () => {
  it("returns the current user when authenticated", async () => {
    const ctx = makeCtx();
    const caller = appRouter.createCaller(ctx);
    const user = await caller.auth.me();
    expect(user).not.toBeNull();
    expect(user?.name).toBe("Jack");
    expect(user?.role).toBe("user");
  });

  it("returns null when not authenticated", async () => {
    const ctx = makeCtx({ user: null });
    const caller = appRouter.createCaller(ctx);
    const user = await caller.auth.me();
    expect(user).toBeNull();
  });
});

// ─── Rocks router permission tests ───────────────────────────────────────────

describe("rocks.create permission", () => {
  it("throws FORBIDDEN for non-admin users", async () => {
    const ctx = makeCtx(); // role: "user"
    const caller = appRouter.createCaller(ctx);
    await expect(
      caller.rocks.create({
        title: "Test Rock",
        owner: "Jack",
        quarter: "Q1 2026",
        deadline: new Date("2026-03-31"),
      })
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("allows admin users to attempt rock creation (no FORBIDDEN thrown)", async () => {
    const adminCtx = makeCtx({
      user: {
        id: 2,
        openId: "admin-user",
        email: "admin@example.com",
        name: "Daniel",
        loginMethod: "manus",
        role: "admin",
        createdAt: new Date(),
        updatedAt: new Date(),
        lastSignedIn: new Date(),
      },
    });
    const caller = appRouter.createCaller(adminCtx);
    // Admin passes the permission check — it may fail at DB level (no DB in test env)
    // but must NOT throw FORBIDDEN
    let threwForbidden = false;
    try {
      await caller.rocks.create({
        title: "Test Admin Rock — DO NOT PERSIST",
        owner: "Daniel",
        quarter: "Q1 2026",
        deadline: new Date("2026-03-31"),
      });
    } catch (err: any) {
      // FORBIDDEN means the permission check failed — that's a test failure
      // Any other error (DB unavailable, etc.) is acceptable in unit tests
      if (err?.code === "FORBIDDEN") threwForbidden = true;
    }
    expect(threwForbidden).toBe(false);
  });
});

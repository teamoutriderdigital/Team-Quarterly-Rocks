import { useRef, useCallback } from "react";
import { trpc } from "@/lib/trpc";
import { useActiveQuarter } from "@/contexts/QuarterContext";
import { cn, formatDateShort, getOwnerBarColor, getOwnerTextColor, getStatusBadgeClasses } from "@/lib/utils";
import type { RockStatus } from "@/lib/utils";

// ─── Quarter date ranges ──────────────────────────────────────────────────────

const QUARTER_RANGES: Record<string, { start: Date; end: Date; months: { label: string; short: string; days: number }[] }> = {
  "Q1 2026": {
    start: new Date("2026-01-01"),
    end: new Date("2026-03-31"),
    months: [
      { label: "January 2026", short: "Jan", days: 31 },
      { label: "February 2026", short: "Feb", days: 28 },
      { label: "March 2026", short: "Mar", days: 31 },
    ],
  },
  "Q2 2026": {
    start: new Date("2026-04-01"),
    end: new Date("2026-06-30"),
    months: [
      { label: "April 2026", short: "Apr", days: 30 },
      { label: "May 2026", short: "May", days: 31 },
      { label: "June 2026", short: "Jun", days: 30 },
    ],
  },
  "Q3 2026": {
    start: new Date("2026-07-01"),
    end: new Date("2026-09-30"),
    months: [
      { label: "July 2026", short: "Jul", days: 31 },
      { label: "August 2026", short: "Aug", days: 31 },
      { label: "September 2026", short: "Sep", days: 30 },
    ],
  },
  "Q4 2026": {
    start: new Date("2026-10-01"),
    end: new Date("2026-12-31"),
    months: [
      { label: "October 2026", short: "Oct", days: 31 },
      { label: "November 2026", short: "Nov", days: 30 },
      { label: "December 2026", short: "Dec", days: 31 },
    ],
  },
};

// ─── Layout constants ─────────────────────────────────────────────────────────

const LEFT_COL_W = 220; // px — frozen left column
const DAY_W = 14;       // px per day — controls horizontal density
const ROW_H = 52;       // px per rock row
const OWNER_ROW_H = 36; // px for owner group header
const HEADER_H = 56;    // px for month header
const BAR_H = 20;       // px height of Gantt bar
const BAR_TOP = (ROW_H - BAR_H) / 2; // vertical center

// ─── Helpers ──────────────────────────────────────────────────────────────────

function daysBetween(a: Date, b: Date) {
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

function dayOffset(date: Date | string | null | undefined, qStart: Date, totalDays: number): number {
  if (!date) return 0;
  const d = typeof date === "string" ? new Date(date) : date;
  return clamp(daysBetween(qStart, d), 0, totalDays);
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function Timeline() {
  const { activeQuarter } = useActiveQuarter();
  const { data, isLoading } = trpc.dashboard.teamStats.useQuery({ quarter: activeQuarter });
  const scrollRef = useRef<HTMLDivElement>(null);
  const leftColRef = useRef<HTMLDivElement>(null);

  // Sync vertical scroll from chart to left column
  const handleScroll = useCallback(() => {
    if (scrollRef.current && leftColRef.current) {
      leftColRef.current.scrollTop = scrollRef.current.scrollTop;
    }
  }, []);

  const range = QUARTER_RANGES[activeQuarter] ?? QUARTER_RANGES["Q2 2026"];
  const { start: qStart, end: qEnd, months } = range;
  const totalDays = daysBetween(qStart, qEnd) + 1;
  const chartW = totalDays * DAY_W;

  const today = new Date();
  const todayX = clamp(daysBetween(qStart, today), 0, totalDays) * DAY_W;
  const todayInRange = today >= qStart && today <= qEnd;

  if (isLoading) {
    return (
      <div className="p-6 lg:p-8 space-y-6">
        <div className="h-8 w-48 shimmer rounded-lg" />
        <div className="h-96 shimmer rounded-2xl" />
      </div>
    );
  }

  const rocks = data?.rocks ?? [];
  const milestones = data?.milestones ?? [];
  const owners = ["Jack", "Darko", "Daniel"];
  const grouped = owners.map(owner => ({
    owner,
    rocks: rocks.filter(r => r.owner === owner),
  }));

  // Build month x-offsets
  const monthOffsets: { label: string; short: string; x: number; w: number }[] = [];
  let cursor = 0;
  for (const m of months) {
    monthOffsets.push({ label: m.label, short: m.short, x: cursor * DAY_W, w: m.days * DAY_W });
    cursor += m.days;
  }

  // Total chart height
  const totalRows = rocks.length + owners.length; // rock rows + owner header rows
  const chartH = totalRows * ROW_H + owners.length * (OWNER_ROW_H - ROW_H);

  return (
    <div className="p-6 lg:p-8 space-y-5 max-w-full">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground tracking-tight">Timeline</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          {activeQuarter} — {months[0].label} through {months[months.length - 1].label}
        </p>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-5 flex-wrap">
        {owners.map(o => (
          <div key={o} className="flex items-center gap-1.5">
            <div className={cn("w-3 h-3 rounded-sm", getOwnerBarColor(o))} />
            <span className="text-xs text-muted-foreground font-medium">{o}</span>
          </div>
        ))}
        <div className="flex items-center gap-1.5">
          <div className="w-px h-4 bg-red-500" />
          <span className="text-xs text-muted-foreground">Today</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rotate-45 bg-white border-2 border-violet-500 rounded-sm" />
          <span className="text-xs text-muted-foreground">Milestone</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-8 h-2.5 rounded-full bg-gray-200 border border-gray-300" />
          <span className="text-xs text-muted-foreground">Planned</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-8 h-2.5 rounded-full bg-blue-500 opacity-80" />
          <span className="text-xs text-muted-foreground">Progress</span>
        </div>
      </div>

      {/* Gantt container */}
      <div className="bg-white rounded-2xl border border-border shadow-sm overflow-hidden">
        {/* Outer wrapper: frozen left + scrollable right */}
        <div className="flex" style={{ maxHeight: "calc(100vh - 260px)", minHeight: 320, overflow: "hidden" }}>

          {/* ── Frozen left column ─────────────────────────────────────────── */}
          <div
            className="flex-shrink-0 border-r border-border bg-white z-20 flex flex-col"
            style={{ width: LEFT_COL_W }}
          >
            {/* Header spacer */}
            <div
              className="border-b border-border bg-muted/40 flex items-end px-4 pb-2 flex-shrink-0"
              style={{ height: HEADER_H }}
            >
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Rock</span>
            </div>

            {/* Owner + rock rows — scroll-synced via JS */}
            <div ref={leftColRef} className="overflow-y-hidden flex-1" style={{ overflowX: "hidden" }}>
              {grouped.map(({ owner, rocks: ownerRocks }) => (
                <div key={owner}>
                  {/* Owner header */}
                  <div
                    className={cn(
                      "flex items-center gap-2 px-4 border-b border-border/50",
                      owner === "Jack" ? "bg-blue-50" : owner === "Darko" ? "bg-green-50" : "bg-orange-50"
                    )}
                    style={{ height: OWNER_ROW_H }}
                  >
                    <div className={cn("w-5 h-5 rounded flex items-center justify-center text-white text-xs font-bold flex-shrink-0", getOwnerBarColor(owner))}>
                      {owner[0]}
                    </div>
                    <span className={cn("text-xs font-bold", getOwnerTextColor(owner))}>{owner}</span>
                    <span className="text-xs text-muted-foreground ml-auto">{ownerRocks.length} rocks</span>
                  </div>

                  {/* Rock rows */}
                  {ownerRocks.map(rock => (
                    <div
                      key={rock.id}
                      className="flex flex-col justify-center px-4 border-b border-border/20 hover:bg-muted/20 transition-colors"
                      style={{ height: ROW_H }}
                    >
                      <p className="text-xs font-medium text-foreground truncate leading-tight" title={rock.title}>
                        {rock.title}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className={cn("text-[10px] px-1.5 py-0.5 rounded-full border leading-none", getStatusBadgeClasses(rock.status as RockStatus))}>
                          {rock.status}
                        </span>
                        <span className="text-[10px] text-muted-foreground font-medium">{rock.progress}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* ── Scrollable right (chart area) ──────────────────────────────── */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-auto"
            onScroll={handleScroll}
          >
            {/* Inner chart — fixed pixel width */}
            <div style={{ width: chartW, position: "relative" }}>

              {/* Month header row */}
              <div
                className="flex border-b border-border bg-muted/40 sticky top-0 z-10"
                style={{ height: HEADER_H }}
              >
                {monthOffsets.map(m => (
                  <div
                    key={m.label}
                    className="border-r border-border/40 last:border-r-0 flex items-end px-3 pb-2 flex-shrink-0"
                    style={{ width: m.w }}
                  >
                    <span className="text-xs font-semibold text-muted-foreground">{m.label}</span>
                  </div>
                ))}
              </div>

              {/* Rock rows */}
              {grouped.map(({ owner, rocks: ownerRocks }) => (
                <div key={owner}>
                  {/* Owner header row (matches frozen column height) */}
                  <div
                    className={cn(
                      "relative border-b border-border/50",
                      owner === "Jack" ? "bg-blue-50/60" : owner === "Darko" ? "bg-green-50/60" : "bg-orange-50/60"
                    )}
                    style={{ height: OWNER_ROW_H }}
                  >
                    {/* Month grid lines */}
                    {monthOffsets.map(m => (
                      <div
                        key={m.label}
                        className="absolute top-0 bottom-0 border-r border-border/30"
                        style={{ left: m.x + m.w }}
                      />
                    ))}
                    {/* Today line */}
                    {todayInRange && (
                      <div
                        className="absolute top-0 bottom-0 w-px bg-red-400/60 z-10"
                        style={{ left: todayX }}
                      />
                    )}
                  </div>

                  {/* Rock rows */}
                  {ownerRocks.map(rock => {
                    const startD = dayOffset(rock.createdAt ?? qStart, qStart, totalDays);
                    const endD = dayOffset(rock.deadline ?? qEnd, qStart, totalDays);
                    const barX = startD * DAY_W;
                    const barW = Math.max((endD - startD) * DAY_W, DAY_W * 2);
                    const progressW = barW * (rock.progress / 100);

                    const rockMilestones = milestones.filter(m => m.rockId === rock.id);

                    return (
                      <div
                        key={rock.id}
                        className="relative border-b border-border/20 hover:bg-muted/10 transition-colors"
                        style={{ height: ROW_H }}
                      >
                        {/* Month grid lines */}
                        {monthOffsets.map(m => (
                          <div
                            key={m.label}
                            className="absolute top-0 bottom-0 border-r border-border/20"
                            style={{ left: m.x + m.w }}
                          />
                        ))}

                        {/* Today line */}
                        {todayInRange && (
                          <div
                            className="absolute top-0 bottom-0 w-px bg-red-500 z-10"
                            style={{ left: todayX }}
                          />
                        )}

                        {/* Bar background (planned) */}
                        <div
                          className="absolute rounded-full bg-gray-100 border border-gray-300"
                          style={{
                            left: barX,
                            top: BAR_TOP,
                            width: barW,
                            height: BAR_H,
                          }}
                        />

                        {/* Progress fill */}
                        {progressW > 0 && (
                          <div
                            className={cn("absolute rounded-full opacity-85 transition-all duration-700", getOwnerBarColor(owner))}
                            style={{
                              left: barX,
                              top: BAR_TOP,
                              width: progressW,
                              height: BAR_H,
                            }}
                          />
                        )}

                        {/* Milestone diamonds */}
                        {rockMilestones.map(ms => {
                          const msX = dayOffset(ms.targetDate, qStart, totalDays) * DAY_W;
                          const isCompleted = ms.status === "Complete";
                          return (
                            <div
                              key={ms.id}
                              className={cn(
                                "absolute z-20 cursor-pointer transition-transform hover:scale-125",
                                "w-3 h-3 rotate-45 border-2",
                                isCompleted
                                  ? "bg-violet-500 border-violet-600"
                                  : "bg-white border-violet-500"
                              )}
                              style={{
                                left: msX - 6,
                                top: BAR_TOP + BAR_H / 2 - 6,
                              }}
                              title={`${ms.description}${ms.targetDate ? ` — ${formatDateShort(ms.targetDate)}` : ""}${isCompleted ? " ✓" : ""}`}
                            />
                          );
                        })}

                        {/* Deadline marker */}
                        {rock.deadline && (
                          <div
                            className="absolute z-10 w-0.5 bg-gray-400/60 rounded-full"
                            style={{
                              left: dayOffset(rock.deadline, qStart, totalDays) * DAY_W,
                              top: BAR_TOP - 4,
                              height: BAR_H + 8,
                            }}
                            title={`Deadline: ${formatDateShort(rock.deadline)}`}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}

              {/* Bottom padding */}
              <div style={{ height: 16 }} />
            </div>
          </div>
        </div>

        {/* Footer: today date */}
        {todayInRange && (
          <div className="px-5 py-2.5 bg-muted/20 border-t border-border flex items-center gap-2">
            <div className="w-px h-3.5 bg-red-500" />
            <span className="text-xs text-muted-foreground">
              Today is <span className="font-medium text-foreground">{formatDateShort(today)}</span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

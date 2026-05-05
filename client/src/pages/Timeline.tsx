import { trpc } from "@/lib/trpc";
import { useActiveQuarter } from "@/contexts/QuarterContext";
import { cn, formatDateShort, getOwnerBarColor, getOwnerTextColor, getStatusBadgeClasses, getProgressColor } from "@/lib/utils";
import type { RockStatus } from "@/lib/utils";

const Q1_START = new Date("2026-01-01");
const Q1_END = new Date("2026-03-31");
const TOTAL_DAYS = Math.ceil((Q1_END.getTime() - Q1_START.getTime()) / (1000 * 60 * 60 * 24));

const MONTHS = [
  { label: "January", days: 31, start: 0 },
  { label: "February", days: 28, start: 31 },
  { label: "March", days: 31, start: 59 },
];

function dayOffset(date: Date | string | null | undefined): number {
  if (!date) return 0;
  const d = typeof date === "string" ? new Date(date) : date;
  const diff = Math.ceil((d.getTime() - Q1_START.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(0, Math.min(diff, TOTAL_DAYS));
}

function pct(days: number) {
  return (days / TOTAL_DAYS) * 100;
}

export default function Timeline() {
  const { activeQuarter } = useActiveQuarter();
  const { data, isLoading } = trpc.dashboard.teamStats.useQuery({ quarter: activeQuarter });
  const today = new Date();
  const todayOffset = pct(dayOffset(today));

  if (isLoading) {
    return (
      <div className="p-6 lg:p-8 space-y-6">
        <div className="h-8 w-48 shimmer rounded-lg" />
        <div className="h-96 shimmer rounded-2xl" />
      </div>
    );
  }

  const rocks = data?.rocks ?? [];
  const grouped = ["Jack", "Darko", "Daniel"].map(owner => ({
    owner,
    rocks: rocks.filter(r => r.owner === owner),
  }));

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-foreground tracking-tight">Timeline</h1>
        <p className="text-sm text-muted-foreground mt-0.5">{activeQuarter} — January through March</p>
      </div>

      <div className="bg-white rounded-2xl border border-border shadow-sm overflow-hidden">
        {/* Month headers */}
        <div className="flex border-b border-border bg-muted/30">
          <div className="w-48 lg:w-64 flex-shrink-0 px-4 py-3 border-r border-border">
            <span className="text-xs font-semibold text-muted-foreground">Rock</span>
          </div>
          <div className="flex-1 flex">
            {MONTHS.map(m => (
              <div
                key={m.label}
                className="border-r border-border/50 last:border-r-0 px-3 py-3"
                style={{ width: `${pct(m.days)}%` }}
              >
                <span className="text-xs font-semibold text-muted-foreground">{m.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Grid lines + today marker */}
        {grouped.map(({ owner, rocks: ownerRocks }) => (
          <div key={owner}>
            {/* Owner row */}
            <div className={cn("flex items-center border-b border-border/30 px-4 py-2", 
              owner === "Jack" ? "bg-blue-50/40" : owner === "Darko" ? "bg-green-50/40" : "bg-orange-50/40"
            )}>
              <div className="w-48 lg:w-64 flex-shrink-0 flex items-center gap-2">
                <div className={cn("w-5 h-5 rounded-md flex items-center justify-center text-white text-xs font-bold", getOwnerBarColor(owner))}>
                  {owner[0]}
                </div>
                <span className={cn("text-xs font-bold", getOwnerTextColor(owner))}>{owner}</span>
              </div>
              <div className="flex-1" />
            </div>

            {/* Rock rows */}
            {ownerRocks.map(rock => {
              const startDay = dayOffset(rock.createdAt ?? Q1_START);
              const endDay = dayOffset(rock.deadline ?? Q1_END);
              const barStart = pct(startDay);
              const barWidth = pct(endDay - startDay);
              const progressWidth = barWidth * (rock.progress / 100);

              return (
                <div key={rock.id} className="flex items-center border-b border-border/20 hover:bg-muted/20 transition-colors group">
                  <div className="w-48 lg:w-64 flex-shrink-0 px-4 py-3 border-r border-border/20">
                    <p className="text-xs font-medium text-foreground truncate">{rock.title}</p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className={cn("text-xs px-1.5 py-0.5 rounded-full border", getStatusBadgeClasses(rock.status as RockStatus))}>
                        {rock.status}
                      </span>
                      <span className="text-xs text-muted-foreground">{rock.progress}%</span>
                    </div>
                  </div>
                  <div className="flex-1 relative h-12 overflow-hidden">
                    {/* Month grid lines */}
                    {MONTHS.map(m => (
                      <div
                        key={m.label}
                        className="absolute top-0 bottom-0 border-r border-border/20"
                        style={{ left: `${pct(m.start + m.days)}%` }}
                      />
                    ))}
                    {/* Today line */}
                    {todayOffset >= 0 && todayOffset <= 100 && (
                      <div
                        className="absolute top-0 bottom-0 w-px bg-red-400 z-10"
                        style={{ left: `${todayOffset}%` }}
                      />
                    )}
                    {/* Rock bar background */}
                    <div
                      className="absolute top-3 h-6 rounded-full bg-gray-100 border border-gray-200"
                      style={{ left: `${barStart}%`, width: `${Math.max(barWidth, 1)}%` }}
                    />
                    {/* Progress fill */}
                    <div
                      className={cn("absolute top-3 h-6 rounded-full transition-all duration-700", getOwnerBarColor(owner))}
                      style={{ left: `${barStart}%`, width: `${progressWidth}%`, opacity: 0.8 }}
                    />
                    {/* Milestone markers */}
                    {data?.milestones
                      ?.filter(m => m.rockId === rock.id)
                      .map(m => {
                        const mOffset = pct(dayOffset(m.targetDate));
                        return (
                          <div
                            key={m.id}
                            className="absolute top-2 w-3 h-3 rounded-full bg-white border-2 border-primary z-20 -translate-x-1/2 cursor-pointer"
                            style={{ left: `${mOffset}%` }}
                            title={`${m.description} — ${formatDateShort(m.targetDate)}`}
                          />
                        );
                      })}
                  </div>
                </div>
              );
            })}
          </div>
        ))}

        {/* Legend */}
        <div className="px-5 py-3 bg-muted/20 border-t border-border flex items-center gap-6 flex-wrap">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-white border-2 border-primary" />
            <span className="text-xs text-muted-foreground">Milestone</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-px h-4 bg-red-400" />
            <span className="text-xs text-muted-foreground">Today ({formatDateShort(today)})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-8 h-3 rounded-full bg-gray-200" />
            <span className="text-xs text-muted-foreground">Planned duration</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-8 h-3 rounded-full bg-primary/70" />
            <span className="text-xs text-muted-foreground">Progress</span>
          </div>
        </div>
      </div>
    </div>
  );
}

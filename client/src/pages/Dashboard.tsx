import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Link } from "wouter";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  RefreshCw,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  cn,
  formatDate,
  formatDateShort,
  daysUntil,
  getProgressColor,
  getProgressTextColor,
  getStatusBadgeClasses,
  getOwnerAccentBg,
  getOwnerTextColor,
  getOwnerBarColor,
} from "@/lib/utils";
import type { RockStatus } from "@/lib/utils";
import { useActiveQuarter } from "@/contexts/QuarterContext";

function ProgressBar({ value, color, className }: { value: number; color: string; className?: string }) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setWidth(value), 100);
    return () => clearTimeout(t);
  }, [value]);
  return (
    <div className={cn("h-2 rounded-full bg-gray-100 overflow-hidden", className)}>
      <div
        className={cn("h-full rounded-full transition-all duration-700 ease-out", color)}
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

function StatusDot({ progress, status }: { progress: number; status: RockStatus }) {
  if (status === "Completed" || progress >= 75) return <span className="w-2.5 h-2.5 rounded-full bg-green-500 flex-shrink-0" />;
  if (status === "At Risk" || progress < 50) return <span className="w-2.5 h-2.5 rounded-full bg-red-500 flex-shrink-0" />;
  return <span className="w-2.5 h-2.5 rounded-full bg-yellow-500 flex-shrink-0" />;
}

const QUARTERS = ["Q1 2026", "Q2 2026", "Q3 2026", "Q4 2026"] as const;

export default function Dashboard() {
  const { activeQuarter: globalActiveQuarter } = useActiveQuarter();
  const [selectedQuarter, setSelectedQuarter] = useState<string | null>(null);
  const displayQuarter = selectedQuarter ?? globalActiveQuarter;
  const { data, isLoading, refetch } = trpc.dashboard.teamStats.useQuery({ quarter: displayQuarter });

  const now = new Date();
  const lastUpdated = now.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", hour12: true });

  if (isLoading) {
    return (
      <div className="p-6 lg:p-8 space-y-6">
        <div className="h-8 w-64 shimmer rounded-lg" />
        <div className="h-24 shimmer rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[1, 2, 3].map(i => <div key={i} className="h-64 shimmer rounded-2xl" />)}
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { teamProgress, memberStats, upcomingMilestones, atRiskRocks } = data;

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Team Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            Last updated: {lastUpdated}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Quarter switcher */}
          <div className="hidden sm:flex items-center gap-0.5 p-0.5 bg-muted rounded-lg border border-border">
            {QUARTERS.map(q => (
              <button
                key={q}
                onClick={() => setSelectedQuarter(q === globalActiveQuarter ? null : q)}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-medium transition-all",
                  displayQuarter === q
                    ? "bg-white text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {q.replace(" 2026", "")}
                {q === globalActiveQuarter && displayQuarter === q && (
                  <span className="ml-1 inline-block w-1 h-1 rounded-full bg-primary align-middle" />
                )}
              </button>
            ))}
          </div>
          <button
            onClick={() => refetch()}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground px-3 py-1.5 rounded-lg border border-border hover:bg-muted transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {/* Team Progress Banner */}
      <div className="bg-white rounded-2xl border border-border p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold text-foreground">Outrider Digital — {displayQuarter}</span>
          </div>
          <span className={cn("text-2xl font-bold tabular-nums", getProgressTextColor(teamProgress))}>
            {teamProgress}%
          </span>
        </div>
        <ProgressBar value={teamProgress} color={getProgressColor(teamProgress)} className="h-3" />
        <div className="flex items-center justify-between mt-2">
          <span className="text-xs text-muted-foreground">Team Overall Progress</span>
          <span className="text-xs text-muted-foreground">{data.rocks.length} rocks tracked</span>
        </div>
      </div>

      {/* Member Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {memberStats.map(({ owner, rocks: memberRocks, progress }) => (
          <div
            key={owner}
            className={cn(
              "bg-white rounded-2xl border shadow-sm overflow-hidden",
              owner === "Jack" ? "border-blue-200" : owner === "Darko" ? "border-green-200" : "border-orange-200"
            )}
          >
            {/* Card header */}
            <div className={cn("px-5 py-4 border-b", getOwnerAccentBg(owner))}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center text-white text-sm font-bold", getOwnerBarColor(owner))}>
                    {owner[0]}
                  </div>
                  <div>
                    <p className={cn("text-sm font-bold", getOwnerTextColor(owner))}>{owner}</p>
                    <p className="text-xs text-muted-foreground">{memberRocks.length} rocks</p>
                  </div>
                </div>
                <span className={cn("text-xl font-bold tabular-nums", getProgressTextColor(progress))}>
                  {progress}%
                </span>
              </div>
              <ProgressBar value={progress} color={getOwnerBarColor(owner)} />
            </div>

            {/* Rock list */}
            <div className="px-4 py-3 space-y-2">
              {memberRocks.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">No rocks this quarter</p>
              ) : (
                memberRocks.map(rock => (
                  <Link key={rock.id} href="/rocks">
                    <div className="flex items-center gap-2.5 p-2.5 rounded-lg hover:bg-muted/60 transition-colors cursor-pointer group">
                      <StatusDot progress={rock.progress} status={rock.status as RockStatus} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-foreground truncate group-hover:text-primary transition-colors">
                          {rock.title}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="flex-1 h-1 rounded-full bg-gray-100 overflow-hidden">
                            <div
                              className={cn("h-full rounded-full transition-all duration-500", getProgressColor(rock.progress))}
                              style={{ width: `${rock.progress}%` }}
                            />
                          </div>
                          <span className={cn("text-xs font-semibold tabular-nums flex-shrink-0", getProgressTextColor(rock.progress))}>
                            {rock.progress}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))
              )}
            </div>

            {/* Card footer */}
            <div className="px-4 pb-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{memberRocks.filter(r => r.status === "Completed").length} of {memberRocks.length} complete</span>
                <span className={cn("font-medium", memberRocks.some(r => r.status === "At Risk") ? "text-red-600" : "text-green-600")}>
                  {memberRocks.some(r => r.status === "At Risk") ? "⚠ At Risk" : "✓ On Track"}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Upcoming Milestones */}
        <div className="bg-white rounded-2xl border border-border p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">Upcoming Milestones</h2>
            <span className="ml-auto text-xs text-muted-foreground">Next 14 days</span>
          </div>
          {!upcomingMilestones || upcomingMilestones.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircle2 className="w-8 h-8 text-green-400 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No milestones due in the next 14 days</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {upcomingMilestones.map(m => {
                const days = daysUntil(m.targetDate);
                const rock = data.rocks.find(r => r.id === m.rockId);
                return (
                  <div key={m.id} className="flex items-start gap-3 p-3 rounded-xl bg-muted/40 hover:bg-muted/70 transition-colors">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Calendar className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">{m.description}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {rock?.owner} · {formatDateShort(m.targetDate)}
                      </p>
                    </div>
                    <span className={cn(
                      "text-xs font-semibold flex-shrink-0 px-2 py-0.5 rounded-full",
                      days <= 3 ? "bg-red-50 text-red-600" : days <= 7 ? "bg-yellow-50 text-yellow-600" : "bg-blue-50 text-blue-600"
                    )}>
                      {days}d
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* At-Risk Rocks */}
        <div className="bg-white rounded-2xl border border-border p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="w-4 h-4 text-red-500" />
            <h2 className="text-sm font-semibold text-foreground">At-Risk Rocks</h2>
            {atRiskRocks && atRiskRocks.length > 0 && (
              <span className="ml-auto text-xs bg-red-50 text-red-600 font-semibold px-2 py-0.5 rounded-full">
                {atRiskRocks.length} flagged
              </span>
            )}
          </div>
          {!atRiskRocks || atRiskRocks.length === 0 ? (
            <div className="text-center py-8">
              <TrendingUp className="w-8 h-8 text-green-400 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">All rocks are on track!</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {atRiskRocks.slice(0, 4).map(rock => (
                <Link key={rock.id} href="/at-risk">
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-red-50/60 border border-red-100 hover:bg-red-50 transition-colors cursor-pointer">
                    <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">{rock.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {rock.owner} · {rock.progress}% complete · {formatRelativeDate(rock.deadline)}
                      </p>
                    </div>
                    <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full border flex-shrink-0", getStatusBadgeClasses(rock.status as RockStatus))}>
                      {rock.status}
                    </span>
                  </div>
                </Link>
              ))}
              {atRiskRocks.length > 4 && (
                <Link href="/at-risk">
                  <p className="text-xs text-center text-primary hover:underline cursor-pointer py-1">
                    +{atRiskRocks.length - 4} more at-risk rocks →
                  </p>
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function formatRelativeDate(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  const days = Math.ceil((d.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return "due today";
  return `${days}d left`;
}

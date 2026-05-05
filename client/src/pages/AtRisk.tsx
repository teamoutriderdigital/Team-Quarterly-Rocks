import { trpc } from "@/lib/trpc";
import { useActiveQuarter } from "@/contexts/QuarterContext";
import { AlertTriangle, Clock, TrendingDown, CheckCircle2 } from "lucide-react";
import {
  cn,
  formatDate,
  formatRelativeDate,
  getStatusBadgeClasses,
  getProgressColor,
  getProgressTextColor,
  getOwnerBarColor,
  getOwnerTextColor,
  getOwnerAccentBg,
} from "@/lib/utils";
import type { RockStatus } from "@/lib/utils";


function RiskCard({ rock }: { rock: any }) {
  const daysLeft = rock.deadline
    ? Math.ceil((new Date(rock.deadline).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
    : null;

  const riskLevel =
    rock.status === "At Risk" || (daysLeft !== null && daysLeft < 0)
      ? "critical"
      : daysLeft !== null && daysLeft <= 14 && rock.progress < 50
      ? "high"
      : "medium";

  return (
    <div className={cn(
      "bg-white rounded-2xl border shadow-sm p-5 space-y-4",
      riskLevel === "critical" ? "border-red-200" : riskLevel === "high" ? "border-orange-200" : "border-yellow-200"
    )}>
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <span className={cn(
              "text-xs font-bold px-2 py-0.5 rounded-full",
              riskLevel === "critical" ? "bg-red-100 text-red-700" :
              riskLevel === "high" ? "bg-orange-100 text-orange-700" : "bg-yellow-100 text-yellow-700"
            )}>
              {riskLevel === "critical" ? "⚠ Critical" : riskLevel === "high" ? "⚠ High Risk" : "⚠ At Risk"}
            </span>
            <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full border", getStatusBadgeClasses(rock.status as RockStatus))}>
              {rock.status}
            </span>
          </div>
          <h3 className="text-sm font-semibold text-foreground">{rock.title}</h3>
        </div>
        <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0", getOwnerBarColor(rock.owner))}>
          {rock.owner[0]}
        </div>
      </div>

      {/* Progress */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs text-muted-foreground">Progress</span>
          <span className={cn("text-sm font-bold tabular-nums", getProgressTextColor(rock.progress))}>
            {rock.progress}%
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-gray-100 overflow-hidden">
          <div
            className={cn("h-full rounded-full transition-all duration-700", getProgressColor(rock.progress))}
            style={{ width: `${rock.progress}%` }}
          />
        </div>
      </div>

      {/* Risk details */}
      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 rounded-xl bg-muted/40">
          <div className="flex items-center gap-1.5 mb-1">
            <Clock className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Deadline</span>
          </div>
          <p className={cn("text-xs font-semibold", daysLeft !== null && daysLeft < 0 ? "text-red-600" : daysLeft !== null && daysLeft <= 7 ? "text-orange-600" : "text-foreground")}>
            {rock.deadline ? formatDate(rock.deadline) : "No deadline"}
          </p>
          {daysLeft !== null && (
            <p className={cn("text-xs mt-0.5", daysLeft < 0 ? "text-red-500" : "text-muted-foreground")}>
              {formatRelativeDate(rock.deadline)}
            </p>
          )}
        </div>
        <div className="p-3 rounded-xl bg-muted/40">
          <div className="flex items-center gap-1.5 mb-1">
            <TrendingDown className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Expected</span>
          </div>
          <p className="text-xs font-semibold text-foreground">
            {rock.deadline
              ? `${Math.round(
                  Math.min(100, Math.max(0,
                    ((new Date().getTime() - new Date("2026-01-01").getTime()) /
                    (new Date(rock.deadline).getTime() - new Date("2026-01-01").getTime())) * 100
                  ))
                )}% by now`
              : "—"}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {rock.progress < 25 ? "Significantly behind" : rock.progress < 50 ? "Behind pace" : "Slightly behind"}
          </p>
        </div>
      </div>

      {/* Owner */}
      <div className={cn("flex items-center gap-2 px-3 py-2 rounded-xl border", getOwnerAccentBg(rock.owner))}>
        <div className={cn("w-5 h-5 rounded-md flex items-center justify-center text-white text-xs font-bold", getOwnerBarColor(rock.owner))}>
          {rock.owner[0]}
        </div>
        <span className={cn("text-xs font-semibold", getOwnerTextColor(rock.owner))}>{rock.owner}</span>
        <span className="text-xs text-muted-foreground ml-auto">Rock Owner</span>
      </div>
    </div>
  );
}

export default function AtRisk() {
  const { activeQuarter } = useActiveQuarter();
  const { data, isLoading } = trpc.dashboard.teamStats.useQuery({ quarter: activeQuarter });

  const atRiskRocks = data?.atRiskRocks ?? [];
  const allRocks = data?.rocks ?? [];

  if (isLoading) {
    return (
      <div className="p-6 lg:p-8 space-y-6">
        <div className="h-8 w-48 shimmer rounded-lg" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map(i => <div key={i} className="h-64 shimmer rounded-2xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">At-Risk Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{activeQuarter} · Rocks requiring immediate attention</p>
        </div>
        {atRiskRocks.length > 0 && (
          <div className="flex items-center gap-2 px-4 py-2 bg-red-50 border border-red-200 rounded-xl">
            <AlertTriangle className="w-4 h-4 text-red-500" />
            <span className="text-sm font-semibold text-red-700">{atRiskRocks.length} at risk</span>
          </div>
        )}
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Rocks", value: allRocks.length, color: "text-foreground", bg: "bg-white" },
          { label: "On Track", value: allRocks.filter(r => r.status === "In Progress" && r.progress >= 50).length, color: "text-green-700", bg: "bg-green-50 border-green-200" },
          { label: "At Risk", value: atRiskRocks.length, color: "text-red-700", bg: "bg-red-50 border-red-200" },
          { label: "Completed", value: allRocks.filter(r => r.status === "Completed").length, color: "text-blue-700", bg: "bg-blue-50 border-blue-200" },
        ].map(stat => (
          <div key={stat.label} className={cn("rounded-2xl border p-4 shadow-sm", stat.bg)}>
            <p className="text-xs text-muted-foreground">{stat.label}</p>
            <p className={cn("text-3xl font-bold mt-1 tabular-nums", stat.color)}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* At-risk rocks grid */}
      {atRiskRocks.length === 0 ? (
        <div className="bg-white rounded-2xl border border-green-200 p-12 text-center shadow-sm">
          <CheckCircle2 className="w-12 h-12 text-green-400 mx-auto mb-3" />
          <h2 className="text-base font-semibold text-foreground mb-1">All rocks are on track!</h2>
          <p className="text-sm text-muted-foreground">No rocks are currently flagged as at-risk. Keep up the great work!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {atRiskRocks.map(rock => <RiskCard key={rock.id} rock={rock} />)}
        </div>
      )}
    </div>
  );
}

import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";
import {
  ChevronDown,
  ChevronUp,
  CheckSquare,
  Square,
  Calendar,
  MessageSquare,
  Target,
  Plus,
  Send,
} from "lucide-react";
import {
  cn,
  formatDate,
  formatDateShort,
  formatTimestamp,
  getProgressColor,
  getProgressTextColor,
  getStatusBadgeClasses,
  getMilestoneStatusClasses,
  getOwnerAccentBg,
  getOwnerTextColor,
  getOwnerBarColor,
  renderMentions,
} from "@/lib/utils";
import type { RockStatus, MilestoneStatus } from "@/lib/utils";
import { useActiveQuarter } from "@/contexts/QuarterContext";

const OWNERS = ["All", "Jack", "Darko", "Daniel"] as const;
const STATUSES = ["All", "Not Started", "In Progress", "At Risk", "Completed"] as const;

function ProgressBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
      <div className={cn("h-full rounded-full transition-all duration-700", color)} style={{ width: `${value}%` }} />
    </div>
  );
}

function RockCard({ rock }: { rock: any }) {
  const [expanded, setExpanded] = useState(false);
  const [comment, setComment] = useState("");
  const { user } = useAuth();
  const utils = trpc.useUtils();

  const { data: detail } = trpc.dashboard.rockDetail.useQuery(
    { id: rock.id },
    { enabled: expanded }
  );

  const toggleSubtask = trpc.subtasks.toggle.useMutation({
    onMutate: async ({ id, completed }) => {
      await utils.dashboard.rockDetail.cancel({ id: rock.id });
      const prev = utils.dashboard.rockDetail.getData({ id: rock.id });
      if (prev) {
        utils.dashboard.rockDetail.setData({ id: rock.id }, {
          ...prev,
          subtasks: prev.subtasks.map(s => s.id === id ? { ...s, completed } : s),
          progress: Math.round(
            prev.subtasks.map(s => s.id === id ? { ...s, completed } : s).filter(s => s.completed).length /
            prev.subtasks.length * 100
          ),
        });
      }
      return { prev };
    },
    onError: (_, __, ctx) => {
      if (ctx?.prev) utils.dashboard.rockDetail.setData({ id: rock.id }, ctx.prev);
    },
    onSettled: () => {
      utils.dashboard.rockDetail.invalidate({ id: rock.id });
      utils.dashboard.teamStats.invalidate();
    },
  });

  const addComment = trpc.comments.create.useMutation({
    onSuccess: () => {
      setComment("");
      utils.dashboard.rockDetail.invalidate({ id: rock.id });
    },
    onError: () => toast.error("Please sign in to add comments"),
  });

  const updateMilestone = trpc.milestones.update.useMutation({
    onSuccess: () => utils.dashboard.rockDetail.invalidate({ id: rock.id }),
  });

  const progress = detail?.progress ?? rock.progress ?? 0;

  return (
    <div className={cn("bg-white rounded-2xl border shadow-sm overflow-hidden transition-all duration-200", expanded ? "shadow-md" : "hover:shadow-md")}>
      {/* Card header */}
      <div
        className="p-5 cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full border", getStatusBadgeClasses(rock.status as RockStatus))}>
                {rock.status}
              </span>
              <span className="text-xs text-muted-foreground">Due {formatDateShort(rock.deadline)}</span>
            </div>
            <h3 className="text-sm font-semibold text-foreground leading-snug">{rock.title}</h3>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className={cn("text-lg font-bold tabular-nums", getProgressTextColor(progress))}>
              {progress}%
            </span>
            {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
          </div>
        </div>
        <ProgressBar value={progress} color={getProgressColor(progress)} />
        {detail && (
          <p className="text-xs text-muted-foreground mt-2">
            {detail.subtasks.filter(s => s.completed).length}/{detail.subtasks.length} subtasks · {detail.comments.length} comments
          </p>
        )}
      </div>

      {/* Expanded content */}
      {expanded && detail && (
        <div className="border-t border-border">
          {/* SMART Objective */}
          {rock.smartObjective && (
            <div className="px-5 py-4 bg-muted/30">
              <div className="flex items-center gap-1.5 mb-2">
                <Target className="w-3.5 h-3.5 text-primary" />
                <span className="text-xs font-semibold text-foreground">SMART Objective</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{rock.smartObjective}</p>
            </div>
          )}

          {/* Subtasks */}
          <div className="px-5 py-4 border-t border-border/50">
            <h4 className="text-xs font-semibold text-foreground mb-3 flex items-center gap-1.5">
              <CheckSquare className="w-3.5 h-3.5 text-primary" />
              Subtasks ({detail.subtasks.filter(s => s.completed).length}/{detail.subtasks.length})
            </h4>
            <div className="space-y-2">
              {detail.subtasks.map(subtask => (
                <div
                  key={subtask.id}
                  className="flex items-start gap-2.5 p-2.5 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                  onClick={() => toggleSubtask.mutate({ id: subtask.id, completed: !subtask.completed })}
                >
                  {subtask.completed
                    ? <CheckSquare className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                    : <Square className="w-4 h-4 text-gray-300 flex-shrink-0 mt-0.5" />
                  }
                  <div className="flex-1 min-w-0">
                    <p className={cn("text-xs font-medium", subtask.completed ? "line-through text-muted-foreground" : "text-foreground")}>
                      {subtask.name}
                    </p>
                    {subtask.dueDate && (
                      <p className="text-xs text-muted-foreground mt-0.5">Due {formatDateShort(subtask.dueDate)}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Milestones */}
          {detail.milestones.length > 0 && (
            <div className="px-5 py-4 border-t border-border/50">
              <h4 className="text-xs font-semibold text-foreground mb-3 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-primary" />
                Milestones
              </h4>
              <div className="space-y-2">
                {detail.milestones.map(m => (
                  <div key={m.id} className="flex items-center gap-2.5 p-2.5 rounded-lg bg-muted/30">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground">{m.description}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{formatDate(m.targetDate)}</p>
                    </div>
                    <select
                      className={cn("text-xs font-semibold px-2 py-1 rounded-full border cursor-pointer", getMilestoneStatusClasses(m.status as MilestoneStatus))}
                      value={m.status}
                      onClick={e => e.stopPropagation()}
                      onChange={e => updateMilestone.mutate({ id: m.id, status: e.target.value as MilestoneStatus })}
                    >
                      {["Not Started", "In Progress", "Complete", "Missed"].map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Comments */}
          <div className="px-5 py-4 border-t border-border/50">
            <h4 className="text-xs font-semibold text-foreground mb-3 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-primary" />
              Updates & Comments ({detail.comments.length})
            </h4>
            <div className="space-y-3 mb-3 max-h-48 overflow-y-auto">
              {detail.comments.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-3">No comments yet. Add the first update!</p>
              ) : (
                detail.comments.map(c => (
                  <div key={c.id} className="flex gap-2.5">
                    <div className={cn("w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0",
                      c.authorName === "Jack" ? "bg-blue-500" : c.authorName === "Darko" ? "bg-green-500" : "bg-orange-500"
                    )}>
                      {c.authorName[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="text-xs font-semibold text-foreground">{c.authorName}</span>
                        <span className="text-xs text-muted-foreground">{formatTimestamp(c.createdAt)}</span>
                      </div>
                      <p
                        className="text-xs text-foreground/80 leading-relaxed"
                        dangerouslySetInnerHTML={{ __html: renderMentions(c.content) }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
            {user ? (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Enter" && comment.trim()) {
                      addComment.mutate({ rockId: rock.id, content: comment.trim() });
                    }
                  }}
                  placeholder="Add an update... (use @Jack, @Darko, @Daniel)"
                  className="flex-1 text-xs px-3 py-2 rounded-lg border border-border bg-muted/30 focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/50 placeholder:text-muted-foreground"
                />
                <button
                  onClick={() => comment.trim() && addComment.mutate({ rockId: rock.id, content: comment.trim() })}
                  disabled={!comment.trim() || addComment.isPending}
                  className="p-2 rounded-lg bg-primary text-white hover:bg-primary/90 disabled:opacity-50 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground text-center py-2">Sign in to add comments</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Rocks() {
  const { activeQuarter } = useActiveQuarter();
  const [ownerFilter, setOwnerFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");

  const { data: stats, isLoading } = trpc.dashboard.teamStats.useQuery({ quarter: activeQuarter });

  const rocks = stats?.rocks ?? [];
  const filtered = rocks.filter(r => {
    if (ownerFilter !== "All" && r.owner !== ownerFilter) return false;
    if (statusFilter !== "All" && r.status !== statusFilter) return false;
    return true;
  });

  const grouped = ["Jack", "Darko", "Daniel"].map(owner => ({
    owner,
    rocks: filtered.filter(r => r.owner === owner),
  })).filter(g => g.rocks.length > 0 || ownerFilter === "All");

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Rock Cards</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{activeQuarter} · {rocks.length} rocks total</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="flex gap-1.5 bg-white rounded-xl border border-border p-1">
          {OWNERS.map(o => (
            <button
              key={o}
              onClick={() => setOwnerFilter(o)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                ownerFilter === o ? "bg-primary text-white shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              {o}
            </button>
          ))}
        </div>
        <div className="flex gap-1.5 bg-white rounded-xl border border-border p-1">
          {STATUSES.map(s => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                statusFilter === s ? "bg-primary text-white shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              {s === "All" ? "All Status" : s}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="h-40 shimmer rounded-2xl" />)}
        </div>
      ) : (
        <div className="space-y-8">
          {grouped.map(({ owner, rocks: ownerRocks }) => (
            <div key={owner}>
              <div className="flex items-center gap-2.5 mb-4">
                <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold", getOwnerBarColor(owner))}>
                  {owner[0]}
                </div>
                <h2 className={cn("text-sm font-bold", getOwnerTextColor(owner))}>{owner}</h2>
                <span className="text-xs text-muted-foreground">({ownerRocks.length} rocks)</span>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                {ownerRocks.map(rock => <RockCard key={rock.id} rock={rock} />)}
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="text-center py-16 text-muted-foreground">
              <Target className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No rocks match the selected filters</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

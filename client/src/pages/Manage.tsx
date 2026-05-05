import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useActiveQuarter } from "@/contexts/QuarterContext";
import {
  Plus, Pencil, Trash2, ChevronDown, ChevronRight, X,
  Tag, Calendar, User, Building2, CheckSquare, Milestone,
  Search, Filter, SlidersHorizontal, MoreHorizontal,
  AlertCircle, CheckCircle2, Clock, Circle, Zap, Trash,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

// ─── Types ────────────────────────────────────────────────────────────────────

type Owner = "Jack" | "Darko" | "Daniel";
type Quarter = "Q1 2026" | "Q2 2026" | "Q3 2026" | "Q4 2026";
type RockStatus = "Not Started" | "In Progress" | "At Risk" | "Completed";
type RockType = "individual" | "company";
type MilestoneStatus = "Not Started" | "In Progress" | "Complete" | "Missed";

const OWNERS: Owner[] = ["Jack", "Darko", "Daniel"];
const QUARTERS: Quarter[] = ["Q1 2026", "Q2 2026", "Q3 2026", "Q4 2026"];
const STATUSES: RockStatus[] = ["Not Started", "In Progress", "At Risk", "Completed"];
const ROCK_TYPES: { value: RockType; label: string }[] = [
  { value: "individual", label: "Individual" },
  { value: "company", label: "Company" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const OWNER_COLORS: Record<Owner, string> = {
  Jack: "bg-blue-100 text-blue-700 border-blue-200",
  Darko: "bg-emerald-100 text-emerald-700 border-emerald-200",
  Daniel: "bg-orange-100 text-orange-700 border-orange-200",
};

const STATUS_CONFIG: Record<RockStatus, { color: string; icon: React.ElementType; dot: string }> = {
  "Not Started": { color: "bg-gray-100 text-gray-600 border-gray-200", icon: Circle, dot: "bg-gray-400" },
  "In Progress": { color: "bg-blue-100 text-blue-700 border-blue-200", icon: Clock, dot: "bg-blue-500" },
  "At Risk": { color: "bg-yellow-100 text-yellow-700 border-yellow-200", icon: AlertCircle, dot: "bg-yellow-500" },
  "Completed": { color: "bg-green-100 text-green-700 border-green-200", icon: CheckCircle2, dot: "bg-green-500" },
};

const QUARTER_COLORS: Record<Quarter, string> = {
  "Q1 2026": "bg-violet-100 text-violet-700 border-violet-200",
  "Q2 2026": "bg-sky-100 text-sky-700 border-sky-200",
  "Q3 2026": "bg-amber-100 text-amber-700 border-amber-200",
  "Q4 2026": "bg-rose-100 text-rose-700 border-rose-200",
};

function formatDate(d: Date | string | null | undefined): string {
  if (!d) return "";
  return new Date(d).toISOString().split("T")[0];
}

function parseTags(tags: string | null | undefined): string[] {
  if (!tags) return [];
  return tags.split(",").map(t => t.trim()).filter(Boolean);
}

// ─── Rock Form ────────────────────────────────────────────────────────────────

interface RockFormData {
  title: string;
  owner: Owner;
  quarter: Quarter;
  status: RockStatus;
  rockType: RockType;
  smartObjective: string;
  deadline: string;
  notes: string;
  tags: string;
}

const DEFAULT_FORM: RockFormData = {
  title: "",
  owner: "Jack",
  quarter: "Q2 2026",
  status: "Not Started",
  rockType: "individual",
  smartObjective: "",
  deadline: "2026-06-30",
  notes: "",
  tags: "",
};

interface RockFormModalProps {
  open: boolean;
  onClose: () => void;
  initialData?: Partial<RockFormData> & { id?: number };
  mode: "create" | "edit";
}

function RockFormModal({ open, onClose, initialData, mode }: RockFormModalProps) {
  const utils = trpc.useUtils();
  const [form, setForm] = useState<RockFormData>({
    ...DEFAULT_FORM,
    ...initialData,
  });

  const createMutation = trpc.rocks.create.useMutation({
    onSuccess: () => {
      utils.rocks.list.invalidate();
      utils.dashboard.teamStats.invalidate();
      toast.success("Rock created successfully");
      onClose();
    },
    onError: (e) => toast.error(e.message),
  });

  const updateMutation = trpc.rocks.update.useMutation({
    onSuccess: () => {
      utils.rocks.list.invalidate();
      utils.dashboard.teamStats.invalidate();
      toast.success("Rock updated successfully");
      onClose();
    },
    onError: (e) => toast.error(e.message),
  });

  const handleSubmit = () => {
    if (!form.title.trim()) { toast.error("Title is required"); return; }
    if (!form.deadline) { toast.error("Deadline is required"); return; }
    const payload = {
      title: form.title.trim(),
      owner: form.owner,
      quarter: form.quarter,
      status: form.status,
      rockType: form.rockType,
      smartObjective: form.smartObjective || undefined,
      deadline: new Date(form.deadline),
      notes: form.notes || undefined,
      tags: form.tags || undefined,
    };
    if (mode === "create") {
      createMutation.mutate(payload);
    } else if (initialData?.id) {
      updateMutation.mutate({ id: initialData.id, ...payload });
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">
            {mode === "create" ? "Create New Rock" : "Edit Rock"}
          </DialogTitle>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          {/* Title */}
          <div className="space-y-1.5">
            <Label>Title <span className="text-red-500">*</span></Label>
            <Input
              placeholder="e.g. Launch Cold Email System"
              value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
            />
          </div>

          {/* Owner + Quarter */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Owner <span className="text-red-500">*</span></Label>
              <Select value={form.owner} onValueChange={v => setForm(f => ({ ...f, owner: v as Owner }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {OWNERS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Quarter <span className="text-red-500">*</span></Label>
              <Select value={form.quarter} onValueChange={v => setForm(f => ({ ...f, quarter: v as Quarter }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {QUARTERS.map(q => <SelectItem key={q} value={q}>{q}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Status + Type */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v as RockStatus }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Rock Type</Label>
              <Select value={form.rockType} onValueChange={v => setForm(f => ({ ...f, rockType: v as RockType }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ROCK_TYPES.map(rt => <SelectItem key={rt.value} value={rt.value}>{rt.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Deadline */}
          <div className="space-y-1.5">
            <Label>Deadline <span className="text-red-500">*</span></Label>
            <Input
              type="date"
              value={form.deadline}
              onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))}
            />
          </div>

          {/* SMART Objective */}
          <div className="space-y-1.5">
            <Label>SMART Objective</Label>
            <Textarea
              placeholder="Specific, Measurable, Achievable, Relevant, Time-bound description..."
              value={form.smartObjective}
              onChange={e => setForm(f => ({ ...f, smartObjective: e.target.value }))}
              rows={3}
              className="resize-none"
            />
          </div>

          {/* Tags */}
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5"><Tag className="w-3.5 h-3.5" /> Tags</Label>
            <Input
              placeholder="e.g. sales, pipeline, company-rock (comma-separated)"
              value={form.tags}
              onChange={e => setForm(f => ({ ...f, tags: e.target.value }))}
            />
            {form.tags && (
              <div className="flex flex-wrap gap-1.5 mt-1">
                {parseTags(form.tags).map(tag => (
                  <span key={tag} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-primary/10 text-primary font-medium border border-primary/20">
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea
              placeholder="Any additional context or notes..."
              value={form.notes}
              onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              rows={2}
              className="resize-none"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isPending}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={isPending}>
            {isPending ? "Saving..." : mode === "create" ? "Create Rock" : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Subtask & Milestone Manager ──────────────────────────────────────────────

interface SubtaskMilestoneManagerProps {
  rockId: number;
  rockOwner: Owner;
}

function SubtaskMilestoneManager({ rockId, rockOwner }: SubtaskMilestoneManagerProps) {
  const utils = trpc.useUtils();
  const { data: subtasks = [] } = trpc.subtasks.list.useQuery({ rockId });
  const { data: milestones = [] } = trpc.milestones.list.useQuery({ rockId });

  const [newSubtask, setNewSubtask] = useState("");
  const [newSubtaskDue, setNewSubtaskDue] = useState("");
  const [newMilestone, setNewMilestone] = useState("");
  const [newMilestoneDate, setNewMilestoneDate] = useState("");

  const createSubtask = trpc.subtasks.create.useMutation({
    onSuccess: () => { utils.subtasks.list.invalidate({ rockId }); setNewSubtask(""); setNewSubtaskDue(""); },
    onError: (e) => toast.error(e.message),
  });
  const deleteSubtask = trpc.subtasks.delete.useMutation({
    onSuccess: () => utils.subtasks.list.invalidate({ rockId }),
    onError: (e) => toast.error(e.message),
  });
  const createMilestone = trpc.milestones.create.useMutation({
    onSuccess: () => { utils.milestones.list.invalidate({ rockId }); setNewMilestone(""); setNewMilestoneDate(""); },
    onError: (e) => toast.error(e.message),
  });
  const deleteMilestone = trpc.milestones.delete.useMutation({
    onSuccess: () => utils.milestones.list.invalidate({ rockId }),
    onError: (e) => toast.error(e.message),
  });
  const toggleSubtask = trpc.subtasks.toggle.useMutation({
    onSuccess: () => { utils.subtasks.list.invalidate({ rockId }); utils.dashboard.teamStats.invalidate(); },
  });

  const milestoneStatusColors: Record<MilestoneStatus, string> = {
    "Not Started": "text-gray-400",
    "In Progress": "text-blue-500",
    "Complete": "text-green-500",
    "Missed": "text-red-500",
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4 bg-muted/30 rounded-xl border border-border">
      {/* Subtasks */}
      <div>
        <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-1.5">
          <CheckSquare className="w-4 h-4 text-primary" /> Subtasks ({subtasks.length})
        </h4>
        <div className="space-y-1.5 mb-3">
          {subtasks.length === 0 && (
            <p className="text-xs text-muted-foreground italic">No subtasks yet.</p>
          )}
          {subtasks.map(st => (
            <div key={st.id} className="flex items-center gap-2 group">
              <input
                type="checkbox"
                checked={st.completed}
                onChange={e => toggleSubtask.mutate({ id: st.id, completed: e.target.checked })}
                className="w-3.5 h-3.5 rounded accent-primary cursor-pointer"
              />
              <span className={cn("flex-1 text-xs", st.completed && "line-through text-muted-foreground")}>
                {st.name}
              </span>
              {st.dueDate && (
                <span className="text-xs text-muted-foreground hidden group-hover:inline">
                  {new Date(st.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </span>
              )}
              <button
                onClick={() => deleteSubtask.mutate({ id: st.id })}
                className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-red-100 hover:text-red-600 transition-all"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
        <div className="flex gap-1.5">
          <Input
            placeholder="Add subtask..."
            value={newSubtask}
            onChange={e => setNewSubtask(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter" && newSubtask.trim()) {
                createSubtask.mutate({
                  rockId,
                  name: newSubtask.trim(),
                  owner: rockOwner,
                  dueDate: newSubtaskDue ? new Date(newSubtaskDue) : undefined,
                  sortOrder: subtasks.length + 1,
                });
              }
            }}
            className="text-xs h-7"
          />
          <Input
            type="date"
            value={newSubtaskDue}
            onChange={e => setNewSubtaskDue(e.target.value)}
            className="text-xs h-7 w-32"
          />
          <Button
            size="sm"
            variant="outline"
            className="h-7 px-2"
            disabled={!newSubtask.trim() || createSubtask.isPending}
            onClick={() => {
              if (!newSubtask.trim()) return;
              createSubtask.mutate({
                rockId,
                name: newSubtask.trim(),
                owner: rockOwner,
                dueDate: newSubtaskDue ? new Date(newSubtaskDue) : undefined,
                sortOrder: subtasks.length + 1,
              });
            }}
          >
            <Plus className="w-3 h-3" />
          </Button>
        </div>
      </div>

      {/* Milestones */}
      <div>
        <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-1.5">
          <Milestone className="w-4 h-4 text-primary" /> Milestones ({milestones.length})
        </h4>
        <div className="space-y-1.5 mb-3">
          {milestones.length === 0 && (
            <p className="text-xs text-muted-foreground italic">No milestones yet.</p>
          )}
          {milestones.map(m => (
            <div key={m.id} className="flex items-center gap-2 group">
              <span className={cn("w-1.5 h-1.5 rounded-full flex-shrink-0", milestoneStatusColors[m.status as MilestoneStatus]?.replace("text-", "bg-") ?? "bg-gray-400")} />
              <span className="flex-1 text-xs text-foreground">{m.description}</span>
              <span className="text-xs text-muted-foreground">
                {new Date(m.targetDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
              </span>
              <button
                onClick={() => deleteMilestone.mutate({ id: m.id })}
                className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-red-100 hover:text-red-600 transition-all"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
        <div className="flex gap-1.5">
          <Input
            placeholder="Add milestone..."
            value={newMilestone}
            onChange={e => setNewMilestone(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter" && newMilestone.trim() && newMilestoneDate) {
                createMilestone.mutate({ rockId, description: newMilestone.trim(), targetDate: new Date(newMilestoneDate) });
              }
            }}
            className="text-xs h-7"
          />
          <Input
            type="date"
            value={newMilestoneDate}
            onChange={e => setNewMilestoneDate(e.target.value)}
            className="text-xs h-7 w-32"
          />
          <Button
            size="sm"
            variant="outline"
            className="h-7 px-2"
            disabled={!newMilestone.trim() || !newMilestoneDate || createMilestone.isPending}
            onClick={() => {
              if (!newMilestone.trim() || !newMilestoneDate) return;
              createMilestone.mutate({ rockId, description: newMilestone.trim(), targetDate: new Date(newMilestoneDate) });
            }}
          >
            <Plus className="w-3 h-3" />
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Rock Row ─────────────────────────────────────────────────────────────────

interface RockRowProps {
  rock: {
    id: number;
    title: string;
    owner: Owner;
    quarter: Quarter;
    status: RockStatus;
    rockType: RockType;
    deadline: Date;
    tags: string | null;
    smartObjective: string | null;
    notes: string | null;
    archived: boolean;
    manualProgress: number | null;
  };
  isAdmin: boolean;
  isOwner: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

function RockRow({ rock, isAdmin, isOwner, onEdit, onDelete }: RockRowProps) {
  const [expanded, setExpanded] = useState(false);
  const canEdit = isAdmin || isOwner;
  const statusCfg = STATUS_CONFIG[rock.status] ?? STATUS_CONFIG["Not Started"];
  const StatusIcon = statusCfg.icon;
  const tags = parseTags(rock.tags);

  return (
    <div className={cn("border border-border rounded-xl bg-white transition-all", rock.archived && "opacity-60")}>
      {/* Header row */}
      <div className="flex items-center gap-3 px-4 py-3">
        <button
          onClick={() => setExpanded(v => !v)}
          className="p-0.5 rounded hover:bg-muted transition-colors flex-shrink-0"
        >
          {expanded ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
        </button>

        {/* Title + badges */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-foreground truncate">{rock.title}</span>
            {rock.archived && <Badge variant="outline" className="text-xs text-muted-foreground">Archived</Badge>}
          </div>
          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
            {/* Owner */}
            <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border", OWNER_COLORS[rock.owner])}>
              <User className="w-2.5 h-2.5" />{rock.owner}
            </span>
            {/* Quarter */}
            <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border", QUARTER_COLORS[rock.quarter])}>
              {rock.quarter}
            </span>
            {/* Rock type */}
            {rock.rockType === "company" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border bg-purple-100 text-purple-700 border-purple-200">
                <Building2 className="w-2.5 h-2.5" />Company
              </span>
            )}
            {/* Status */}
            <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border", statusCfg.color)}>
              <StatusIcon className="w-2.5 h-2.5" />{rock.status}
            </span>
            {/* Tags */}
            {tags.map(tag => (
              <span key={tag} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-xs bg-muted text-muted-foreground border border-border">
                #{tag}
              </span>
            ))}
          </div>
        </div>

        {/* Deadline */}
        <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground flex-shrink-0">
          <Calendar className="w-3.5 h-3.5" />
          {new Date(rock.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
        </div>

        {/* Actions */}
        {canEdit && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-7 w-7 p-0 flex-shrink-0">
                <MoreHorizontal className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onEdit}>
                <Pencil className="w-3.5 h-3.5 mr-2" />Edit Rock
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {isAdmin && (
                <DropdownMenuItem onClick={onDelete} className="text-red-600 focus:text-red-600">
                  <Trash2 className="w-3.5 h-3.5 mr-2" />Delete Rock
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {/* Expanded: SMART objective + subtask/milestone manager */}
      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-border pt-3">
          {rock.smartObjective && (
            <div className="bg-muted/40 rounded-lg px-3 py-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">SMART Objective</p>
              <p className="text-sm text-foreground leading-relaxed">{rock.smartObjective}</p>
            </div>
          )}
          {rock.notes && (
            <div className="bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
              <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-1">Notes</p>
              <p className="text-sm text-amber-900">{rock.notes}</p>
            </div>
          )}
          <SubtaskMilestoneManager rockId={rock.id} rockOwner={rock.owner} />
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Manage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const { activeQuarter: globalActiveQuarter } = useActiveQuarter();

  // Filters — default the tab to the global active quarter
  const [tabQuarter, setTabQuarter] = useState<Quarter | "All">(
    (globalActiveQuarter as Quarter) ?? "Q2 2026"
  );
  const [filterOwner, setFilterOwner] = useState<Owner | "All">("All");
  const [filterStatus, setFilterStatus] = useState<RockStatus | "All">("All");
  const [filterType, setFilterType] = useState<RockType | "All">("All");
  const [filterTag, setFilterTag] = useState("");
  const [search, setSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);

  // Modals
  const [createOpen, setCreateOpen] = useState(false);
  const [editRock, setEditRock] = useState<null | { id: number; data: Partial<RockFormData> }>(null);
  const [deleteRockId, setDeleteRockId] = useState<number | null>(null);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const utils = trpc.useUtils();

  const { data: allRocks = [], isLoading } = trpc.rocks.list.useQuery({
    quarter: tabQuarter === "All" ? undefined : tabQuarter,
    archived: showArchived ? undefined : false,
  });

  const deleteMutation = trpc.rocks.delete.useMutation({
    onSuccess: () => {
      utils.rocks.list.invalidate();
      utils.dashboard.teamStats.invalidate();
      toast.success("Rock deleted");
      setDeleteRockId(null);
    },
    onError: (e) => toast.error(e.message),
  });

  const setActiveQuarterMutation = trpc.settings.setActiveQuarter.useMutation({
    onSuccess: (res) => {
      utils.settings.getActiveQuarter.invalidate();
      utils.dashboard.teamStats.invalidate();
      toast.success(`${res.quarter} is now the active quarter`);
    },
    onError: (e) => toast.error(e.message),
  });

  const clearAllRocksMutation = trpc.settings.clearAllRocks.useMutation({
    onSuccess: () => {
      utils.rocks.list.invalidate();
      utils.dashboard.teamStats.invalidate();
      utils.settings.getActiveQuarter.invalidate();
      toast.success("All rocks cleared");
      setClearConfirmOpen(false);
    },
    onError: (e) => toast.error(e.message),
  });

  // Collect all tags for filter suggestions
  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    allRocks.forEach(r => parseTags(r.tags).forEach(t => tagSet.add(t)));
    return Array.from(tagSet).sort();
  }, [allRocks]);

  // Apply filters
  const filtered = useMemo(() => {
    return allRocks.filter(r => {
      if (filterOwner !== "All" && r.owner !== filterOwner) return false;
      if (filterStatus !== "All" && r.status !== filterStatus) return false;
      if (filterType !== "All" && r.rockType !== filterType) return false;
      if (filterTag && !parseTags(r.tags).includes(filterTag)) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!r.title.toLowerCase().includes(q) && !(r.smartObjective ?? "").toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [allRocks, filterOwner, filterStatus, filterType, filterTag, search]);

  // Group by quarter if "All" is selected
  const grouped = useMemo(() => {
    if (tabQuarter !== "All") return { [tabQuarter]: filtered };
    const groups: Record<string, typeof filtered> = {};
    filtered.forEach(r => {
      if (!groups[r.quarter]) groups[r.quarter] = [];
      groups[r.quarter].push(r);
    });
    return groups;
  }, [filtered, tabQuarter]);

  const activeFiltersCount = [
    filterOwner !== "All",
    filterStatus !== "All",
    filterType !== "All",
    !!filterTag,
  ].filter(Boolean).length;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Manage Rocks</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Create, edit, and organise rocks across all quarters. Manage subtasks, milestones, tags, and deadlines.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {isAdmin && (
            <>
              <Button onClick={() => setCreateOpen(true)} className="gap-1.5">
                <Plus className="w-4 h-4" />New Rock
              </Button>
              <Button
                variant="outline"
                className="gap-1.5 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                onClick={() => setClearConfirmOpen(true)}
              >
                <Trash className="w-4 h-4" />Clear All
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Quarter Tabs + Set Active Quarter */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-1 p-1 bg-muted rounded-xl">
          {(["All", ...QUARTERS] as const).map(q => (
            <button
              key={q}
              onClick={() => setTabQuarter(q)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-sm font-medium transition-all",
                tabQuarter === q
                  ? "bg-white text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {q}
            </button>
          ))}
        </div>
        {isAdmin && tabQuarter !== "All" && tabQuarter !== globalActiveQuarter && (
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 border-primary/30 text-primary hover:bg-primary/5"
            disabled={setActiveQuarterMutation.isPending}
            onClick={() => setActiveQuarterMutation.mutate({ quarter: tabQuarter as Quarter })}
          >
            <Zap className="w-3.5 h-3.5" />
            Set {tabQuarter} as Active
          </Button>
        )}
        {tabQuarter !== "All" && tabQuarter === globalActiveQuarter && (
          <span className="flex items-center gap-1.5 text-xs font-semibold text-primary px-2.5 py-1 rounded-full bg-primary/8 border border-primary/20">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            Active Quarter
          </span>
        )}
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Search */}
        <div className="relative flex-1 min-w-48 max-w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input
            placeholder="Search rocks..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-8 h-8 text-sm"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2">
              <X className="w-3.5 h-3.5 text-muted-foreground hover:text-foreground" />
            </button>
          )}
        </div>

        {/* Owner filter */}
        <Select value={filterOwner} onValueChange={v => setFilterOwner(v as Owner | "All")}>
          <SelectTrigger className="h-8 w-32 text-sm">
            <User className="w-3.5 h-3.5 mr-1.5 text-muted-foreground" />
            <SelectValue placeholder="Owner" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Owners</SelectItem>
            {OWNERS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
          </SelectContent>
        </Select>

        {/* Status filter */}
        <Select value={filterStatus} onValueChange={v => setFilterStatus(v as RockStatus | "All")}>
          <SelectTrigger className="h-8 w-36 text-sm">
            <Filter className="w-3.5 h-3.5 mr-1.5 text-muted-foreground" />
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Statuses</SelectItem>
            {STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>

        {/* Type filter */}
        <Select value={filterType} onValueChange={v => setFilterType(v as RockType | "All")}>
          <SelectTrigger className="h-8 w-36 text-sm">
            <SlidersHorizontal className="w-3.5 h-3.5 mr-1.5 text-muted-foreground" />
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Types</SelectItem>
            <SelectItem value="individual">Individual</SelectItem>
            <SelectItem value="company">Company</SelectItem>
          </SelectContent>
        </Select>

        {/* Tag filter */}
        {allTags.length > 0 && (
          <Select value={filterTag || "All"} onValueChange={v => setFilterTag(v === "All" ? "" : v)}>
            <SelectTrigger className="h-8 w-36 text-sm">
              <Tag className="w-3.5 h-3.5 mr-1.5 text-muted-foreground" />
              <SelectValue placeholder="Tag" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All Tags</SelectItem>
              {allTags.map(t => <SelectItem key={t} value={t}>#{t}</SelectItem>)}
            </SelectContent>
          </Select>
        )}

        {/* Show archived toggle */}
        <button
          onClick={() => setShowArchived(v => !v)}
          className={cn(
            "h-8 px-3 rounded-lg text-sm font-medium border transition-all",
            showArchived
              ? "bg-muted text-foreground border-border"
              : "text-muted-foreground border-border hover:bg-muted"
          )}
        >
          {showArchived ? "Hide Archived" : "Show Archived"}
        </button>

        {/* Clear filters */}
        {activeFiltersCount > 0 && (
          <button
            onClick={() => { setFilterOwner("All"); setFilterStatus("All"); setFilterType("All"); setFilterTag(""); }}
            className="h-8 px-3 rounded-lg text-sm font-medium text-red-600 border border-red-200 hover:bg-red-50 transition-all flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" />Clear ({activeFiltersCount})
          </button>
        )}
      </div>

      {/* Results summary */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Showing <span className="font-semibold text-foreground">{filtered.length}</span> rock{filtered.length !== 1 ? "s" : ""}
          {tabQuarter !== "All" && <> in <span className="font-semibold text-foreground">{tabQuarter}</span></>}
        </p>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          {OWNERS.map(o => {
            const count = filtered.filter(r => r.owner === o).length;
            return count > 0 ? (
              <span key={o} className={cn("px-2 py-0.5 rounded-full font-medium border", OWNER_COLORS[o])}>
                {o}: {count}
              </span>
            ) : null;
          })}
        </div>
      </div>

      {/* Rocks list */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <SlidersHorizontal className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No rocks match your filters</p>
          <p className="text-sm mt-1">Try adjusting the quarter, owner, or status filters</p>
        </div>
      ) : (
        Object.entries(grouped).map(([quarter, rocks]) => (
          <div key={quarter}>
            {tabQuarter === "All" && (
              <div className="flex items-center gap-3 mb-3">
                <span className={cn("px-3 py-1 rounded-full text-xs font-semibold border", QUARTER_COLORS[quarter as Quarter] ?? "bg-muted text-muted-foreground border-border")}>
                  {quarter}
                </span>
                <div className="flex-1 h-px bg-border" />
                <span className="text-xs text-muted-foreground">{rocks.length} rocks</span>
              </div>
            )}
            <div className="space-y-2">
              {rocks.map(rock => (
                <RockRow
                  key={rock.id}
                  rock={rock as any}
                  isAdmin={isAdmin}
                  isOwner={rock.owner === user?.name}
                  onEdit={() => setEditRock({
                    id: rock.id,
                    data: {
                      title: rock.title,
                      owner: rock.owner as Owner,
                      quarter: rock.quarter as Quarter,
                      status: rock.status as RockStatus,
                      rockType: (rock.rockType ?? "individual") as RockType,
                      smartObjective: rock.smartObjective ?? "",
                      deadline: formatDate(rock.deadline),
                      notes: rock.notes ?? "",
                      tags: rock.tags ?? "",
                    },
                  })}
                  onDelete={() => setDeleteRockId(rock.id)}
                />
              ))}
            </div>
          </div>
        ))
      )}

      {/* Create Modal */}
      {createOpen && (
        <RockFormModal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          mode="create"
          initialData={{ quarter: tabQuarter !== "All" ? tabQuarter : "Q2 2026" }}
        />
      )}

      {/* Edit Modal */}
      {editRock && (
        <RockFormModal
          open={!!editRock}
          onClose={() => setEditRock(null)}
          mode="edit"
          initialData={{ id: editRock.id, ...editRock.data }}
        />
      )}

      {/* Clear All Rocks Confirmation */}
      <AlertDialog open={clearConfirmOpen} onOpenChange={open => !open && setClearConfirmOpen(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-red-600">
              <Trash className="w-5 h-5" /> Clear All Rocks
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete <strong>every rock</strong> in the database — all subtasks, milestones, and comments included. This action <strong>cannot be undone</strong>. Are you absolutely sure?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={() => clearAllRocksMutation.mutate()}
              disabled={clearAllRocksMutation.isPending}
            >
              {clearAllRocksMutation.isPending ? "Clearing..." : "Yes, Clear All Rocks"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteRockId !== null} onOpenChange={open => !open && setDeleteRockId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Rock</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the rock and all its subtasks, milestones, and comments. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={() => deleteRockId && deleteMutation.mutate({ id: deleteRockId })}
            >
              Delete Rock
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

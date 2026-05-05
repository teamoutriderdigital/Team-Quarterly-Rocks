import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useActiveQuarter } from "@/contexts/QuarterContext";
import { toast } from "sonner";
import { Copy, Check, Bell, MessageSquare, Send, Loader2 } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import {
  cn,
  formatDateShort,
  getOwnerBarColor,
  getOwnerTextColor,
  getOwnerAccentBg,
  copyToClipboard,
} from "@/lib/utils";


function generateRockReminder(rock: any, milestones: any[]): string {
  const rockMilestones = milestones.filter(m => m.rockId === rock.id);
  const upcoming = rockMilestones.filter(m => {
    if (!m.targetDate) return false;
    const days = Math.ceil((new Date(m.targetDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
    return days >= 0 && days <= 14;
  });

  const statusEmoji =
    rock.status === "Completed" ? "✅" :
    rock.status === "At Risk" ? "🔴" :
    rock.status === "In Progress" ? "🟡" : "⚪";

  let msg = `${statusEmoji} **${rock.title}** — ${rock.progress}% complete\n`;
  msg += `> Owner: @${rock.owner} | Status: ${rock.status}\n`;
  if (rock.deadline) msg += `> Deadline: ${formatDateShort(rock.deadline)}\n`;
  if (upcoming.length > 0) {
    msg += `> 📅 Upcoming milestones:\n`;
    upcoming.forEach(m => {
      msg += `>   • ${m.description} (${formatDateShort(m.targetDate)})\n`;
    });
  }
  return msg;
}

function generateWeeklyReminder(owner: string, rocks: any[], milestones: any[], activeQuarter: string): string {
  const ownerRocks = rocks.filter(r => r.owner === owner);
  const today = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  let msg = `📋 **Weekly Rock Check-In — ${today}**\n\n`;
  msg += `Hey @${owner}! Here's your ${activeQuarter} rock status:\n\n`;

  ownerRocks.forEach(rock => {
    msg += generateRockReminder(rock, milestones) + "\n";
  });

  const atRisk = ownerRocks.filter(r => r.status === "At Risk");
  if (atRisk.length > 0) {
    msg += `⚠️ **Action needed:** ${atRisk.map(r => r.title).join(", ")} need attention.\n\n`;
  }

  msg += `Please update your progress in the Rocks Dashboard. Let's crush these goals! 💪`;
  return msg;
}

function CopyButton({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const success = await copyToClipboard(text);
    if (success) {
      setCopied(true);
      toast.success("Copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error("Failed to copy");
    }
  };

  return (
    <button
      onClick={handleCopy}
      className={cn(
        "flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border transition-all duration-200",
        copied
          ? "bg-green-50 text-green-700 border-green-200"
          : "bg-white text-muted-foreground border-border hover:bg-muted hover:text-foreground"
      )}
    >
      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
      {copied ? "Copied!" : (label ?? "Copy")}
    </button>
  );
}

export default function Reminders() {
  const { activeQuarter } = useActiveQuarter();
  const [selectedOwner, setSelectedOwner] = useState<string>("All");
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const { data, isLoading } = trpc.dashboard.teamStats.useQuery({ quarter: activeQuarter });

  const sendToDiscord = trpc.reminders.sendToDiscord.useMutation({
    onSuccess: (res) => {
      toast.success(`✅ Discord reminder sent for ${res.quarter}!`, {
        description: "All team members have been notified in your Discord channel.",
        duration: 5000,
      });
    },
    onError: (err) => {
      toast.error("Failed to send Discord reminder", {
        description: err.message,
        duration: 6000,
      });
    },
  });

  const rocks = data?.rocks ?? [];
  const milestones = data?.milestones ?? [];
  const owners = ["Jack", "Darko", "Daniel"];

  if (isLoading) {
    return (
      <div className="p-6 lg:p-8 space-y-6">
        <div className="h-8 w-48 shimmer rounded-lg" />
        <div className="space-y-4">
          {[1, 2, 3].map(i => <div key={i} className="h-48 shimmer rounded-2xl" />)}
        </div>
      </div>
    );
  }

  const displayOwners = selectedOwner === "All" ? owners : [selectedOwner];

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-5xl mx-auto">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Reminders</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Pre-written Discord / Slack messages — one-click copy</p>
        </div>
        {isAdmin && (
          <button
            onClick={() => sendToDiscord.mutate()}
            disabled={sendToDiscord.isPending}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 flex-shrink-0 shadow-sm",
              sendToDiscord.isPending
                ? "bg-indigo-100 text-indigo-400 cursor-not-allowed"
                : "bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95"
            )}
          >
            {sendToDiscord.isPending ? (
              <><Loader2 className="w-4 h-4 animate-spin" />Sending...</>
            ) : (
              <><Send className="w-4 h-4" />Send to Discord</>
            )}
          </button>
        )}
      </div>

      {/* Filter */}
      <div className="flex gap-1.5 bg-white rounded-xl border border-border p-1 w-fit">
        {["All", ...owners].map(o => (
          <button
            key={o}
            onClick={() => setSelectedOwner(o)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
              selectedOwner === o ? "bg-primary text-white shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            {o}
          </button>
        ))}
      </div>

      <div className="space-y-6">
        {displayOwners.map(owner => {
          const ownerRocks = rocks.filter(r => r.owner === owner);
          const weeklyMsg = generateWeeklyReminder(owner, rocks, milestones, activeQuarter);

          return (
            <div key={owner} className={cn("bg-white rounded-2xl border shadow-sm overflow-hidden", 
              owner === "Jack" ? "border-blue-200" : owner === "Darko" ? "border-green-200" : "border-orange-200"
            )}>
              {/* Owner header */}
              <div className={cn("px-5 py-4 border-b flex items-center justify-between", getOwnerAccentBg(owner))}>
                <div className="flex items-center gap-2.5">
                  <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold", getOwnerBarColor(owner))}>
                    {owner[0]}
                  </div>
                  <div>
                    <p className={cn("text-sm font-bold", getOwnerTextColor(owner))}>{owner}</p>
                    <p className="text-xs text-muted-foreground">{ownerRocks.length} rocks this quarter</p>
                  </div>
                </div>
                <CopyButton text={weeklyMsg} label="Copy Weekly Update" />
              </div>

              {/* Weekly digest message */}
              <div className="px-5 py-4 border-b border-border/50">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-1.5">
                    <Bell className="w-3.5 h-3.5 text-primary" />
                    <span className="text-xs font-semibold text-foreground">Weekly Check-In Message</span>
                  </div>
                </div>
                <pre className="text-xs text-foreground/80 bg-muted/40 rounded-xl p-4 whitespace-pre-wrap font-mono leading-relaxed border border-border/50 max-h-48 overflow-y-auto">
                  {weeklyMsg}
                </pre>
              </div>

              {/* Per-rock messages */}
              <div className="px-5 py-4">
                <div className="flex items-center gap-1.5 mb-3">
                  <MessageSquare className="w-3.5 h-3.5 text-primary" />
                  <span className="text-xs font-semibold text-foreground">Individual Rock Reminders</span>
                </div>
                <div className="space-y-3">
                  {ownerRocks.map(rock => {
                    const msg = generateRockReminder(rock, milestones);
                    return (
                      <div key={rock.id} className="rounded-xl border border-border/60 overflow-hidden">
                        <div className="flex items-center justify-between px-3 py-2 bg-muted/30 border-b border-border/40">
                          <p className="text-xs font-medium text-foreground truncate flex-1 mr-2">{rock.title}</p>
                          <CopyButton text={msg} />
                        </div>
                        <pre className="text-xs text-foreground/70 px-3 py-2.5 whitespace-pre-wrap font-mono leading-relaxed">
                          {msg}
                        </pre>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Target,
  CalendarRange,
  AlertTriangle,
  Bell,
  FileText,
  Menu,
  Gem,
  Settings2,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { useActiveQuarter } from "@/contexts/QuarterContext";

const NAV_ITEMS = [
  { path: "/", label: "Team Dashboard", icon: LayoutDashboard },
  { path: "/rocks", label: "Rock Cards", icon: Target },
  { path: "/timeline", label: "Timeline", icon: CalendarRange },
  { path: "/at-risk", label: "At Risk", icon: AlertTriangle },
  { path: "/reminders", label: "Reminders", icon: Bell },
  { path: "/digest", label: "Weekly Digest", icon: FileText },
  { path: "/manage", label: "Manage Rocks", icon: Settings2 },
];

interface AppLayoutProps {
  children: React.ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { activeQuarter } = useActiveQuarter();

  const { data: stats } = trpc.dashboard.teamStats.useQuery(
    { quarter: activeQuarter },
    { enabled: !!activeQuarter }
  );
  const atRiskCount = stats?.atRiskRocks?.length ?? 0;

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-60 bg-white border-r border-border flex flex-col transition-transform duration-200 lg:relative lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-5 py-5 border-b border-border">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Gem className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground leading-tight">Rocks Tracker</p>
            <p className="text-xs text-muted-foreground">Outrider Digital</p>
          </div>
        </div>

        {/* Active Quarter badge */}
        <div className="px-4 pt-4 pb-2">
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/8 border border-primary/15">
            <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span className="text-xs font-semibold text-primary">{activeQuarter} — Active</span>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-2 space-y-0.5 overflow-y-auto">
          {NAV_ITEMS.map(({ path, label, icon: Icon }) => {
            const isActive = location === path;
            return (
              <Link
                key={path}
                href={path}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150",
                  isActive
                    ? "bg-primary/10 text-primary font-semibold"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className={cn("w-4 h-4 flex-shrink-0", isActive ? "text-primary" : "")} />
                {label}
                {path === "/at-risk" && atRiskCount > 0 && (
                  <span className="ml-auto text-xs bg-red-100 text-red-600 font-semibold px-1.5 py-0.5 rounded-full min-w-[1.25rem] text-center">
                    {atRiskCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="px-4 py-4 border-t border-border">
          <div className="flex items-center gap-2.5">
            <div className="flex -space-x-1.5">
              {["J", "D", "Da"].map((initial, i) => (
                <div
                  key={i}
                  className={cn(
                    "w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold border-2 border-white",
                    i === 0 ? "bg-blue-500" : i === 1 ? "bg-green-500" : "bg-orange-500"
                  )}
                >
                  {initial[0]}
                </div>
              ))}
            </div>
            <div>
              <p className="text-xs font-medium text-foreground">3 members</p>
              <p className="text-xs text-muted-foreground">Jack · Darko · Daniel</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile header */}
        <header className="lg:hidden flex items-center gap-3 px-4 py-3 bg-white border-b border-border">
          <button
            onClick={() => setMobileOpen(true)}
            className="p-1.5 rounded-lg hover:bg-muted transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <Gem className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold">Rocks Tracker</span>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto bg-background">
          {children}
        </main>
      </div>
    </div>
  );
}

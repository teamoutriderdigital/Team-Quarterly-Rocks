import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type RockStatus = "Not Started" | "In Progress" | "At Risk" | "Completed";
export type MilestoneStatus = "Not Started" | "In Progress" | "Complete" | "Missed";
export type Owner = "Jack" | "Darko" | "Daniel";

export function getStatusBadgeClasses(status: RockStatus): string {
  switch (status) {
    case "Completed": return "bg-green-50 text-green-700 border-green-200";
    case "In Progress": return "bg-yellow-50 text-yellow-700 border-yellow-200";
    case "At Risk": return "bg-red-50 text-red-700 border-red-200";
    case "Not Started": return "bg-gray-50 text-gray-600 border-gray-200";
    default: return "bg-gray-50 text-gray-600 border-gray-200";
  }
}

export function getMilestoneStatusClasses(status: MilestoneStatus): string {
  switch (status) {
    case "Complete": return "bg-green-50 text-green-700 border-green-200";
    case "In Progress": return "bg-yellow-50 text-yellow-700 border-yellow-200";
    case "Missed": return "bg-red-50 text-red-700 border-red-200";
    case "Not Started": return "bg-gray-50 text-gray-600 border-gray-200";
    default: return "bg-gray-50 text-gray-600 border-gray-200";
  }
}

export function getProgressColor(progress: number): string {
  if (progress >= 75) return "bg-status-green";
  if (progress >= 50) return "bg-status-yellow";
  if (progress > 0) return "bg-status-red";
  return "bg-status-gray";
}

export function getProgressTextColor(progress: number): string {
  if (progress >= 75) return "text-green-600";
  if (progress >= 50) return "text-yellow-600";
  if (progress > 0) return "text-red-600";
  return "text-gray-400";
}

export function getOwnerAccentBg(owner: string): string {
  switch (owner) {
    case "Jack": return "bg-blue-50 border-blue-200";
    case "Darko": return "bg-green-50 border-green-200";
    case "Daniel": return "bg-orange-50 border-orange-200";
    default: return "bg-gray-50 border-gray-200";
  }
}

export function getOwnerTextColor(owner: string): string {
  switch (owner) {
    case "Jack": return "text-blue-700";
    case "Darko": return "text-green-700";
    case "Daniel": return "text-orange-700";
    default: return "text-gray-600";
  }
}

export function getOwnerBarColor(owner: string): string {
  switch (owner) {
    case "Jack": return "bg-blue-500";
    case "Darko": return "bg-green-500";
    case "Daniel": return "bg-orange-500";
    default: return "bg-gray-400";
  }
}

export function getOwnerDotColor(owner: string): string {
  switch (owner) {
    case "Jack": return "bg-blue-500";
    case "Darko": return "bg-green-500";
    case "Daniel": return "bg-orange-500";
    default: return "bg-gray-400";
  }
}

export function getOwnerInitials(owner: string): string {
  const parts = owner.trim().split(" ");
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return owner.slice(0, 2).toUpperCase();
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatDateShort(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function daysUntil(date: Date | string | null | undefined): number {
  if (!date) return 0;
  const d = typeof date === "string" ? new Date(date) : date;
  const now = new Date();
  return Math.ceil((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatRelativeDate(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const days = daysUntil(date);
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  if (days <= 7) return `${days}d left`;
  if (days <= 30) return `${Math.ceil(days / 7)}w left`;
  return formatDate(date);
}

export function formatTimestamp(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", hour12: true });
}

export function renderMentions(text: string): string {
  return text.replace(/@(Jack|Darko|Daniel)/g, '<span class="mention">@$1</span>');
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

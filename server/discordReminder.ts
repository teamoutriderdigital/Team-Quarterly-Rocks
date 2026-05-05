/**
 * Discord Reminder Route
 * POST /api/scheduled/discord-reminder
 *
 * Called by the Manus scheduled task every Friday at 9am.
 * Fetches the active quarter's rocks, builds rich Discord embeds per person,
 * and posts them to the configured Discord webhook.
 */

import type { Express } from "express";
import { ENV } from "./_core/env";
import { calcRockProgress, getActiveQuarter, getRocks, getSubtasksByRocks } from "./db";

// ─── Types ────────────────────────────────────────────────────────────────────

interface DiscordEmbed {
  title: string;
  description?: string;
  color: number;
  fields: { name: string; value: string; inline?: boolean }[];
  footer?: { text: string };
  timestamp?: string;
}

interface DiscordPayload {
  username: string;
  avatar_url?: string;
  content?: string;
  embeds: DiscordEmbed[];
}

// ─── Constants ────────────────────────────────────────────────────────────────

const OWNER_COLORS: Record<string, number> = {
  Jack: 0x3b82f6,    // blue
  Darko: 0x22c55e,   // green
  Daniel: 0xf97316,  // orange
};

const STATUS_EMOJI: Record<string, string> = {
  "Completed": "✅",
  "In Progress": "🔵",
  "At Risk": "🔴",
  "Not Started": "⚪",
};

const PROGRESS_BAR_LENGTH = 10;

function buildProgressBar(pct: number): string {
  const filled = Math.round((pct / 100) * PROGRESS_BAR_LENGTH);
  const empty = PROGRESS_BAR_LENGTH - filled;
  return "█".repeat(filled) + "░".repeat(empty) + ` ${pct}%`;
}

function getDaysLeft(deadline: Date): string {
  const now = new Date();
  const diff = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diff < 0) return "⚠️ Overdue";
  if (diff === 0) return "🚨 Due today";
  if (diff <= 7) return `⚠️ ${diff}d left`;
  return `📅 ${diff}d left`;
}

// ─── Build Discord Payload ────────────────────────────────────────────────────

async function buildDiscordPayload(quarter: string): Promise<DiscordPayload> {
  const allRocks = await getRocks(quarter, undefined, false);
  if (allRocks.length === 0) {
    return {
      username: "Rocks Tracker",
      content: `📋 **Weekly Rocks Update — ${quarter}**\n\nNo rocks found for this quarter yet. Head to the dashboard to add some!`,
      embeds: [],
    };
  }

  const rockIds = allRocks.map(r => r.id);
  const allSubtasks = await getSubtasksByRocks(rockIds);

  // Group subtasks by rock
  const subtasksByRock = new Map<number, typeof allSubtasks>();
  for (const st of allSubtasks) {
    if (!subtasksByRock.has(st.rockId)) subtasksByRock.set(st.rockId, []);
    subtasksByRock.get(st.rockId)!.push(st);
  }

  // Group rocks by owner
  const owners = ["Jack", "Darko", "Daniel"] as const;
  const embeds: DiscordEmbed[] = [];

  // ── Header summary embed ──────────────────────────────────────────────────
  const totalRocks = allRocks.length;
  const completed = allRocks.filter(r => r.status === "Completed").length;
  const atRisk = allRocks.filter(r => r.status === "At Risk").length;
  const inProgress = allRocks.filter(r => r.status === "In Progress").length;
  const notStarted = allRocks.filter(r => r.status === "Not Started").length;

  // Compute overall team progress
  const progressValues = allRocks.map(r => calcRockProgress(r, subtasksByRock.get(r.id) ?? []));
  const teamProgress = progressValues.length > 0
    ? Math.round(progressValues.reduce((a, b) => a + b, 0) / progressValues.length)
    : 0;

  const now = new Date();
  const dateStr = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

  embeds.push({
    title: `📋 Weekly Rocks Update — ${quarter}`,
    description: `**${dateStr}**\n\n${buildProgressBar(teamProgress)}\n\nTeam overall progress across **${totalRocks} rocks**`,
    color: teamProgress >= 70 ? 0x22c55e : teamProgress >= 40 ? 0xf59e0b : 0xef4444,
    fields: [
      { name: "✅ Completed", value: String(completed), inline: true },
      { name: "🔵 In Progress", value: String(inProgress), inline: true },
      { name: "🔴 At Risk", value: String(atRisk), inline: true },
      { name: "⚪ Not Started", value: String(notStarted), inline: true },
      { name: "📊 Team Progress", value: `${teamProgress}%`, inline: true },
      { name: "🗓️ Quarter", value: quarter, inline: true },
    ],
    timestamp: now.toISOString(),
  });

  // ── Per-owner embeds ──────────────────────────────────────────────────────
  for (const owner of owners) {
    const ownerRocks = allRocks.filter(r => r.owner === owner);
    if (ownerRocks.length === 0) continue;

    const ownerProgress = ownerRocks.map(r => calcRockProgress(r, subtasksByRock.get(r.id) ?? []));
    const avgProgress = Math.round(ownerProgress.reduce((a, b) => a + b, 0) / ownerProgress.length);

    const fields: DiscordEmbed["fields"] = [];

    for (let i = 0; i < ownerRocks.length; i++) {
      const rock = ownerRocks[i];
      const subs = subtasksByRock.get(rock.id) ?? [];
      const pct = ownerProgress[i];
      const completedSubs = subs.filter(s => s.completed).length;
      const statusEmoji = STATUS_EMOJI[rock.status] ?? "⚪";
      const daysLeft = getDaysLeft(rock.deadline);

      const rockType = rock.rockType === "company" ? " 🏢" : "";
      const tags = rock.tags ? rock.tags.split(",").map(t => `\`#${t.trim()}\``).join(" ") : "";

      fields.push({
        name: `${statusEmoji} ${rock.title}${rockType}`,
        value: [
          `${buildProgressBar(pct)}`,
          `📌 ${completedSubs}/${subs.length} subtasks complete  •  ${daysLeft}`,
          tags ? `🏷️ ${tags}` : "",
        ].filter(Boolean).join("\n"),
        inline: false,
      });
    }

    embeds.push({
      title: `${owner} — ${avgProgress}% overall`,
      color: OWNER_COLORS[owner] ?? 0x6b7280,
      fields,
      footer: { text: `${ownerRocks.length} rock${ownerRocks.length !== 1 ? "s" : ""} this quarter` },
    });
  }

  // ── At-risk footer embed ──────────────────────────────────────────────────
  const atRiskRocks = allRocks.filter(r => {
    const pct = calcRockProgress(r, subtasksByRock.get(r.id) ?? []);
    const daysLeft = Math.ceil((r.deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return r.status === "At Risk" || (pct < 50 && daysLeft < 30) || r.status === "Not Started";
  });

  if (atRiskRocks.length > 0) {
    const atRiskFields = atRiskRocks.map(r => {
      const pct = calcRockProgress(r, subtasksByRock.get(r.id) ?? []);
      const daysLeft = Math.ceil((r.deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      return {
        name: `⚠️ ${r.owner}: ${r.title}`,
        value: `Progress: ${pct}% • ${daysLeft < 0 ? "Overdue" : `${daysLeft} days left`}`,
        inline: false,
      };
    });

    embeds.push({
      title: `🚨 ${atRiskRocks.length} Rock${atRiskRocks.length !== 1 ? "s" : ""} Need Attention`,
      description: "These rocks are behind schedule or at risk. Take action this week!",
      color: 0xef4444,
      fields: atRiskFields,
    });
  }

  return {
    username: "Rocks Tracker",
    content: `@here 👋 **Friday Rocks Check-In** — How's everyone tracking this week?`,
    embeds,
  };
}

// ─── Post to Discord ──────────────────────────────────────────────────────────

async function postToDiscord(payload: DiscordPayload): Promise<{ ok: boolean; error?: string }> {
  const webhookUrl = ENV.discordWebhookUrl;
  if (!webhookUrl) {
    return { ok: false, error: "DISCORD_WEBHOOK_URL is not configured" };
  }

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const body = await res.text();
      return { ok: false, error: `Discord API error ${res.status}: ${body}` };
    }

    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

// ─── Public API (used by tRPC router) ───────────────────────────────────────

export async function buildAndSendDiscordReminder(quarter: string): Promise<{ ok: boolean; error?: string }> {
  const payload = await buildDiscordPayload(quarter);
  return postToDiscord(payload);
}

// ─── Route Registration ───────────────────────────────────────────────────────

export function registerDiscordReminderRoute(app: Express): void {
  /**
   * POST /api/scheduled/discord-reminder
   *
   * Called by the Manus scheduled task (authenticated via session cookie).
   * Also accepts a ?preview=true query param to return the payload as JSON
   * without actually posting to Discord (useful for testing from the UI).
   */
  app.post("/api/scheduled/discord-reminder", async (req, res) => {
    try {
      const quarter = await getActiveQuarter();
      const payload = await buildDiscordPayload(quarter);

      const preview = req.query.preview === "true";
      if (preview) {
        // Return the payload as JSON for inspection without posting
        return res.json({ ok: true, preview: true, quarter, payload });
      }

      const result = await postToDiscord(payload);
      if (!result.ok) {
        console.error("[Discord Reminder] Failed to post:", result.error);
        return res.status(500).json({ ok: false, error: result.error });
      }

      console.log(`[Discord Reminder] Posted weekly update for ${quarter}`);
      return res.json({ ok: true, quarter, rocksCount: (payload.embeds.length - 1) });
    } catch (err) {
      console.error("[Discord Reminder] Unexpected error:", err);
      return res.status(500).json({ ok: false, error: String(err) });
    }
  });
}

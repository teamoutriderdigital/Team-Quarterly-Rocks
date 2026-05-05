/**
 * Discord webhook validation test.
 * Validates that the DISCORD_WEBHOOK_URL env var is set and the webhook
 * endpoint is reachable by sending a GET request (Discord returns 200 + JSON
 * for valid webhook URLs without requiring a POST body).
 */

import { describe, it, expect } from "vitest";

describe("Discord webhook", () => {
  it("DISCORD_WEBHOOK_URL env var is configured", () => {
    const url = process.env.DISCORD_WEBHOOK_URL;
    expect(url, "DISCORD_WEBHOOK_URL must be set in environment").toBeTruthy();
    expect(url).toMatch(/^https:\/\/discord(app)?\.com\/api\/webhooks\//);
  });

  it("Discord webhook URL is reachable (GET returns webhook metadata)", async () => {
    const url = process.env.DISCORD_WEBHOOK_URL;
    if (!url) {
      console.warn("Skipping reachability test: DISCORD_WEBHOOK_URL not set");
      return;
    }

    const res = await fetch(url, { method: "GET" });
    // Discord returns 200 with webhook JSON for valid webhook URLs
    expect(res.status).toBe(200);
    const json = await res.json() as Record<string, unknown>;
    // Discord webhook metadata includes an id field
    expect(json).toHaveProperty("id");
    expect(json).toHaveProperty("channel_id");
  }, 10_000); // 10s timeout for network call
});

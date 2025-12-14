/**
 * OpenCode Plugin: Tidbyt Notification
 *
 * When an opencode agent (not subagent) completes, push the "opencode complete"
 * animation to the Tidbyt device running on localhost:3456.
 *
 * Based on official OpenCode plugin documentation:
 * - session.created: Initialize session tracking
 * - message.updated: Get cost/tokens (values are cumulative per message)
 * - session.diff: Get file changes
 * - session.status (active === false): Trigger push
 */

import { client, postApiPushOpencodecomplete } from "../client/index.js";
import type { PostApiPushOpencodecompleteData } from "../client/types.gen.js";
import { appendFileSync, mkdirSync } from "fs";
import { join } from "path";

// Debug log file path
const DEBUG_DIR = join(import.meta.dir, "..", "debug");
const DEBUG_FILE = join(DEBUG_DIR, "tidbyt-plugin.log");

function debugLog(message: string, data?: unknown) {
  const timestamp = new Date().toISOString();
  let logLine = `[${timestamp}] ${message}`;
  if (data !== undefined) {
    logLine += "\n" + JSON.stringify(data, null, 2);
  }
  logLine += "\n---\n";

  try {
    mkdirSync(DEBUG_DIR, { recursive: true });
    appendFileSync(DEBUG_FILE, logLine);
  } catch (e) {
    // Silently fail - debug logging shouldn't break the plugin
  }
}

// Configure the Typlit client
client.setConfig({
  baseUrl: "http://localhost:3456",
});

/**
 * Format duration in seconds to a human-readable string
 */
function formatDuration(seconds: number): string {
  if (seconds < 60) {
    return `${seconds.toFixed(1)}s`;
  }
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  if (minutes < 60) {
    return remainingSeconds > 0 ? `${minutes}m${remainingSeconds}s` : `${minutes}m`;
  }
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h${remainingMinutes}m`;
}

/**
 * Format cost in dollars to cents as a string
 */
function formatCostCents(costDollars: number): string {
  const cents = Math.round(costDollars * 100);
  return cents.toString();
}

// ============================================================================
// Session State Tracking
// ============================================================================

interface SessionData {
  startTime: number;
  title?: string;
  cost: number;
  tokens: {
    input: number;
    output: number;
    reasoning: number;
    cache?: {
      read: number;
      write: number;
    };
  };
  diff: {
    filesChanged: number;
    additions: number;
    deletions: number;
  };
  parentID?: string;
}

// Map of sessionID -> tracked session data
const sessions = new Map<string, SessionData>();

// ============================================================================
// Plugin
// ============================================================================

export const TidbytNotificationPlugin = async () => {
  debugLog("Plugin initialized - v3 using official event patterns");

  return {
    event: async ({ event }: { event: any }) => {
      // Handle session.created - initialize tracking
      if (event.type === "session.created") {
        const info = event.properties.info;
        sessions.set(info.id, {
          startTime: info.time?.created ?? Date.now(),
          title: info.title,
          cost: 0,
          tokens: { input: 0, output: 0, reasoning: 0 },
          diff: { filesChanged: 0, additions: 0, deletions: 0 },
          parentID: info.parentID,
        });
        debugLog("Session created", { sessionID: info.id, parentID: info.parentID, title: info.title });
        return;
      }

      // Handle message.updated - update cost/tokens from assistant messages
      // Per docs: each message has cumulative values, so just use the latest
      if (event.type === "message.updated") {
        const msg = event.properties.info;
        if (msg.role !== "assistant") return;

        const data = sessions.get(msg.sessionID);
        if (data) {
          // Use the message's values directly (they are the latest for this message)
          data.cost = msg.cost ?? data.cost;
          if (msg.tokens) {
            data.tokens = {
              input: msg.tokens.input ?? 0,
              output: msg.tokens.output ?? 0,
              reasoning: msg.tokens.reasoning ?? 0,
              cache: msg.tokens.cache,
            };
          }
          debugLog("Message updated", {
            sessionID: msg.sessionID,
            messageID: msg.id,
            cost: data.cost,
            tokens: data.tokens,
          });
        }
        return;
      }

      // Handle session.updated - track title and file changes from summary
      if (event.type === "session.updated") {
        const info = event.properties.info;
        const data = sessions.get(info.id);
        if (data) {
          // Update title if provided (title is often set after first message)
          if (info.title) {
            data.title = info.title;
          }
          // Update diff summary if provided
          if (info.summary) {
            data.diff = {
              filesChanged: info.summary.files ?? data.diff.filesChanged,
              additions: info.summary.additions ?? data.diff.additions,
              deletions: info.summary.deletions ?? data.diff.deletions,
            };
          }
          debugLog("Session updated", {
            sessionID: info.id,
            title: data.title,
            diff: data.diff,
          });
        }
        return;
      }

      // Handle session.diff - track file changes (fallback/real-time)
      if (event.type === "session.diff") {
        const sessionID = event.properties.sessionID;
        const diffs = event.properties.diff ?? [];

        const data = sessions.get(sessionID);
        if (data && diffs.length > 0) {
          // Only update if we actually have diffs (session.updated summary is more reliable)
          let additions = 0;
          let deletions = 0;
          for (const diff of diffs) {
            additions += diff.additions ?? 0;
            deletions += diff.deletions ?? 0;
          }
          data.diff = {
            filesChanged: diffs.length,
            additions,
            deletions,
          };
          debugLog("Session diff", {
            sessionID,
            diff: data.diff,
          });
        }
        return;
      }

      // Handle session.status - push when session becomes idle
      if (event.type === "session.status") {
        const status = event.properties.status;
        const sessionID = event.properties.sessionID;

        debugLog("Session status", { sessionID, status });

        // Only trigger when session becomes idle (type === "idle")
        if (status.type !== "idle") {
          return;
        }

        debugLog("Session became idle", { sessionID });

        const data = sessions.get(sessionID);
        if (!data) {
          debugLog("No tracked data for session", { sessionID });
          return;
        }

        // Skip subagent sessions
        if (data.parentID) {
          debugLog("Skipping subagent session", { sessionID, parentID: data.parentID });
          sessions.delete(sessionID);
          return;
        }

        try {
          const endTime = Date.now();
          const durationSeconds = (endTime - data.startTime) / 1000;

          // Calculate total input tokens (input + cache read)
          const tokensIn = data.tokens.input + (data.tokens.cache?.read ?? 0);
          const tokensOut = data.tokens.output;

          debugLog("Session data for push", {
            startTime: data.startTime,
            endTime,
            durationSeconds,
            title: data.title,
            cost: data.cost,
            tokensIn,
            tokensOut,
            diff: data.diff,
            rawTokens: data.tokens,
          });

          // Build query parameters (title added but types need regeneration)
          const query: NonNullable<PostApiPushOpencodecompleteData["query"]> & { title?: string } = {};

          if (data.title) {
            query.title = data.title;
          }

          if (durationSeconds > 0) {
            query.duration = formatDuration(durationSeconds);
          }

          if (data.diff.filesChanged > 0) {
            query.filesChanged = data.diff.filesChanged.toString();
          }

          query.linesAdded = data.diff.additions.toString();
          query.linesRemoved = data.diff.deletions.toString();
          query.tokensIn = tokensIn.toString();
          query.tokensOut = tokensOut.toString();
          query.cost = formatCostCents(data.cost);

          debugLog("Final query params", query);

          // Push to Tidbyt
          debugLog("Calling postApiPushOpencodecomplete...");
          const result = await postApiPushOpencodecomplete({ query });

          debugLog("Push result", result);

          if (result.data?.success) {
            debugLog("Successfully pushed animation");
          } else {
            debugLog("Failed to push notification", { error: result.error });
          }
        } catch (error) {
          debugLog("Exception caught", {
            error: error instanceof Error ? error.message : error,
            stack: error instanceof Error ? error.stack : undefined,
          });
        } finally {
          // Clean up session data
          sessions.delete(sessionID);
        }
        return;
      }

      // Also handle session.idle as a fallback (in case session.status doesn't fire)
      if (event.type === "session.idle") {
        const sessionID = event.properties.sessionID;
        debugLog("Session idle (fallback)", { sessionID });
        // Don't process here - wait for session.status
      }
    },
  };
};

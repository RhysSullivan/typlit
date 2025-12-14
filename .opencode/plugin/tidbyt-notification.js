/**
 * OpenCode Plugin: Tidbyt Notification
 *
 * When an opencode agent (not subagent) completes, push the "opencode complete"
 * animation to the Tidbyt device running on localhost:3456.
 */

export const TidbytNotificationPlugin = async ({ client }) => {
  return {
    event: async ({ event }) => {
      // Only trigger on session.idle (when session becomes idle = completed)
      if (event.type === "session.idle") {
        const sessionID = event.properties.sessionID;

        try {
          // Get the session to check if it's a main agent (not a subagent)
          const session = await client.session.get({
            path: { id: sessionID },
          });

          // If the session has a parentID, it's a subagent - skip it
          if (session.data?.parentID) {
            return;
          }

          // Push notification to Tidbyt dev server
          await fetch("http://localhost:3456/api/push/opencodecomplete", {
            method: "POST",
            body: null,
          });

          console.log(
            `[tidbyt-notification] Pushed opencode complete animation for session ${sessionID}`
          );
        } catch (error) {
          // Log but don't fail - this is optional functionality
          console.error(
            `[tidbyt-notification] Failed to push notification:`,
            error
          );
        }
      }
    },
  };
};

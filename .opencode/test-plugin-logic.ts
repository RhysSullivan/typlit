/**
 * Test script to validate plugin logic against actual log data
 */

import { readFileSync } from "fs";

const LOG_FILE = "/Users/rhyssullivan/src/typlit/.opencode/debug/tidbyt-plugin.log";

// Parse log entries
const logContent = readFileSync(LOG_FILE, "utf-8");
const entries = logContent.split("---\n").filter(e => e.trim());

console.log(`Found ${entries.length} log entries\n`);

// Find the most recent session.idle and work backwards
const idleEntries = entries.filter(e => e.includes("Processing session.idle"));
console.log(`Found ${idleEntries.length} session.idle events\n`);

// Get the last complete push
const lastPushIndex = entries.findIndex(e => e.includes("Final query params"));
if (lastPushIndex === -1) {
  console.log("No push found in logs");
  process.exit(1);
}

// Find entries around the last push
const lastPush = entries.slice(Math.max(0, lastPushIndex - 5), lastPushIndex + 3);
console.log("=== LAST PUSH CONTEXT ===\n");
lastPush.forEach((e, i) => {
  console.log(`--- Entry ${i} ---`);
  console.log(e.slice(0, 500));
  console.log("");
});

// Parse the Session data for push
const sessionDataEntry = entries.find(e => e.includes("Session data for push") && entries.indexOf(e) === lastPushIndex - 1);
if (sessionDataEntry) {
  const jsonMatch = sessionDataEntry.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const data = JSON.parse(jsonMatch[0]);
      console.log("\n=== PARSED SESSION DATA ===");
      console.log(JSON.stringify(data, null, 2));
      
      // Validate
      console.log("\n=== VALIDATION ===");
      console.log(`Messages tracked: ${data.messageCount}`);
      console.log(`Total tokens in: ${data.totalTokensIn}`);
      console.log(`Total tokens out: ${data.totalTokensOut}`);
      
      if (data.messages) {
        let sumIn = 0;
        let sumOut = 0;
        for (const [id, msg] of Object.entries(data.messages)) {
          const m = msg as any;
          const msgIn = (m.input || 0) + (m.cacheRead || 0);
          sumIn += msgIn;
          sumOut += m.output || 0;
          console.log(`  ${id.slice(-8)}: in=${msgIn} (input=${m.input}, cache=${m.cacheRead}), out=${m.output}`);
        }
        console.log(`\nSum of message tokens: in=${sumIn}, out=${sumOut}`);
        console.log(`Reported totals:       in=${data.totalTokensIn}, out=${data.totalTokensOut}`);
        console.log(`Match: ${sumIn === data.totalTokensIn && sumOut === data.totalTokensOut ? "YES" : "NO"}`);
      }
    } catch (e) {
      console.log("Failed to parse JSON:", e);
    }
  }
}

// Also check raw message events to see full structure
console.log("\n=== RAW MESSAGE STRUCTURE (last message event) ===");
const msgEvents = entries.filter(e => e.includes('"rawInfo"'));
if (msgEvents.length > 0) {
  const lastMsg = msgEvents[msgEvents.length - 1];
  console.log(lastMsg.slice(0, 2000));
}

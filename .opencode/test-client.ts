/**
 * Test script to verify the generated client is working correctly with query params
 */

import { client, postApiPushOpencodecomplete } from "./client/index.js";

// Configure the Typlit client
client.setConfig({
  baseUrl: "http://localhost:3456",
});

// Add request interceptor to log the actual request being made
client.interceptors.request.use((request, options) => {
  console.log("=== REQUEST DEBUG ===");
  console.log("URL:", request.url);
  console.log("Method:", request.method);
  console.log("Options:", JSON.stringify(options, null, 2));
  return request;
});

async function test() {
  console.log("Testing postApiPushOpencodecomplete with query params...\n");

  const query = {
    duration: "5m30s",
    filesChanged: "3",
    linesAdded: "150",
    linesRemoved: "25",
    tokensIn: "50000",
    tokensOut: "5000",
    cost: "12",
  };

  console.log("Query params being passed:", query);
  console.log("\n");

  try {
    const result = await postApiPushOpencodecomplete({
      query,
    });

    console.log("\n=== RESPONSE ===");
    console.log("Data:", result.data);
    console.log("Error:", result.error);
  } catch (error) {
    console.error("Error:", error);
  }
}

test();

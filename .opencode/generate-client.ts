#!/usr/bin/env bun

/**
 * Generate Typlit API client from OpenAPI spec
 * 
 * Run this after updating the Typlit server to regenerate the client.
 * Usage: bun run generate-client.ts
 */

import { createClient } from "@hey-api/openapi-ts";
import path from "path";

const dir = new URL(".", import.meta.url).pathname;

// Fetch the latest OpenAPI spec from the running server
const response = await fetch("http://localhost:3456/openapi/json");
if (!response.ok) {
  console.error("Failed to fetch OpenAPI spec. Is the Typlit server running?");
  process.exit(1);
}

const spec = await response.text();
await Bun.write(path.join(dir, "typlit-openapi.json"), spec);
console.log("Fetched latest OpenAPI spec");

await createClient({
  input: path.join(dir, "typlit-openapi.json"),
  output: {
    path: path.join(dir, "client"),
    clean: true,
  },
  plugins: [
    {
      name: "@hey-api/typescript",
      exportFromIndex: true,
    },
    {
      name: "@hey-api/sdk",
      exportFromIndex: true,
      auth: false,
    },
    {
      name: "@hey-api/client-fetch",
      exportFromIndex: true,
      baseUrl: "http://localhost:3456",
    },
  ],
});

console.log("Generated Typlit API client in ./client/");

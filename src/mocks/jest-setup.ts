/**
 * Jest Global Setup for MSW
 *
 * This file is loaded by Jest's setupFilesAfterEnv configuration.
 * MSW is only started when USE_MOCK_API=true — this enables mock API
 * interception, so the jest suite can run without a real Umbraco instance.
 *
 * No npm script sets USE_MOCK_API in this repo: it is off by default, so tests
 * hit the real Umbraco API. Set USE_MOCK_API=true yourself to use the mocks.
 */

import { setupMswServer } from "@umbraco-cms/mcp-server-sdk/testing";
import { server } from "./server.js";
import { resetStore } from "./store.js";

if (process.env.USE_MOCK_API === "true") {
  setupMswServer(server, resetStore);
}

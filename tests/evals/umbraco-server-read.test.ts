/**
 * Umbraco Server Read Eval Test
 *
 * Verifies an LLM agent picks the "umbraco-server" collection's read-only
 * tool, get-server-info, to answer which Umbraco version the server runs,
 * and reports the version from the response rather than guessing. Agents
 * use this to decide which tools apply to the connected Umbraco and Forms
 * versions. Runs against the real, live Umbraco instance (no mocks exist
 * for the Forms Management API).
 */

import { describe, it } from "@jest/globals";
import {
  runScenarioTest,
  setupConsoleMock,
  getDefaultTimeoutMs,
} from "@umbraco-cms/mcp-server-sdk/evals";

describe("Umbraco Server Read Operations", () => {
  setupConsoleMock();

  const timeout = getDefaultTimeoutMs();

  it(
    "should report the Umbraco version the server runs",
    runScenarioTest({
      prompt: `Which version of Umbraco does the connected server run? Look it up rather than guessing, then reply with "UMBRACO VERSION:" followed by the version number.`,
      tools: ["get-server-info"],
      requiredTools: ["get-server-info"],
      successPattern: /UMBRACO VERSION:\s*\**\s*\d+\.\d+\.\d+/,
      verbose: true,
    }),
    timeout
  );
});

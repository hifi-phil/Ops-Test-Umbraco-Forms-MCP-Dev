import { jest } from "@jest/globals";
import { createMockRequestHandlerExtra } from "@umbraco-cms/mcp-server-sdk/testing";
import { mcpClientManager } from "../../../mcp-client.js";
import { clearConfigCache } from "../../../../config/server-config.js";
import getChainedInfoTool from "../get-chained-info.js";

// Unit tests: the chained client is stubbed, so no Umbraco or chained server is needed.
type ToolOutput = {
  isError?: boolean;
  structuredContent?: Record<string, unknown>;
  content: Array<{ type: string; text?: string }>;
};

const run = async (args: { includeTimestamp: boolean | undefined } = { includeTimestamp: undefined }) =>
  (await getChainedInfoTool.handler(
    args,
    createMockRequestHandlerExtra(),
  )) as unknown as ToolOutput;

const errorText = (result: ToolOutput) => result.content[0].text ?? "";

describe("get-chained-info", () => {
  let hasServer: jest.SpiedFunction<typeof mcpClientManager.hasServer>;
  let callTool: jest.SpiedFunction<typeof mcpClientManager.callTool>;

  beforeEach(() => {
    // loadServerConfig needs a complete auth config; these are dummies, never used to connect.
    process.env.UMBRACO_CLIENT_ID ??= "test-client";
    process.env.UMBRACO_CLIENT_SECRET ??= "test-secret";
    process.env.UMBRACO_BASE_URL ??= "http://localhost:9999";
    delete process.env.DISABLE_MCP_CHAINING;
    clearConfigCache();
    hasServer = jest.spyOn(mcpClientManager, "hasServer").mockReturnValue(true);
    callTool = jest.spyOn(mcpClientManager, "callTool");
  });

  afterEach(() => {
    delete process.env.DISABLE_MCP_CHAINING;
    clearConfigCache();
    jest.restoreAllMocks();
  });

  it("returns structured content from the chained server", async () => {
    callTool.mockResolvedValue({
      content: [],
      structuredContent: { version: "19.0.0" },
    });

    const result = await run();

    expect(result.isError).toBeFalsy();
    expect(result.structuredContent).toEqual({
      source: "chained-via-mcpClientManager",
      chainedResponse: { version: "19.0.0" },
    });
    expect(callTool).toHaveBeenCalledWith("cms", "get-server-info", {});
  });

  it("adds a timestamp when includeTimestamp is set", async () => {
    callTool.mockResolvedValue({
      content: [],
      structuredContent: { version: "19.0.0" },
    });

    const result = await run({ includeTimestamp: true });

    expect(result.structuredContent?.timestamp).toEqual(expect.any(String));
  });

  it("falls back to parsing JSON text content", async () => {
    callTool.mockResolvedValue({
      content: [{ type: "text", text: '{"version":"19.0.0"}' }],
    });

    const result = await run();

    expect(result.isError).toBeFalsy();
    expect(result.structuredContent?.chainedResponse).toEqual({
      version: "19.0.0",
    });
  });

  it("returns an error when the text content is not JSON", async () => {
    callTool.mockResolvedValue({
      content: [{ type: "text", text: "not json" }],
    });

    const result = await run();

    expect(result.isError).toBe(true);
    expect(errorText(result)).toContain("cms");
    expect(errorText(result)).toContain("get-server-info");
  });

  it("returns an error when the chained tool returns no content", async () => {
    callTool.mockResolvedValue({ content: [] });

    const result = await run();

    expect(result.isError).toBe(true);
  });

  it("returns an error naming the server and tool when the chained tool reports isError", async () => {
    callTool.mockResolvedValue({
      isError: true,
      content: [{ type: "text", text: "boom from cms" }],
    });

    const result = await run();

    expect(result.isError).toBe(true);
    expect(errorText(result)).toContain("cms");
    expect(errorText(result)).toContain("get-server-info");
    expect(errorText(result)).toContain("boom from cms");
  });

  it("returns an error when callTool throws", async () => {
    callTool.mockRejectedValue(new Error("not connected"));

    const result = await run();

    expect(result.isError).toBe(true);
    expect(errorText(result)).toContain("cms");
    expect(errorText(result)).toContain("get-server-info");
    expect(errorText(result)).toContain("not connected");
  });

  it("says chaining isn't configured when cms isn't registered", async () => {
    hasServer.mockReturnValue(false);

    const result = await run();

    expect(result.isError).toBe(true);
    expect(errorText(result)).toContain("chaining is not configured");
    expect(callTool).not.toHaveBeenCalled();
  });

  it("says chaining isn't configured when chaining is disabled, even though cms is registered", async () => {
    process.env.DISABLE_MCP_CHAINING = "true";
    clearConfigCache();

    const result = await run();

    expect(result.isError).toBe(true);
    expect(errorText(result)).toContain("chaining is not configured");
    expect(callTool).not.toHaveBeenCalled();
  });

  it("returns an error for JSON null text", async () => {
    callTool.mockResolvedValue({ content: [{ type: "text", text: "null" }] });

    const result = await run();

    expect(result.isError).toBe(true);
  });

  it("falls back when a chained error has no text", async () => {
    callTool.mockResolvedValue({ isError: true, content: [] });

    const result = await run();

    expect(result.isError).toBe(true);
    expect(errorText(result)).toContain("no error text returned");
  });
});

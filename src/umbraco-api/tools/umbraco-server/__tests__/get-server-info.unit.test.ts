import { jest } from "@jest/globals";

const UmbracoManagementClient = jest.fn<(...args: unknown[]) => Promise<unknown>>();

class FakeUmbracoApiError extends Error {
  constructor(public details: unknown) {
    super(JSON.stringify(details));
  }
}

// The factory must not import the mocked specifier itself (that recurses), so the few SDK
// exports the tool uses are stubbed with the same result shape.
jest.unstable_mockModule("@umbraco-cms/mcp-server-sdk", () => ({
  UmbracoManagementClient,
  UmbracoApiError: FakeUmbracoApiError,
  toProblemDetails: (response: { status: number; data: unknown }) => ({
    status: response.status,
    ...(response.data as object),
  }),
  SERVER_INFORMATION_PATH: "/server/information",
  CAPTURE_RAW_HTTP_RESPONSE: {},
  withStandardDecorators: (tool: unknown) => tool,
  createToolResult: (data: unknown) => ({
    content: [{ type: "text", text: JSON.stringify(data) }],
    structuredContent: data,
  }),
}));

const { default: tool } = await import("../get/get-server-info.js");

describe("get-server-info (stubbed client)", () => {
  beforeEach(() => UmbracoManagementClient.mockReset());

  it("returns the response data for a 2xx response", async () => {
    UmbracoManagementClient.mockResolvedValue({
      status: 200,
      data: { version: "19.0.0", assemblyVersion: "19.0.0.0" },
    });
    const result = await tool.handler({} as never);
    expect((result as { structuredContent?: unknown }).structuredContent).toEqual({ version: "19.0.0", assemblyVersion: "19.0.0.0" });
  });

  it("throws an error carrying the status and detail for a non-2xx response", async () => {
    UmbracoManagementClient.mockResolvedValue({ status: 500, data: { title: "boom" } });
    let error: unknown;
    try {
      await tool.handler({} as never);
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(FakeUmbracoApiError);
    const text = (error as Error).message;
    expect(text).toContain("500");
    expect(text).toContain("boom");
  });
});

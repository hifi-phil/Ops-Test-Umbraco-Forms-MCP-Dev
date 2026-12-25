import { jest } from "@jest/globals";

const getFormByFormIdRecordPageNumber = jest.fn<(...args: unknown[]) => Promise<unknown>>();

// The factory must not import the mocked specifier itself (that recurses), so the few SDK
// exports the tool uses are stubbed with the same result shape.
jest.unstable_mockModule("@umbraco-cms/mcp-server-sdk", () => ({
  getApiClient: () => ({ getFormByFormIdRecordPageNumber }),
  withStandardDecorators: (tool: unknown) => tool,
  CAPTURE_RAW_HTTP_RESPONSE: {},
  createToolResult: (data: unknown) => ({ content: [{ type: "text", text: JSON.stringify(data) }] }),
  createToolResultError: (error: unknown) => ({
    isError: true,
    content: [{ type: "text", text: JSON.stringify(error) }],
  }),
}));

const { default: tool } = await import("../get/get-record-page-number.js");

const args = (pageSize?: number) =>
  ({
    formId: "00000000-0000-0000-0000-000000000000",
    recordId: "00000000-0000-0000-0000-000000000001",
    pageSize,
  }) as never;

describe("get-record-page-number (stubbed client)", () => {
  beforeEach(() => getFormByFormIdRecordPageNumber.mockReset());

  it("sends pageSize as take", async () => {
    getFormByFormIdRecordPageNumber.mockResolvedValue({ status: 200, data: 3 });
    const result = await tool.handler(args(25), {} as never);
    expect(result.isError).toBeFalsy();
    expect(getFormByFormIdRecordPageNumber.mock.calls[0][1]).toMatchObject({ take: 25 });
  });

  it("sends take 50 when no pageSize is given", async () => {
    getFormByFormIdRecordPageNumber.mockResolvedValue({ status: 200, data: 1 });
    await tool.handler(args(), {} as never);
    expect(getFormByFormIdRecordPageNumber.mock.calls[0][1]).toMatchObject({ take: 50 });
  });

  it("sends sortBy created when none is given, and keeps an explicit one", async () => {
    getFormByFormIdRecordPageNumber.mockResolvedValue({ status: 200, data: 1 });
    await tool.handler(args(), {} as never);
    expect(getFormByFormIdRecordPageNumber.mock.calls[0][1]).toMatchObject({ sortBy: "created" });
    await tool.handler({ ...(args() as object), sortBy: "updated" } as never, {} as never);
    expect(getFormByFormIdRecordPageNumber.mock.calls[1][1]).toMatchObject({ sortBy: "updated" });
  });

  it("reports no page number when the server answers 0 for an unknown record", async () => {
    getFormByFormIdRecordPageNumber.mockResolvedValue({ status: 200, data: 0 });
    const result = await tool.handler(args(), {} as never);
    expect(result.isError).toBeFalsy();
    const body = JSON.parse((result.content[0] as { text: string }).text);
    expect(body).not.toHaveProperty("pageNumber");
  });

  it("returns an error carrying the status and body for a non-2xx response", async () => {
    getFormByFormIdRecordPageNumber.mockResolvedValue({ status: 500, data: { title: "boom" } });
    const result = await tool.handler(args(), {} as never);
    expect(result.isError).toBe(true);
    const text = JSON.stringify(result.content);
    expect(text).toContain("500");
    expect(text).toContain("boom");
  });
});

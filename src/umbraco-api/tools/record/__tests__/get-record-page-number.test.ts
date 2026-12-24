import {
  setupTestEnvironment,
  createMockRequestHandlerExtra,
  createSnapshotResult,
  RecordTestFormHelper,
} from "./setup.js";
import getRecordPageNumberTool from "../get/get-record-page-number.js";

/**
 * Records can be seeded (see RecordEntryHelper), but in CI the page-number endpoint answers
 * `null` even for a real record, so a seeded-record test isn't reliable here (tracked in #62).
 * These tests cover the tool's response for a record that doesn't exist, on a real, empty form.
 */
describe("get-record-page-number", () => {
  setupTestEnvironment();

  let formId: string;

  beforeAll(async () => {
    formId = await RecordTestFormHelper.createTestForm();
  });

  afterAll(async () => {
    await RecordTestFormHelper.deleteTestForm(formId);
  });

  it("should return no page number for a record that doesn't exist", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await getRecordPageNumberTool.handler(
      {
        formId,
        recordId: "00000000-0000-0000-0000-000000000001",
        memberKey: undefined,
        sortBy: undefined,
        sortOrder: undefined,
        startDate: undefined,
        endDate: undefined,
        filter: undefined,
        states: undefined,
        recordIds: undefined,
        pageSize: undefined,
      },
      context,
    );

    expect(createSnapshotResult(result, formId)).toMatchSnapshot();
  });

  it("should return no page number for a non-existent form (does not error)", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await getRecordPageNumberTool.handler(
      {
        formId: "00000000-0000-0000-0000-000000000000",
        recordId: "00000000-0000-0000-0000-000000000001",
        memberKey: undefined,
        sortBy: undefined,
        sortOrder: undefined,
        startDate: undefined,
        endDate: undefined,
        filter: undefined,
        states: undefined,
        recordIds: undefined,
        pageSize: undefined,
      },
      context,
    );

    // Verified against the real API: like get-record-metadata (and unlike search-records),
    // this endpoint does not 404 for an unknown formId — it just reports no page number.
    expect(result.isError).toBeFalsy();
    expect(createSnapshotResult(result)).toMatchSnapshot();
  });

  it("should not offer skip, take or cursor inputs", () => {
    const inputs = Object.keys(getRecordPageNumberTool.inputSchema ?? {});
    expect(inputs).toContain("pageSize");
    for (const key of ["skip", "take", "cursor"]) {
      expect(inputs).not.toContain(key);
    }
  });

  it("should return an error when the API call fails", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await getRecordPageNumberTool.handler(
      {
        formId,
        recordId: "00000000-0000-0000-0000-000000000001",
        memberKey: undefined,
        sortBy: undefined,
        // Not a valid enum member: the server rejects it with a 400 while binding the query.
        sortOrder: "NotASortOrder" as unknown as "Ascending",
        startDate: undefined,
        endDate: undefined,
        filter: undefined,
        states: undefined,
        recordIds: undefined,
        pageSize: undefined,
      },
      context,
    );

    expect(result.isError).toBe(true);
  });
});

import {
  setupTestEnvironment,
  createMockRequestHandlerExtra,
  createSnapshotResult,
  validateToolResponse,
  RecordTestFormHelper,
} from "./setup.js";
import { RecordEntryHelper } from "./helpers/record-entry-helper.js";
import getRecordPageNumberTool from "../get/get-record-page-number.js";

/**
 * See search-records.test.ts for why no form on this instance has real submitted
 * records — there is no real recordId to locate a page for. This documents the tool's
 * real (non-mocked) response when asked to locate a recordId that doesn't exist on a
 * real, empty form.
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

  it("should give a different page number for different pageSize values", async () => {
    const context = createMockRequestHandlerExtra();
    const [fieldId] = await RecordTestFormHelper.getFieldIds(formId);
    for (let i = 0; i < 3; i++) await RecordEntryHelper.createEntry(formId, fieldId, "true");
    // Entries are listed newest first, so the last one is on the last page.
    const entries = await RecordEntryHelper.getEntries(formId);
    const recordId = entries[entries.length - 1].uniqueId;
    const base = {
      formId,
      recordId,
      memberKey: undefined,
      sortBy: undefined,
      sortOrder: undefined,
      startDate: undefined,
      endDate: undefined,
      filter: undefined,
      states: undefined,
      recordIds: undefined,
    };

    const small = await getRecordPageNumberTool.handler({ ...base, pageSize: 1 }, context);
    const large = await getRecordPageNumberTool.handler({ ...base, pageSize: 50 }, context);

    const smallData = validateToolResponse(getRecordPageNumberTool, small);
    const largeData = validateToolResponse(getRecordPageNumberTool, large);
    expect(smallData.pageNumber).toBeDefined();
    expect(largeData.pageNumber).toBeDefined();
    expect(smallData.pageNumber).not.toBe(largeData.pageNumber);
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

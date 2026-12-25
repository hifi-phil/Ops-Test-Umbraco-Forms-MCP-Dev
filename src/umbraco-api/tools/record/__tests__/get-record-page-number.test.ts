import {
  setupTestEnvironment,
  createMockRequestHandlerExtra,
  createSnapshotResult,
  RecordTestFormHelper,
} from "./setup.js";
import { RecordEntryHelper } from "./helpers/record-entry-helper.js";
import {
  FormSubmissionBuilder,
  TEST_FIELD_ALIAS,
} from "../../form-submission/__tests__/helpers/form-submission-builder.js";
import getRecordPageNumberTool from "../get/get-record-page-number.js";

/**
 * The endpoint answers `null` for every record unless a sort field is sent, so the tool
 * defaults `sortBy` to "created" (#62). Seeded-record tests use a form with three entries.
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

  it("should return a different page number for pageSize 1 and pageSize 50 for a seeded record", async () => {
    const builder = await new FormSubmissionBuilder().withName("_Test Record Page Number").create();
    try {
      const seededFormId = builder.getId();
      const fieldId = builder
        .getDesign()
        .pages[0].fieldSets[0].containers[0].fields.find((field) => field.alias === TEST_FIELD_ALIAS)!.id;
      for (const value of ["Ada", "Grace", "Linus"]) {
        await RecordEntryHelper.createEntry(seededFormId, fieldId, value);
      }
      const entries = await RecordEntryHelper.getEntries(seededFormId);
      // The middle record is position 2 under either sort direction, so a correct server
      // gives 2 at pageSize 1 and 1 at pageSize 50.
      const recordId = entries[Math.floor(entries.length / 2)].uniqueId;
      const context = createMockRequestHandlerExtra();
      const call = (pageSize: number) =>
        getRecordPageNumberTool.handler(
          {
            formId: seededFormId,
            recordId,
            pageSize,
            memberKey: undefined,
            sortBy: undefined,
            sortOrder: undefined,
            startDate: undefined,
            endDate: undefined,
            filter: undefined,
            states: undefined,
            recordIds: undefined,
          },
          context,
        );

      const small = (await call(1)).structuredContent as { pageNumber?: number };
      const large = (await call(50)).structuredContent as { pageNumber?: number };

      expect(small.pageNumber).toEqual(expect.any(Number));
      expect(large.pageNumber).toBe(1);
      expect(small.pageNumber).not.toBe(large.pageNumber);
    } finally {
      await builder.delete();
    }
  }, 60000);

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

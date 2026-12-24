import { setupTestEnvironment, createMockRequestHandlerExtra } from "./setup.js";
import { RecordEntryHelper } from "./helpers/record-entry-helper.js";
import {
  FormSubmissionBuilder,
  TEST_FIELD_ALIAS,
} from "../../form-submission/__tests__/helpers/form-submission-builder.js";
import searchRecordsTool from "../get/search-records.js";

describe("search-records", () => {
  setupTestEnvironment();

  let builder: FormSubmissionBuilder;
  let formId: string;
  let fieldId: string;

  beforeAll(async () => {
    // A form with a free-text field, so any value passes the field's validation.
    builder = await new FormSubmissionBuilder().withName("_Test search-records").create();
    formId = builder.getId();
    const fields = builder.getDesign().pages[0].fieldSets[0].containers[0].fields;
    fieldId = fields.find((field) => field.alias === TEST_FIELD_ALIAS)!.id;
  });

  afterAll(async () => {
    // Deleting the form removes its records too.
    await builder?.delete();
  });

  it("should find a seeded record and its field value", async () => {
    const context = createMockRequestHandlerExtra();
    const value = `search-${Date.now()}`;
    const recordId = await RecordEntryHelper.createEntry(formId, fieldId, value);

    const result = await searchRecordsTool.handler(
      {
        formId,
        cursor: undefined,
        memberKey: undefined,
        sortBy: undefined,
        sortOrder: undefined,
        startDate: undefined,
        endDate: undefined,
        filter: undefined,
        states: undefined,
        recordId: undefined,
        recordIds: undefined,
      },
      context,
    );

    expect(result.isError).toBeFalsy();
    const data = result.structuredContent as {
      totalNumberOfResults: number;
      results: Array<{ uniqueId: string; fields: Array<{ fieldId: string; value: string }> }>;
    };
    expect(data.totalNumberOfResults).toBeGreaterThanOrEqual(1);
    const entry = data.results.find((r) => r.uniqueId === recordId);
    expect(entry).toBeDefined();
    expect(entry!.fields.find((f) => f.fieldId === fieldId)?.value).toBe(value);
  });

  it("should return error for a non-existent form", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await searchRecordsTool.handler(
      {
        formId: "00000000-0000-0000-0000-000000000000",
        cursor: undefined,
        memberKey: undefined,
        sortBy: undefined,
        sortOrder: undefined,
        startDate: undefined,
        endDate: undefined,
        filter: undefined,
        states: undefined,
        recordId: undefined,
        recordIds: undefined,
      },
      context,
    );

    expect(result.isError).toBe(true);
  });
});

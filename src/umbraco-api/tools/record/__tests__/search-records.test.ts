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
import searchRecordsTool from "../get/search-records.js";

describe("search-records", () => {
  setupTestEnvironment();

  let builder: FormSubmissionBuilder;
  let formId: string;
  let fieldId: string;

  beforeAll(async () => {
    // A form with a free-text field, so any value passes the field's validation.
    builder = await new FormSubmissionBuilder().withName("_Test Search Records").create();
    formId = builder.getId();
    const fields = builder.getDesign().pages[0].fieldSets[0].containers[0].fields;
    fieldId = fields.find((field) => field.alias === TEST_FIELD_ALIAS)!.id;
  });

  afterAll(async () => {
    // Deleting the form purges its entries too.
    await builder?.delete();
  });

  it("should find a seeded record and its field value", async () => {
    const context = createMockRequestHandlerExtra();
    const recordId = await RecordEntryHelper.createEntry(formId, fieldId, "Ada Lovelace");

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
    const { results } = result.structuredContent as {
      results: { uniqueId: string; fields: { fieldId: string; value?: unknown }[] }[];
    };
    const found = results.find((entry) => entry.uniqueId === recordId);
    expect(found).toBeDefined();
    expect(found!.fields.find((field) => field.fieldId === fieldId)?.value).toBe("Ada Lovelace");
  });

  it("should search records for a form with no submissions", async () => {
    const context = createMockRequestHandlerExtra();
    const emptyFormId = await RecordTestFormHelper.createTestForm();

    try {
      const result = await searchRecordsTool.handler(
        {
          formId: emptyFormId,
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

      // The schema's "dataConsent" entry has a freshly server-generated GUID `id` on every
      // scaffolded form — normalize it before snapshotting (see normalizeSchemaIds doc comment).
      expect(RecordTestFormHelper.normalizeSchemaIds(createSnapshotResult(result, emptyFormId))).toMatchSnapshot();
    } finally {
      await RecordTestFormHelper.deleteTestForm(emptyFormId);
    }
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

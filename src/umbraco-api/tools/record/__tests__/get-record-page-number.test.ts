import {
  setupTestEnvironment,
  createMockRequestHandlerExtra,
  createSnapshotResult,
} from "./setup.js";
import { RecordEntryHelper } from "./helpers/record-entry-helper.js";
import {
  FormSubmissionBuilder,
  TEST_FIELD_ALIAS,
} from "../../form-submission/__tests__/helpers/form-submission-builder.js";
import getRecordPageNumberTool from "../get/get-record-page-number.js";

describe("get-record-page-number", () => {
  setupTestEnvironment();

  let builder: FormSubmissionBuilder;
  let formId: string;
  let fieldId: string;

  beforeAll(async () => {
    // A form with a free-text field, so any value passes the field's validation.
    builder = await new FormSubmissionBuilder().withName("_Test Record Page Number").create();
    formId = builder.getId();
    const fields = builder.getDesign().pages[0].fieldSets[0].containers[0].fields;
    fieldId = fields.find((field) => field.alias === TEST_FIELD_ALIAS)!.id;
  });

  afterAll(async () => {
    // Deleting the form purges its entries too.
    await builder?.delete();
  });

  it("should find the page number of a seeded record", async () => {
    const context = createMockRequestHandlerExtra();
    const recordId = await RecordEntryHelper.createEntry(formId, fieldId, "Ada");

    const result = await getRecordPageNumberTool.handler(
      {
        formId,
        recordId,
        cursor: undefined,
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

    expect(result.isError).toBeFalsy();
    // One record, so it is on the first page.
    expect(result.structuredContent).toEqual({ pageNumber: 1 });
  });

  it("should return no page number for a record that doesn't exist", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await getRecordPageNumberTool.handler(
      {
        formId,
        recordId: "00000000-0000-0000-0000-000000000001",
        cursor: undefined,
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

    expect(createSnapshotResult(result, formId)).toMatchSnapshot();
  });

  it("should return no page number for a non-existent form (does not error)", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await getRecordPageNumberTool.handler(
      {
        formId: "00000000-0000-0000-0000-000000000000",
        recordId: "00000000-0000-0000-0000-000000000001",
        cursor: undefined,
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

    // Verified against the real API: like get-record-metadata (and unlike search-records),
    // this endpoint does not 404 for an unknown formId — it just reports no page number.
    expect(result.isError).toBeFalsy();
    expect(createSnapshotResult(result)).toMatchSnapshot();
  });
});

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
import getRecordMetadataTool from "../get/get-record-metadata.js";

describe("get-record-metadata", () => {
  setupTestEnvironment();

  let builder: FormSubmissionBuilder;
  let formId: string;
  let fieldId: string;

  beforeAll(async () => {
    // A form with a free-text field, so any value passes the field's validation.
    builder = await new FormSubmissionBuilder().withName("_Test Record Metadata").create();
    formId = builder.getId();
    const fields = builder.getDesign().pages[0].fieldSets[0].containers[0].fields;
    fieldId = fields.find((field) => field.alias === TEST_FIELD_ALIAS)!.id;
  });

  afterAll(async () => {
    // Deleting the form purges its entries too.
    await builder?.delete();
  });

  it("should return a zero count for a form with no submissions", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await getRecordMetadataTool.handler({
        formId,
        memberKey: undefined,
        sortBy: undefined,
        sortOrder: undefined,
        startDate: undefined,
        endDate: undefined,
        filter: undefined,
        states: undefined,
        recordId: undefined,
        recordIds: undefined,
      }, context);

    expect(createSnapshotResult(result, formId)).toMatchSnapshot();
  });

  it("should count the seeded records", async () => {
    const context = createMockRequestHandlerExtra();
    await RecordEntryHelper.createEntry(formId, fieldId, "Ada");
    await RecordEntryHelper.createEntry(formId, fieldId, "Grace");

    const result = await getRecordMetadataTool.handler({
        formId,
        memberKey: undefined,
        sortBy: undefined,
        sortOrder: undefined,
        startDate: undefined,
        endDate: undefined,
        filter: undefined,
        states: undefined,
        recordId: undefined,
        recordIds: undefined,
      }, context);

    expect(result.isError).toBeFalsy();
    const metadata = result.structuredContent as { count: number; lastSubmittedDate?: string };
    expect(metadata.count).toBe(2);
    expect(metadata.lastSubmittedDate).toBeTruthy();
  });

  it("should return a zero count for a non-existent form (the metadata endpoint does not validate form existence)", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await getRecordMetadataTool.handler(
      {
        formId: "00000000-0000-0000-0000-000000000000",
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

    // Verified against the real API: unlike search-records, this endpoint does not 404
    // for an unknown formId — it computes an aggregate over zero matching records instead.
    expect(result.isError).toBeFalsy();
    expect(createSnapshotResult(result)).toMatchSnapshot();
  });

  it("should not offer skip, take or cursor inputs", () => {
    for (const key of ["skip", "take", "cursor"]) {
      expect(getRecordMetadataTool.inputSchema).not.toHaveProperty(key);
    }
  });
});

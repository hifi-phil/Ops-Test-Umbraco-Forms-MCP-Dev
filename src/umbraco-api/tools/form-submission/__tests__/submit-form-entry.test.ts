import {
  setupTestEnvironment,
  createMockRequestHandlerExtra,
  validateErrorResult,
  FormTestHelper,
  FormSubmissionBuilder,
} from "./setup.js";
import submitFormEntryTool from "../post/submit-form-entry.js";
import { TEST_FIELD_ALIAS } from "./helpers/form-submission-builder.js";
import searchRecordsTool from "../../record/get/search-records.js";

/** The ID of the first root content node, read straight from the Management API. */
async function getRootContentId(): Promise<string> {
  const baseUrl = process.env.UMBRACO_BASE_URL!;
  const tokenResponse = await fetch(`${baseUrl}/umbraco/management/api/v1/security/back-office/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: process.env.UMBRACO_CLIENT_ID!,
      client_secret: process.env.UMBRACO_CLIENT_SECRET!,
    }),
  });
  const { access_token } = (await tokenResponse.json()) as { access_token: string };
  const treeResponse = await fetch(`${baseUrl}/umbraco/management/api/v1/tree/document/root?skip=0&take=1`, {
    headers: { Authorization: `Bearer ${access_token}` },
  });
  const tree = (await treeResponse.json()) as { items: { id: string }[] };
  if (!tree.items?.length) throw new Error("The demo site has no content to submit a form from");
  return tree.items[0].id;
}

const TEST_NAME = "_Test Submit Form Entry";

describe("submit-form-entry", () => {
  setupTestEnvironment();

  let builder: FormSubmissionBuilder;

  afterEach(async () => {
    if (builder) await builder.delete();
    await FormTestHelper.cleanup(TEST_NAME);
  });

  it("should submit form entry via Delivery API", async () => {
    const context = createMockRequestHandlerExtra();
    builder = await new FormSubmissionBuilder().withName(TEST_NAME).create();

    const result = await submitFormEntryTool.handler(
      {
        formId: builder.getId(),
        values: { [TEST_FIELD_ALIAS]: ["Submitted Value"] },
        culture: undefined,
      },
      context
    );

    expect(FormTestHelper.normalizeIds(result)).toMatchSnapshot();
  });

  // Regression: the tool used to carry `withStandardDecorators`, whose
  // URL-oriented sanitiser rejects `?` and `&` in every string. Entry values are
  // a JSON body of human-written prose, so an ordinary answer containing a
  // question mark was impossible to submit. See tools/shared/body-text.ts.
  it("should submit a value containing query-parameter characters", async () => {
    const context = createMockRequestHandlerExtra();
    builder = await new FormSubmissionBuilder().withName(TEST_NAME).create();

    const result = await submitFormEntryTool.handler(
      {
        formId: builder.getId(),
        values: { [TEST_FIELD_ALIAS]: ["Why is it slow? Tea & biscuits."] },
        culture: undefined,
      },
      context
    );

    expect(result.isError).toBeFalsy();
  });

  it("should send contentId and additionalData, and record the page the form was on", async () => {
    const context = createMockRequestHandlerExtra();
    builder = await new FormSubmissionBuilder().withName(TEST_NAME).create();
    const contentId = await getRootContentId();

    const result = await submitFormEntryTool.handler(
      {
        formId: builder.getId(),
        values: { [TEST_FIELD_ALIAS]: ["From a page"] },
        culture: undefined,
        contentId,
        additionalData: { source: "mcp-test" },
      },
      context
    );
    expect(result.isError).toBeFalsy();

    const search = await searchRecordsTool.handler(
      {
        formId: builder.getId(),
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
      context
    );
    const { results } = search.structuredContent as {
      results: {
        fields: { fieldId: string; value?: unknown }[];
        umbracoPage?: { unique: string };
        additionalData?: { key: string; value: string }[];
      }[];
    };
    expect(results).toHaveLength(1);
    // contentId fills the record's page: the umbracoPageId / umbracoPageName fields and umbracoPage.
    expect(results[0].umbracoPage?.unique).toBe(contentId);
    const pageId = results[0].fields.find((field) => field.fieldId === "umbracoPageId");
    expect(typeof pageId?.value).toBe("number");
    expect(results[0].additionalData).toContainEqual({ key: "source", value: "mcp-test" });
  });

  it("should return error for non-existent form ID", async () => {
    const context = createMockRequestHandlerExtra();

    const result = await submitFormEntryTool.handler(
      {
        formId: "00000000-0000-0000-0000-000000000000",
        values: { [TEST_FIELD_ALIAS]: ["Test"] },
        culture: undefined,
      },
      context
    );

    expect(result.isError).toBe(true);
    expect(validateErrorResult(result)).toHaveProperty("error");
  });
});

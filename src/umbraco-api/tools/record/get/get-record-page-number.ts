/**
 * Get Record Page Number Tool
 *
 * Given the same paging/filter/sort options as search-records, returns which
 * page a specific record (recordId) falls on — useful for jumping straight
 * to the page containing a known record.
 */

import {
  withStandardDecorators,
  createToolResult,
  createToolResultError,
  getApiClient,
  CAPTURE_RAW_HTTP_RESPONSE,
  type ToolDefinition,
  type HttpResponse,
} from "@umbraco-cms/mcp-server-sdk";
import { z } from "zod";
import type { getUmbracoFormsManagementAPI } from "../../../api/generated/umbracoFormsManagementApi.js";
import {
  getFormByFormIdRecordPageNumberParams,
  getFormByFormIdRecordPageNumberQueryParams,
} from "../../../api/generated/umbracoFormsManagementApi.zod.js";

type ApiClient = ReturnType<typeof getUmbracoFormsManagementAPI>;

const inputSchema = {
  formId: getFormByFormIdRecordPageNumberParams.shape.formId.describe(
    "ID of the form whose records to page through.",
  ),
  // IncludeAdditionalData (Forms 18.2) is forced on by the server for searches and has no
  // bearing on counts or page numbers, so it is not offered.
  // skip is meaningless here (the tool computes the page), and take is exposed as pageSize:
  // an input named take alongside skip would be stripped for cursor paging, which this tool
  // is not.
  ...getFormByFormIdRecordPageNumberQueryParams.omit({
    IncludeAdditionalData: true,
    skip: true,
    take: true,
  }).shape,
  pageSize: getFormByFormIdRecordPageNumberQueryParams.shape.take.describe(
    "Number of records per page the page number is calculated for. Use the same page size you page search-records with. Defaults to 50.",
  ),
  recordId: getFormByFormIdRecordPageNumberQueryParams.shape.recordId
    .unwrap()
    .describe("ID of the record to locate. Required — this tool is meaningless without it."),
};

const outputSchema = z.object({
  pageNumber: z
    .number()
    .int()
    .optional()
    .describe("The page the target record falls on, given the pageSize/sort/filter options."),
});

// The endpoint answers with a bare number. The SDK client only parses application/json
// bodies, so any other content type (text/plain) arrives as the string "3" (possibly
// quoted or padded), not a number.
const parsePageNumber = (data: unknown): number | undefined => {
  const value = typeof data === "string" ? Number(data.trim().replace(/^"(.*)"$/, "$1")) : data;
  return typeof value === "number" && Number.isInteger(value) ? value : undefined;
};

const GetRecordPageNumberTool = {
  name: "get-record-page-number",
  description:
    "Finds which page a specific record falls on for a given page size, sort order, and " +
    "filters — the same options used by search-records. Pass the target record's ID via " +
    "recordId, along with the same pageSize/sortBy/sortOrder/filter/states/date-range options " +
    "you'd use for search-records, to get back the page number containing it. Use this to " +
    "jump straight to the page containing a known record instead of paging through results " +
    "manually.",
  inputSchema,
  outputSchema,
  slices: ["read"],
  annotations: {
    readOnlyHint: true,
  },
  handler: async ({ formId, pageSize, ...rest }) => {
    const client = getApiClient<ApiClient>();
    const response = (await client.getFormByFormIdRecordPageNumber(
      formId,
      { ...rest, take: pageSize },
      CAPTURE_RAW_HTTP_RESPONSE,
    )) as HttpResponse<number | void>;

    if (response.status < 200 || response.status >= 300) {
      return createToolResultError(
        `get-record-page-number failed: the API returned status ${response.status}.`,
      );
    }

    const pageNumber = parsePageNumber(response.data);
    // The server answers a JSON null (or an empty body) when it finds no page for the record.
    const noPage = response.data == null || (response.data as unknown) === "";
    if (pageNumber === undefined && !noPage) {
      return createToolResultError(
        `get-record-page-number: unexpected page number in the API response: ${JSON.stringify(response.data)}`,
      );
    }

    return createToolResult({ pageNumber });
  },
} satisfies ToolDefinition<typeof inputSchema, typeof outputSchema>;

export default withStandardDecorators(GetRecordPageNumberTool);

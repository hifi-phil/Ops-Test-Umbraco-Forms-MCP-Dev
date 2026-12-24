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

import { resolvePageNumber } from "../shared/parse-page-number.js";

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
    "Number of records per page the page number is calculated for. search-records pages at a fixed size that is not exposed as an input, so you cannot read it from its inputs; pass the size you are paging with here, or the page number may not line up with search-records pages. If omitted, the server's default page size applies.",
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

const GetRecordPageNumberTool = {
  name: "get-record-page-number",
  description:
    "Finds which page a specific record falls on for a given page size, sort order, and " +
    "filters. Pass the target record's ID via recordId, along with the sortBy/sortOrder/" +
    "filter/states/date-range options you used for search-records, to get back the page " +
    "number containing it. Set pageSize to the size you page with: search-records has no " +
    "page-size input of its own, so the number only lines up with its pages when pageSize matches. Use this to jump straight to the page containing a known " +
    "record instead of paging through results manually.",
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
      return createToolResultError({
        message: "get-record-page-number failed: the API returned a non-success status.",
        status: response.status,
        detail: response.data ?? null,
      });
    }

    const resolved = resolvePageNumber(response.data);
    if (resolved.error) {
      return createToolResultError(
        `get-record-page-number: unexpected page number in the API response: ${JSON.stringify(response.data)}`,
      );
    }

    return createToolResult({ pageNumber: resolved.pageNumber });
  },
} satisfies ToolDefinition<typeof inputSchema, typeof outputSchema>;

export default withStandardDecorators(GetRecordPageNumberTool);

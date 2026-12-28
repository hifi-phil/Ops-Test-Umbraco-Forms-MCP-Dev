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

import { DEFAULT_PAGE_SIZE } from "../shared/default-page-size.js";
import { resolvePageNumber } from "../shared/parse-page-number.js";

type ApiClient = ReturnType<typeof getUmbracoFormsManagementAPI>;

const DEFAULT_SORT_BY = "created";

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
    `Number of records per page the page number is calculated for. The result is only meaningful for pages of this size. Defaults to ${DEFAULT_PAGE_SIZE}, the same as search-records, so the page number matches its pages.`,
  ),
  // The endpoint answers null for every record unless a sort field is sent (found in #62), so
  // the tool defaults it rather than leave the caller with no page number.
  sortBy: getFormByFormIdRecordPageNumberQueryParams.shape.sortBy.describe(
    `Field to sort the records by, as for search-records. Defaults to "${DEFAULT_SORT_BY}": the server returns no page number at all when no sort field is sent.`,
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
    "number containing it. pageSize is the page size the number is calculated for; the " +
    `number is only meaningful for pages of that size (defaults to ${DEFAULT_PAGE_SIZE}, as in search-records). ` +
    "sortBy defaults to \"created\" because the server returns no page number " +
    "without a sort field; created, updated and state work, other values (e.g. submitted) may give " +
    "no page number even when the record exists. A missing pageNumber therefore does not prove the " +
    "record is absent. Use this to jump straight to the page containing a known " +
    "record instead of paging through results manually.",
  inputSchema,
  outputSchema,
  slices: ["read"],
  annotations: {
    readOnlyHint: true,
  },
  handler: async ({ formId, pageSize, sortBy, ...rest }) => {
    const client = getApiClient<ApiClient>();
    const response = (await client.getFormByFormIdRecordPageNumber(
      formId,
      { ...rest, sortBy: sortBy ?? DEFAULT_SORT_BY, take: pageSize ?? DEFAULT_PAGE_SIZE },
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

    // With a sort field the server answers 0, not null, for a record it can't find. Pages
    // start at 1, so 0 means "no page".
    return createToolResult({ pageNumber: resolved.pageNumber === 0 ? undefined : resolved.pageNumber });
  },
} satisfies ToolDefinition<typeof inputSchema, typeof outputSchema>;

export default withStandardDecorators(GetRecordPageNumberTool);

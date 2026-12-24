/**
 * Search Records Tool
 *
 * Searches submitted entries (records) for a form, with paging, sorting,
 * date-range, state, and free-text filtering.
 */

import {
  withStandardDecorators,
  executeGetApiCall,
  computeNextCursor,
  createToolResult,
  CAPTURE_RAW_HTTP_RESPONSE,
  type ToolDefinition,
} from "@umbraco-cms/mcp-server-sdk";
import type { getUmbracoFormsManagementAPI } from "../../../api/generated/umbracoFormsManagementApi.js";
import {
  getFormByFormIdRecordParams,
  getFormByFormIdRecordQueryParams,
  getFormByFormIdRecordResponse,
} from "../../../api/generated/umbracoFormsManagementApi.zod.js";

import type { z } from "zod";

type ApiClient = ReturnType<typeof getUmbracoFormsManagementAPI>;

const inputSchema = {
  formId: getFormByFormIdRecordParams.shape.formId.describe(
    "ID of the form whose submitted records to search.",
  ),
  // IncludeAdditionalData (Forms 18.2) is forced on by the server for searches and has no
  // bearing on counts or page numbers, so it is not offered.
  ...getFormByFormIdRecordQueryParams.omit({ IncludeAdditionalData: true }).shape,
};

// Page size when the SDK passes no take (it always does; mirrors the SDK default of 50).
const DEFAULT_PAGE_SIZE = 50;

const outputSchema = getFormByFormIdRecordResponse;

const SearchRecordsTool = {
  name: "search-records",
  description:
    "Searches submitted entries (records) for a form. Results are paged: each call returns " +
    "one page, and when more entries remain the response has a nextCursor - pass it back as " +
    "`cursor` (with the same other arguments) to get the next page; no nextCursor means the " +
    "last page. Supports sorting, filtering by workflow state (e.g. Submitted, Approved, Rejected), a date " +
    "range (startDate/endDate), free-text filter, a specific member, or a set of specific " +
    "record IDs. Returns a page of results plus the field schema needed to interpret each " +
    "result's field values and the total result/page counts. Use this to browse or find " +
    "form submissions; use get-record-metadata for aggregate counts only, or " +
    "get-record-page-number to find which page a specific record falls on.",
  inputSchema,
  outputSchema,
  slices: ["list", "search"],
  annotations: {
    readOnlyHint: true,
  },
  handler: async ({ formId, ...query }) => {
    const result = await executeGetApiCall<ReturnType<ApiClient["getFormByFormIdRecord"]>, ApiClient>(
      (client) => client.getFormByFormIdRecord(formId, query, CAPTURE_RAW_HTTP_RESPONSE),
    );

    // withStandardDecorators swaps skip/take for `cursor` and only emits nextCursor for
    // responses shaped { items, total }. This response is { results, totalNumberOfResults },
    // so build the cursor here, in the SDK's own format (it decodes it on the next call).
    const page = result.structuredContent as z.infer<typeof outputSchema> | undefined;
    if (result.isError || !page) return result;
    const skip = query.skip ?? 0;
    const take = query.take ?? DEFAULT_PAGE_SIZE;
    const nextCursor = computeNextCursor(skip, take, page.totalNumberOfResults, page.results.length);
    return nextCursor ? createToolResult({ ...page, nextCursor }) : result;
  },
} satisfies ToolDefinition<typeof inputSchema, typeof outputSchema>;

export default withStandardDecorators(SearchRecordsTool);

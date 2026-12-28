/**
 * Get Forms Are Referenced Tool
 *
 * Bulk-checks a set of form IDs for whether each is referenced elsewhere.
 */

import {
  withStandardDecorators,
  executeGetApiCall,
  CAPTURE_RAW_HTTP_RESPONSE,
  type ToolDefinition,
} from "@umbraco-cms/mcp-server-sdk";
import type { getUmbracoFormsManagementAPI } from "../../../api/generated/umbracoFormsManagementApi.js";
import {
  getFormAreReferencedQueryParams,
  getFormAreReferencedResponse,
} from "../../../api/generated/umbracoFormsManagementApi.zod.js";
import { withFormsFeature } from "../../shared/forms-version.js";

type ApiClient = ReturnType<typeof getUmbracoFormsManagementAPI>;

const inputSchema = getFormAreReferencedQueryParams.shape;
const outputSchema = getFormAreReferencedResponse;

const GetFormsAreReferencedTool: ToolDefinition<typeof inputSchema, typeof outputSchema> = {
  name: "get-forms-are-referenced",
  description:
    "Reads Umbraco tracked references (not relations) for a list of form IDs and returns only the subset that are referenced elsewhere in Umbraco (e.g. embedded on content). Paged with a cursor, 20 per page: pass the cursor from the previous response's nextCursor to get the next page, and keep following nextCursor until it is absent before treating any form as unreferenced, because a form missing from one page may be on a later one. Use it to bulk-check several forms at once. It is not a pre-delete check: it may miss usages recorded only as relations, so before deleting one or more forms, run get-form-has-relations on each.",
  inputSchema,
  outputSchema,
  slices: ["read"],
  annotations: {
    readOnlyHint: true,
  },
  handler: async ({ id, skip, take }) => {
    return executeGetApiCall<ReturnType<ApiClient["getFormAreReferenced"]>, ApiClient>(
      (client) => client.getFormAreReferenced({ id, skip, take }, CAPTURE_RAW_HTTP_RESPONSE),
    );
  },
};

export default withStandardDecorators(
  withFormsFeature(
    "formReferences",
    GetFormsAreReferencedTool,
    "get-form-has-relations and get-form-relations work on every version.",
  ),
);

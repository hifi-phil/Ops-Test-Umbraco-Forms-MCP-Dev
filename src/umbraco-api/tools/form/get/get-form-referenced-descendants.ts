/**
 * Get Form Referenced Descendants Tool
 *
 * Lists descendant entities referenced by a form (e.g. via a datasource or picker field).
 */

import {
  withStandardDecorators,
  executeGetApiCall,
  CAPTURE_RAW_HTTP_RESPONSE,
  type ToolDefinition,
} from "@umbraco-cms/mcp-server-sdk";
import type { getUmbracoFormsManagementAPI } from "../../../api/generated/umbracoFormsManagementApi.js";
import {
  getFormByIdReferencedDescendantsParams,
  getFormByIdReferencedDescendantsQueryParams,
  getFormByIdReferencedDescendantsResponse,
} from "../../../api/generated/umbracoFormsManagementApi.zod.js";
import { withFormsFeature } from "../../shared/forms-version.js";

type ApiClient = ReturnType<typeof getUmbracoFormsManagementAPI>;

const inputSchema = {
  ...getFormByIdReferencedDescendantsParams.shape,
  ...getFormByIdReferencedDescendantsQueryParams.shape,
};
const outputSchema = getFormByIdReferencedDescendantsResponse;

const GetFormReferencedDescendantsTool: ToolDefinition<
  typeof inputSchema,
  typeof outputSchema
> = {
  name: "get-form-referenced-descendants",
  description:
    "Reads Umbraco tracked references (not relations) and lists the IDs of entities referenced by a form's own descendants (e.g. fields that reference other content). Use get-form-referenced-by instead to see what references the form itself. Not a pre-delete check: use get-form-has-relations for that. Paged with a cursor: pass the cursor from the previous response's nextCursor to get the next page; omit it for the first page.",
  inputSchema,
  outputSchema,
  slices: ["read"],
  annotations: {
    readOnlyHint: true,
  },
  handler: async ({ id, skip, take }) => {
    return executeGetApiCall<
      ReturnType<ApiClient["getFormByIdReferencedDescendants"]>,
      ApiClient
    >((client) =>
      client.getFormByIdReferencedDescendants(
        id,
        { skip, take },
        CAPTURE_RAW_HTTP_RESPONSE,
      ),
    );
  },
};

export default withStandardDecorators(
  withFormsFeature(
    "formReferences",
    GetFormReferencedDescendantsTool,
    "get-form-has-relations and get-form-relations work on every version.",
  ),
);

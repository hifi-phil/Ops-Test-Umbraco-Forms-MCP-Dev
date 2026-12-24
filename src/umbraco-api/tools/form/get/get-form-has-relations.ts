/**
 * Get Form Has Relations Tool
 *
 * Quick boolean check for whether a form is referenced by other content.
 */

import {
  withStandardDecorators,
  createToolResult,
  getApiClient,
  UmbracoApiError,
  CAPTURE_RAW_HTTP_RESPONSE,
  type ToolDefinition,
  type HttpResponse,
} from "@umbraco-cms/mcp-server-sdk";
import { z } from "zod";
import type { getUmbracoFormsManagementAPI } from "../../../api/generated/umbracoFormsManagementApi.js";
import { getFormByIdHasRelationsParams } from "../../../api/generated/umbracoFormsManagementApi.zod.js";

type ApiClient = ReturnType<typeof getUmbracoFormsManagementAPI>;

const inputSchema = getFormByIdHasRelationsParams.shape;

// The API returns a bare boolean, but MCP's structuredContent must be a JSON
// object (per the protocol's own schema), so it's wrapped as { hasRelations }
// — same pattern as is-folder-empty.
const outputSchema = z.object({
  hasRelations: z.boolean().describe("True if the form is referenced by other Umbraco content."),
});

const GetFormHasRelationsTool: ToolDefinition<typeof inputSchema, typeof outputSchema> = {
  name: "get-form-has-relations",
  description:
    "Reads Umbraco relations (the relation table; works on every Forms release) and returns a boolean: whether the form has any relation to other Umbraco content (e.g. it is embedded on a page). This is the canonical pre-delete check: run it before delete-form or delete-folder, and call get-form-relations for the list when it returns true. It reads relations, not tracked references (see get-form-referenced-by).",
  inputSchema,
  outputSchema,
  slices: ["read"],
  annotations: {
    readOnlyHint: true,
  },
  handler: async ({ id }) => {
    const client = getApiClient<ApiClient>();
    const response = (await client.getFormByIdHasRelations(
      id,
      CAPTURE_RAW_HTTP_RESPONSE,
    )) as unknown as HttpResponse<boolean>;

    if (response.status < 200 || response.status >= 300) {
      throw new UmbracoApiError(
        (response.data as unknown as { status: number; detail?: string }) ?? {
          status: response.status,
          detail: response.statusText,
        },
      );
    }

    return createToolResult({ hasRelations: Boolean(response.data) });
  },
};

export default withStandardDecorators(GetFormHasRelationsTool);

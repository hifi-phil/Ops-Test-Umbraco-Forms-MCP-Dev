/**
 * Get Data Source Ancestors Tool
 *
 * Returns the ancestor chain for a data source in the Umbraco Forms data source
 * tree. Data sources aren't in folders, so the result is the item itself.
 */

import {
  withStandardDecorators,
  executeGetItemsApiCall,
  CAPTURE_RAW_HTTP_RESPONSE,
  type ToolDefinition,
} from "@umbraco-cms/mcp-server-sdk";
import { z } from "zod";
import type { getUmbracoFormsManagementAPI } from "../../../api/generated/umbracoFormsManagementApi.js";
import { getTreeDataSourceAncestorsResponseItem } from "../../../api/generated/umbracoFormsManagementApi.zod.js";
import { withFormsFeature } from "../../shared/forms-version.js";

type ApiClient = ReturnType<typeof getUmbracoFormsManagementAPI>;

const inputSchema = {
  descendantId: z
    .uuid()
    .optional()
    .describe("Id of the data source to get the ancestor chain for. Omitting it returns an empty list."),
};

const outputSchema = z.object({ items: z.array(getTreeDataSourceAncestorsResponseItem) });

const GetDataSourceAncestorsTool = {
  name: "get-data-source-ancestors",
  description:
    "Gets the ancestor chain for a data source in the Umbraco Forms data source tree, " +
    "ordered from root and ending with the item itself. Data sources aren't kept in " +
    "folders, so for a data source the result is just that data source. Omitting " +
    "descendantId returns an empty list.",
  inputSchema,
  outputSchema,
  slices: ["tree"],
  annotations: {
    readOnlyHint: true,
  },
  handler: async ({ descendantId }) => {
    return executeGetItemsApiCall<ReturnType<ApiClient["getTreeDataSourceAncestors"]>, ApiClient>((client) =>
      client.getTreeDataSourceAncestors({ descendantId }, CAPTURE_RAW_HTTP_RESPONSE),
    );
  },
} satisfies ToolDefinition<typeof inputSchema, typeof outputSchema>;

export default withStandardDecorators(withFormsFeature("treeAncestors", GetDataSourceAncestorsTool));
